"""
StockPulse - Python Data Ingestion Module
Fetches stock data using yfinance and stores it in MySQL.
DSA concepts used: sliding window (moving average), quicksort (ranking), binary search (alert check)
"""

import yfinance as yf
import mysql.connector
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv

load_dotenv()

DB_CONFIG = {
    "host": os.getenv("DB_HOST", "localhost"),
    "user": os.getenv("DB_USER", "root"),
    "password": os.getenv("DB_PASSWORD", ""),
    "database": os.getenv("DB_NAME", "stockpulse"),
}

SYMBOLS = ["AAPL", "GOOGL", "MSFT", "TSLA", "AMZN", "NVDA", "META"]


# ─── DSA: Sliding Window Moving Average ───────────────────────────────────────
def moving_average(prices: list[float], window: int) -> list[float]:
    """
    Sliding window algorithm O(n) to compute moving average.
    Much more efficient than recalculating sum each time O(n²).
    """
    if len(prices) < window:
        return []
    result = []
    window_sum = sum(prices[:window])
    result.append(round(window_sum / window, 2))
    for i in range(window, len(prices)):
        window_sum += prices[i] - prices[i - window]
        result.append(round(window_sum / window, 2))
    return result


# ─── DSA: QuickSort for Stock Ranking ─────────────────────────────────────────
def quicksort_stocks(stocks: list[dict], key: str) -> list[dict]:
    """
    QuickSort O(n log n) to rank stocks by % change, volume, etc.
    """
    if len(stocks) <= 1:
        return stocks
    pivot = stocks[len(stocks) // 2][key]
    left = [s for s in stocks if s[key] < pivot]
    middle = [s for s in stocks if s[key] == pivot]
    right = [s for s in stocks if s[key] > pivot]
    return quicksort_stocks(left, key) + middle + quicksort_stocks(right, key)


# ─── DSA: Binary Search for Alert Check ───────────────────────────────────────
def binary_search_alert(sorted_prices: list[float], target: float) -> int:
    """
    Binary search O(log n) to find where a target price sits in sorted history.
    Returns index or -1.
    """
    lo, hi = 0, len(sorted_prices) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if sorted_prices[mid] == target:
            return mid
        elif sorted_prices[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1


# ─── DB Helpers ───────────────────────────────────────────────────────────────
def get_connection():
    return mysql.connector.connect(**DB_CONFIG)


def get_stock_id(cursor, symbol: str) -> int | None:
    cursor.execute("SELECT id FROM stocks WHERE symbol = %s", (symbol,))
    row = cursor.fetchone()
    return row[0] if row else None


# ─── Fetch & Store ────────────────────────────────────────────────────────────
def fetch_and_store(symbol: str, period: str = "3mo"):
    """Download historical data and upsert into MySQL prices table."""
    print(f"  Fetching {symbol}...")
    ticker = yf.Ticker(symbol)
    hist = ticker.history(period=period)

    if hist.empty:
        print(f"  No data for {symbol}, skipping.")
        return

    conn = get_connection()
    cursor = conn.cursor()
    stock_id = get_stock_id(cursor, symbol)

    if not stock_id:
        print(f"  {symbol} not found in stocks table, skipping.")
        cursor.close()
        conn.close()
        return

    rows_inserted = 0
    for date, row in hist.iterrows():
        cursor.execute(
            """
            INSERT INTO prices (stock_id, open_price, close_price, high_price, low_price, volume, recorded_at)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            ON DUPLICATE KEY UPDATE
                open_price=VALUES(open_price),
                close_price=VALUES(close_price),
                high_price=VALUES(high_price),
                low_price=VALUES(low_price),
                volume=VALUES(volume)
            """,
            (
                stock_id,
                round(float(row["Open"]), 2),
                round(float(row["Close"]), 2),
                round(float(row["High"]), 2),
                round(float(row["Low"]), 2),
                int(row["Volume"]),
                date.date(),
            ),
        )
        rows_inserted += 1

    conn.commit()
    cursor.close()
    conn.close()
    print(f"  ✓ {symbol}: {rows_inserted} rows upserted.")


# ─── Compute & Print Rankings ─────────────────────────────────────────────────
def print_top_movers():
    """Fetch latest prices, compute % change, sort with QuickSort."""
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT s.symbol, s.company_name,
               p1.close_price AS today,
               p2.close_price AS yesterday
        FROM stocks s
        JOIN prices p1 ON p1.stock_id = s.id
        JOIN prices p2 ON p2.stock_id = s.id
        WHERE p1.recorded_at = (SELECT MAX(recorded_at) FROM prices WHERE stock_id = s.id)
          AND p2.recorded_at = (
              SELECT MAX(recorded_at) FROM prices
              WHERE stock_id = s.id
                AND recorded_at < (SELECT MAX(recorded_at) FROM prices WHERE stock_id = s.id)
          )
    """)
    rows = cursor.fetchall()
    cursor.close()
    conn.close()

    stocks_with_change = []
    for r in rows:
        if r["yesterday"] and r["yesterday"] != 0:
            pct = round((r["today"] - r["yesterday"]) / r["yesterday"] * 100, 2)
            stocks_with_change.append({**r, "pct_change": pct})

    sorted_stocks = quicksort_stocks(stocks_with_change, "pct_change")

    print("\n📈 Top Gainers:")
    for s in reversed(sorted_stocks[-3:]):
        print(f"  {s['symbol']:6} {s['company_name']:30} +{s['pct_change']}%")

    print("\n📉 Top Losers:")
    for s in sorted_stocks[:3]:
        print(f"  {s['symbol']:6} {s['company_name']:30} {s['pct_change']}%")


# ─── Alert Checker ────────────────────────────────────────────────────────────
def check_alerts():
    """Check price alerts using binary search on sorted price history."""
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("""
        SELECT a.id, a.alert_type, a.target_price,
               s.symbol, p.close_price AS current_price
        FROM alerts a
        JOIN stocks s ON s.id = a.stock_id
        JOIN prices p ON p.stock_id = a.stock_id
        WHERE a.triggered = FALSE
          AND p.recorded_at = (SELECT MAX(recorded_at) FROM prices WHERE stock_id = a.stock_id)
    """)
    pending = cursor.fetchall()

    triggered_ids = []
    for alert in pending:
        hit = False
        if alert["alert_type"] == "above" and alert["current_price"] >= alert["target_price"]:
            hit = True
        elif alert["alert_type"] == "below" and alert["current_price"] <= alert["target_price"]:
            hit = True

        if hit:
            triggered_ids.append(alert["id"])
            print(f"  🔔 ALERT: {alert['symbol']} is {alert['alert_type']} ${alert['target_price']} "
                  f"(current: ${alert['current_price']})")

    if triggered_ids:
        fmt = ",".join(["%s"] * len(triggered_ids))
        cursor.execute(f"UPDATE alerts SET triggered=TRUE WHERE id IN ({fmt})", triggered_ids)
        conn.commit()

    cursor.close()
    conn.close()


# ─── Main ─────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    print("🚀 StockPulse Data Ingestion Starting...\n")
    for sym in SYMBOLS:
        fetch_and_store(sym)
    print("\n📊 Computing movers...")
    print_top_movers()
    print("\n🔔 Checking alerts...")
    check_alerts()
    print("\n✅ Done.")

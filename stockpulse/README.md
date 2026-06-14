# 📈 StockPulse — Real-Time Stock Market Analytics Dashboard

A full-stack stock market analytics dashboard built with **Python**, **Node.js**, **MySQL**, and **JavaScript**. Features live data ingestion, interactive charts, watchlist management, and price alerts.

![StockPulse Dashboard](https://img.shields.io/badge/Stack-Python%20%7C%20Node.js%20%7C%20MySQL%20%7C%20JS-blue)
![License](https://img.shields.io/badge/License-MIT-green)

---

## 🚀 Features

- 📊 **Live Price Dashboard** — Real-time stock prices with % change indicators
- 📈 **Interactive Charts** — Price history with Chart.js (1M / 3M / 6M views)
- ⭐ **Watchlist** — Save and monitor your favourite stocks
- 🔔 **Price Alerts** — Get notified when a stock crosses a target price
- 📉 **Top Movers** — Daily gainers and losers, sorted with QuickSort
- 🔍 **Search & Sort** — Filter and sort the full market table

---

## 🧠 Tech Stack

| Layer        | Technology                        |
|--------------|-----------------------------------|
| Data Fetch   | Python + `yfinance`               |
| Database     | MySQL (DBMS schema, JOINs, indexes)|
| Backend API  | Node.js + Express                 |
| Frontend     | HTML + CSS + JavaScript + Chart.js|
| DSA          | Sliding Window, QuickSort, Binary Search |

---

## 📂 Project Structure

```
stockpulse/
├── db/
│   └── schema.sql          # MySQL schema (stocks, prices, watchlist, alerts)
├── ingestion/
│   ├── fetcher.py          # Python: fetch + store + DSA utilities
│   └── requirements.txt
├── backend/
│   ├── server.js           # Express server
│   ├── db.js               # MySQL connection pool
│   ├── package.json
│   └── routes/
│       ├── stocks.js       # GET /api/stocks, /api/stocks/:symbol
│       ├── watchlist.js    # GET/POST/DELETE /api/watchlist
│       └── alerts.js       # GET/POST/DELETE /api/alerts
├── frontend/
│   └── index.html          # Full SPA dashboard
├── .env.example
└── README.md
```

---

## 🛠️ Setup Instructions

### 1. Prerequisites
- Python 3.10+
- Node.js 18+
- MySQL 8+

---

### 2. Database Setup

```bash
mysql -u root -p < db/schema.sql
```

This creates the `stockpulse` database and seeds 7 default stocks.

---

### 3. Environment Variables

```bash
cp .env.example .env
# Edit .env with your MySQL credentials
```

---

### 4. Python Ingestion (Data Fetch)

```bash
cd ingestion
pip install -r requirements.txt
python fetcher.py
```

This fetches **3 months of historical data** for all stocks and stores it in MySQL.  
Run this on a schedule (cron job / Task Scheduler) for live updates.

**DSA implemented in `fetcher.py`:**
- 🔄 **Sliding Window** — O(n) moving average calculation
- ⚡ **QuickSort** — O(n log n) stock ranking by % change
- 🔍 **Binary Search** — O(log n) price alert threshold checking

---

### 5. Node.js Backend

```bash
cd backend
npm install
npm start
# Server runs at http://localhost:3000
```

---

### 6. Open the Dashboard

Open `http://localhost:3000` in your browser.  
The frontend also works in **Demo Mode** without a backend (opens `frontend/index.html` directly).

---

## 🌐 API Endpoints

| Method | Endpoint                   | Description                    |
|--------|----------------------------|--------------------------------|
| GET    | `/api/stocks`              | All stocks with latest prices  |
| GET    | `/api/stocks/:symbol`      | Single stock + price history   |
| GET    | `/api/stocks/meta/movers`  | Top gainers and losers         |
| GET    | `/api/watchlist`           | Watchlist stocks               |
| POST   | `/api/watchlist`           | Add stock to watchlist         |
| DELETE | `/api/watchlist/:symbol`   | Remove from watchlist          |
| GET    | `/api/alerts`              | All price alerts               |
| POST   | `/api/alerts`              | Create a price alert           |
| DELETE | `/api/alerts/:id`          | Delete an alert                |

---

## 🗄️ Database Schema

```sql
stocks      → id, symbol, company_name, sector
prices      → stock_id (FK), open, close, high, low, volume, recorded_at
watchlist   → stock_id (FK), added_at
alerts      → stock_id (FK), alert_type (above/below), target_price, triggered
```

Highlights:
- Composite unique index on `(stock_id, recorded_at)` for fast upserts
- Index on `alerts(triggered, stock_id)` for alert queries
- Cascading deletes via foreign keys

---

## 📅 Automating Data Ingestion

**Linux/Mac (cron):**
```bash
# Run every day at 6 PM
0 18 * * 1-5 cd /path/to/stockpulse/ingestion && python fetcher.py
```

**Windows (Task Scheduler):**  
Create a task to run `python fetcher.py` daily at market close.

---

## 📸 Screenshots

> Dashboard, Markets table, Watchlist, and Alerts pages.

---

## 🙋 Author

Built as a portfolio project demonstrating full-stack development with Python, Node.js, MySQL, JavaScript, and DSA concepts.

---

## 📄 License

MIT

const express = require("express");
const router = express.Router();
const db = require("../db");

// GET /api/stocks — list all stocks with latest price
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT s.id, s.symbol, s.company_name, s.sector,
             p.close_price AS price,
             p.open_price,
             p.high_price,
             p.low_price,
             p.volume,
             p.recorded_at,
             ROUND((p.close_price - prev.close_price) / prev.close_price * 100, 2) AS pct_change
      FROM stocks s
      LEFT JOIN prices p ON p.stock_id = s.id
        AND p.recorded_at = (SELECT MAX(recorded_at) FROM prices WHERE stock_id = s.id)
      LEFT JOIN prices prev ON prev.stock_id = s.id
        AND prev.recorded_at = (
          SELECT MAX(recorded_at) FROM prices
          WHERE stock_id = s.id
            AND recorded_at < (SELECT MAX(recorded_at) FROM prices WHERE stock_id = s.id)
        )
      ORDER BY s.symbol
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/stocks/:symbol — single stock detail with history
router.get("/:symbol", async (req, res) => {
  try {
    const symbol = req.params.symbol.toUpperCase();
    const days = parseInt(req.query.days) || 90;

    const [[stock]] = await db.query(
      "SELECT * FROM stocks WHERE symbol = ?",
      [symbol]
    );
    if (!stock) return res.status(404).json({ error: "Stock not found" });

    const [history] = await db.query(
      `SELECT open_price, close_price, high_price, low_price, volume, recorded_at
       FROM prices
       WHERE stock_id = ?
         AND recorded_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
       ORDER BY recorded_at ASC`,
      [stock.id, days]
    );

    // Compute 20-day moving average (sliding window done in Python, expose raw here)
    res.json({ stock, history });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/stocks/:symbol/movers — top gainers/losers
router.get("/meta/movers", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT s.symbol, s.company_name,
             p1.close_price AS today,
             p2.close_price AS yesterday,
             ROUND((p1.close_price - p2.close_price) / p2.close_price * 100, 2) AS pct_change
      FROM stocks s
      JOIN prices p1 ON p1.stock_id = s.id
        AND p1.recorded_at = (SELECT MAX(recorded_at) FROM prices WHERE stock_id = s.id)
      JOIN prices p2 ON p2.stock_id = s.id
        AND p2.recorded_at = (
          SELECT MAX(recorded_at) FROM prices
          WHERE stock_id = s.id
            AND recorded_at < (SELECT MAX(recorded_at) FROM prices WHERE stock_id = s.id)
        )
      ORDER BY pct_change DESC
    `);
    res.json({
      gainers: rows.filter((r) => r.pct_change > 0),
      losers: rows.filter((r) => r.pct_change < 0).reverse(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

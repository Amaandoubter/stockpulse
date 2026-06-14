const express = require("express");
const router = express.Router();
const db = require("../db");

// GET /api/watchlist
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT s.symbol, s.company_name, s.sector,
             p.close_price AS price,
             ROUND((p.close_price - prev.close_price) / prev.close_price * 100, 2) AS pct_change,
             w.added_at
      FROM watchlist w
      JOIN stocks s ON s.id = w.stock_id
      LEFT JOIN prices p ON p.stock_id = s.id
        AND p.recorded_at = (SELECT MAX(recorded_at) FROM prices WHERE stock_id = s.id)
      LEFT JOIN prices prev ON prev.stock_id = s.id
        AND prev.recorded_at = (
          SELECT MAX(recorded_at) FROM prices
          WHERE stock_id = s.id
          AND recorded_at < (SELECT MAX(recorded_at) FROM prices WHERE stock_id = s.id)
        )
      ORDER BY w.added_at DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/watchlist  { symbol }
router.post("/", async (req, res) => {
  try {
    const { symbol } = req.body;
    const [[stock]] = await db.query("SELECT id FROM stocks WHERE symbol = ?", [
      symbol.toUpperCase(),
    ]);
    if (!stock) return res.status(404).json({ error: "Stock not found" });

    await db.query(
      "INSERT IGNORE INTO watchlist (stock_id) VALUES (?)",
      [stock.id]
    );
    res.json({ message: `${symbol.toUpperCase()} added to watchlist` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/watchlist/:symbol
router.delete("/:symbol", async (req, res) => {
  try {
    const symbol = req.params.symbol.toUpperCase();
    const [[stock]] = await db.query(
      "SELECT id FROM stocks WHERE symbol = ?",
      [symbol]
    );
    if (!stock) return res.status(404).json({ error: "Stock not found" });

    await db.query("DELETE FROM watchlist WHERE stock_id = ?", [stock.id]);
    res.json({ message: `${symbol} removed from watchlist` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

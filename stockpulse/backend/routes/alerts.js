const express = require("express");
const router = express.Router();
const db = require("../db");

// GET /api/alerts
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT a.id, s.symbol, s.company_name, a.alert_type,
             a.target_price, a.triggered, a.created_at
      FROM alerts a
      JOIN stocks s ON s.id = a.stock_id
      ORDER BY a.triggered ASC, a.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/alerts  { symbol, alert_type, target_price }
router.post("/", async (req, res) => {
  try {
    const { symbol, alert_type, target_price } = req.body;
    if (!["above", "below"].includes(alert_type)) {
      return res.status(400).json({ error: "alert_type must be 'above' or 'below'" });
    }
    const [[stock]] = await db.query(
      "SELECT id FROM stocks WHERE symbol = ?",
      [symbol.toUpperCase()]
    );
    if (!stock) return res.status(404).json({ error: "Stock not found" });

    const [result] = await db.query(
      "INSERT INTO alerts (stock_id, alert_type, target_price) VALUES (?, ?, ?)",
      [stock.id, alert_type, target_price]
    );
    res.json({ id: result.insertId, message: "Alert created" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/alerts/:id
router.delete("/:id", async (req, res) => {
  try {
    await db.query("DELETE FROM alerts WHERE id = ?", [req.params.id]);
    res.json({ message: "Alert deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

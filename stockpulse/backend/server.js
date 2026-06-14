// StockPulse - Node.js Express Backend
const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const stockRoutes = require("./routes/stocks");
const watchlistRoutes = require("./routes/watchlist");
const alertRoutes = require("./routes/alerts");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Serve frontend static files
app.use(express.static(path.join(__dirname, "../frontend")));

// API Routes
app.use("/api/stocks", stockRoutes);
app.use("/api/watchlist", watchlistRoutes);
app.use("/api/alerts", alertRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Fallback to frontend
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/index.html"));
});

app.listen(PORT, () => {
  console.log(`🚀 StockPulse server running at http://localhost:${PORT}`);
});

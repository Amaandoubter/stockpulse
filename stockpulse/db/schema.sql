-- StockPulse Database Schema
CREATE DATABASE IF NOT EXISTS stockpulse;
USE stockpulse;

CREATE TABLE IF NOT EXISTS stocks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    symbol VARCHAR(10) NOT NULL UNIQUE,
    company_name VARCHAR(100) NOT NULL,
    sector VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS prices (
    id INT AUTO_INCREMENT PRIMARY KEY,
    stock_id INT NOT NULL,
    open_price DECIMAL(10,2),
    close_price DECIMAL(10,2),
    high_price DECIMAL(10,2),
    low_price DECIMAL(10,2),
    volume BIGINT,
    recorded_at DATE NOT NULL,
    FOREIGN KEY (stock_id) REFERENCES stocks(id) ON DELETE CASCADE,
    UNIQUE KEY unique_stock_date (stock_id, recorded_at)
);

CREATE TABLE IF NOT EXISTS watchlist (
    id INT AUTO_INCREMENT PRIMARY KEY,
    stock_id INT NOT NULL,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (stock_id) REFERENCES stocks(id) ON DELETE CASCADE,
    UNIQUE KEY unique_watchlist (stock_id)
);

CREATE TABLE IF NOT EXISTS alerts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    stock_id INT NOT NULL,
    alert_type ENUM('above', 'below') NOT NULL,
    target_price DECIMAL(10,2) NOT NULL,
    triggered BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (stock_id) REFERENCES stocks(id) ON DELETE CASCADE
);

-- Indexes for performance
CREATE INDEX idx_prices_stock_date ON prices(stock_id, recorded_at DESC);
CREATE INDEX idx_alerts_triggered ON alerts(triggered, stock_id);

-- Seed default stocks
INSERT IGNORE INTO stocks (symbol, company_name, sector) VALUES
('AAPL', 'Apple Inc.', 'Technology'),
('GOOGL', 'Alphabet Inc.', 'Technology'),
('MSFT', 'Microsoft Corporation', 'Technology'),
('TSLA', 'Tesla Inc.', 'Automotive'),
('AMZN', 'Amazon.com Inc.', 'E-Commerce'),
('NVDA', 'NVIDIA Corporation', 'Semiconductors'),
('META', 'Meta Platforms Inc.', 'Social Media');

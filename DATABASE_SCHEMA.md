# Portfolio Viewer Database Schema 📊

## Overview
The SQLite database uses a normalized structure with two main tables: `portfolios` and `holdings`, connected by foreign key relationships.

## Table Structure

### 1. Portfolios Table
**Purpose**: Stores metadata about uploaded portfolio files and aggregated statistics.

```sql
CREATE TABLE portfolios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    broker TEXT NOT NULL CHECK (broker IN ('zerodha', 'groww', 'kite', 'upstox', 'angelone')),
    file_name TEXT NOT NULL,
    original_name TEXT,
    upload_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    processed_date DATETIME,
    raw_rows INTEGER DEFAULT 0,
    valid_rows INTEGER DEFAULT 0,
    holdings_count INTEGER DEFAULT 0,
    total_value REAL DEFAULT 0,
    total_investment REAL DEFAULT 0,
    total_pnl REAL DEFAULT 0,
    total_pnl_percent REAL DEFAULT 0,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'archived', 'error')),
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### Sample Data:
```sql
INSERT INTO portfolios VALUES (
    1,
    'zerodha',
    'holdings-XKC597.xlsx',
    'Holdings Export - August 2025',
    '2025-08-23 10:30:00',
    '2025-08-23 10:30:15',
    150,
    148,
    25,
    485000.50,
    420000.00,
    65000.50,
    15.48,
    'active',
    'Regular monthly upload',
    '2025-08-23 10:30:00',
    '2025-08-23 10:30:15'
);
```

### 2. Holdings Table
**Purpose**: Stores individual investment holdings with detailed financial data.

```sql
CREATE TABLE holdings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    portfolio_id INTEGER NOT NULL,
    company_name TEXT,
    symbol TEXT,
    isin TEXT,
    quantity REAL DEFAULT 0,
    avg_price REAL DEFAULT 0,
    current_price REAL DEFAULT 0,
    market_value REAL DEFAULT 0,
    invested_value REAL DEFAULT 0,
    pnl REAL DEFAULT 0,
    pnl_percent REAL DEFAULT 0,
    asset_type TEXT DEFAULT 'Equity',
    sector TEXT,
    exchange TEXT,
    amc TEXT,
    mf_category TEXT,
    purchase_date TEXT,
    nav_date TEXT,
    broker TEXT,
    folio TEXT,
    xirr REAL,
    row_number INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (portfolio_id) REFERENCES portfolios (id) ON DELETE CASCADE
);
```

#### Sample Data:

**Equity Holdings (Zerodha):**
```sql
INSERT INTO holdings VALUES (
    1, 1, 'HDFC Bank Ltd', 'HDFCBANK', 'INE040A01034', 
    100, 1450.50, 1520.75, 152075.00, 145050.00, 7025.00, 4.84,
    'Equity', 'Banking', 'NSE', NULL, NULL, 
    '2024-12-15', NULL, 'zerodha', NULL, NULL, 1,
    '2025-08-23 10:30:15', '2025-08-23 10:30:15'
);

INSERT INTO holdings VALUES (
    2, 1, 'Reliance Industries Ltd', 'RELIANCE', 'INE002A01018',
    50, 2400.25, 2485.60, 124280.00, 120012.50, 4267.50, 3.55,
    'Equity', 'Oil & Gas', 'NSE', NULL, NULL,
    '2024-11-20', NULL, 'zerodha', NULL, NULL, 2,
    '2025-08-23 10:30:15', '2025-08-23 10:30:15'
);
```

**Mutual Fund Holdings (Groww):**
```sql
INSERT INTO holdings VALUES (
    3, 1, 'HDFC Flexi Cap Fund Direct Plan Growth', 'HDFC_FLEXI_DIRECT', NULL,
    1250.45, 850.75, 875.20, 1094275.40, 1064009.88, 30265.52, 2.84,
    'MutualFund', NULL, NULL, 'HDFC Mutual Fund', 'Flexi Cap Fund',
    '2024-01-15', '2025-08-22', 'groww', '12345678', 12.5, 3,
    '2025-08-23 10:30:15', '2025-08-23 10:30:15'
);

INSERT INTO holdings VALUES (
    4, 1, 'SBI Small Cap Fund Direct Plan Growth', 'SBI_SMALL_DIRECT', NULL,
    850.25, 125.40, 142.80, 121455.70, 106661.35, 14794.35, 13.87,
    'MutualFund', NULL, NULL, 'SBI Mutual Fund', 'Small Cap Fund',
    '2024-03-10', '2025-08-22', 'groww', '87654321', 18.2, 4,
    '2025-08-23 10:30:15', '2025-08-23 10:30:15'
);
```

## Indexes for Performance

```sql
-- Primary indexes for fast lookups
CREATE INDEX idx_holdings_portfolio_id ON holdings(portfolio_id);
CREATE INDEX idx_holdings_symbol ON holdings(symbol);
CREATE INDEX idx_holdings_company ON holdings(company_name);
CREATE INDEX idx_holdings_asset_type ON holdings(asset_type);
CREATE INDEX idx_holdings_broker ON holdings(broker);

-- Portfolio indexes
CREATE INDEX idx_portfolios_broker ON portfolios(broker);
CREATE INDEX idx_portfolios_upload_date ON portfolios(upload_date);
CREATE INDEX idx_portfolios_status ON portfolios(status);

-- Composite indexes for common queries
CREATE INDEX idx_holdings_portfolio_asset ON holdings(portfolio_id, asset_type);
CREATE INDEX idx_holdings_value_desc ON holdings(market_value DESC);
CREATE INDEX idx_portfolios_broker_date ON portfolios(broker, upload_date DESC);
```

## Database Views

### Portfolio Summary View
**Purpose**: Quick overview of all portfolios with aggregated data.

```sql
CREATE VIEW portfolio_summary AS
SELECT 
    p.id,
    p.broker,
    p.file_name,
    p.upload_date,
    p.holdings_count,
    p.total_value,
    p.total_investment,
    p.total_pnl,
    p.total_pnl_percent,
    p.status,
    COUNT(DISTINCT h.asset_type) as asset_types_count,
    GROUP_CONCAT(DISTINCT h.asset_type) as asset_types,
    MAX(h.market_value) as largest_holding_value,
    COUNT(CASE WHEN h.pnl > 0 THEN 1 END) as profitable_holdings,
    COUNT(CASE WHEN h.pnl < 0 THEN 1 END) as loss_making_holdings
FROM portfolios p
LEFT JOIN holdings h ON p.id = h.portfolio_id
WHERE p.status = 'active'
GROUP BY p.id
ORDER BY p.upload_date DESC;
```

**Sample Query Result:**
```
id | broker  | file_name           | total_value | total_pnl | pnl_percent | asset_types_count | profitable_holdings
1  | zerodha | holdings-XKC597.xlsx| 485000.50   | 65000.50  | 15.48      | 2                 | 20
2  | groww   | mutual_funds.xlsx   | 325000.00   | 45000.00  | 16.09      | 1                 | 15
```

### Holdings with Portfolio Info View
**Purpose**: Holdings data enriched with portfolio metadata.

```sql
CREATE VIEW holdings_with_portfolio AS
SELECT 
    h.*,
    p.broker as portfolio_broker,
    p.file_name as portfolio_file,
    p.upload_date as portfolio_date,
    CASE 
        WHEN h.pnl > 0 THEN 'Profit'
        WHEN h.pnl < 0 THEN 'Loss'
        ELSE 'Breakeven'
    END as pnl_status,
    ROUND(h.market_value * 100.0 / p.total_value, 2) as portfolio_weight_percent
FROM holdings h
JOIN portfolios p ON h.portfolio_id = p.id
WHERE p.status = 'active'
ORDER BY h.market_value DESC;
```

## Triggers for Data Integrity

### Auto-Update Portfolio Statistics
**Purpose**: Automatically recalculate portfolio totals when holdings change.

```sql
CREATE TRIGGER trigger_update_portfolio_stats
    AFTER INSERT ON holdings
    BEGIN
        UPDATE portfolios SET 
            holdings_count = (SELECT COUNT(*) FROM holdings WHERE portfolio_id = NEW.portfolio_id),
            total_value = (SELECT COALESCE(SUM(market_value), 0) FROM holdings WHERE portfolio_id = NEW.portfolio_id),
            total_investment = (SELECT COALESCE(SUM(invested_value), 0) FROM holdings WHERE portfolio_id = NEW.portfolio_id),
            total_pnl = (SELECT COALESCE(SUM(pnl), 0) FROM holdings WHERE portfolio_id = NEW.portfolio_id),
            total_pnl_percent = CASE 
                WHEN (SELECT SUM(invested_value) FROM holdings WHERE portfolio_id = NEW.portfolio_id) > 0 
                THEN (SELECT SUM(pnl) FROM holdings WHERE portfolio_id = NEW.portfolio_id) * 100.0 / 
                     (SELECT SUM(invested_value) FROM holdings WHERE portfolio_id = NEW.portfolio_id)
                ELSE 0 
            END,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = NEW.portfolio_id;
    END;
```

## Common Queries & Examples

### 1. Get Portfolio Overview
```sql
-- Get all active portfolios with summary
SELECT * FROM portfolio_summary WHERE status = 'active';

-- Get portfolio by broker
SELECT * FROM portfolios WHERE broker = 'zerodha' ORDER BY upload_date DESC;
```

### 2. Holdings Analysis
```sql
-- Top 10 holdings by value across all portfolios
SELECT 
    company_name, 
    symbol, 
    SUM(market_value) as total_value,
    SUM(pnl) as total_pnl,
    COUNT(*) as occurrence_count
FROM holdings h
JOIN portfolios p ON h.portfolio_id = p.id
WHERE p.status = 'active'
GROUP BY company_name, symbol
ORDER BY total_value DESC
LIMIT 10;

-- Asset allocation across all portfolios
SELECT 
    asset_type,
    COUNT(*) as holdings_count,
    SUM(market_value) as total_value,
    ROUND(SUM(market_value) * 100.0 / (SELECT SUM(market_value) FROM holdings h2 JOIN portfolios p2 ON h2.portfolio_id = p2.id WHERE p2.status = 'active'), 2) as percentage
FROM holdings h
JOIN portfolios p ON h.portfolio_id = p.id
WHERE p.status = 'active'
GROUP BY asset_type
ORDER BY total_value DESC;
```

### 3. Performance Analysis
```sql
-- Best and worst performing holdings
SELECT 
    company_name,
    symbol,
    market_value,
    pnl,
    pnl_percent,
    CASE WHEN pnl_percent >= 20 THEN 'Excellent'
         WHEN pnl_percent >= 10 THEN 'Good'
         WHEN pnl_percent >= 0 THEN 'Positive'
         WHEN pnl_percent >= -10 THEN 'Moderate Loss'
         ELSE 'High Loss'
    END as performance_category
FROM holdings h
JOIN portfolios p ON h.portfolio_id = p.id
WHERE p.status = 'active' AND h.market_value > 10000
ORDER BY pnl_percent DESC;

-- Monthly portfolio uploads
SELECT 
    strftime('%Y-%m', upload_date) as month,
    broker,
    COUNT(*) as uploads,
    AVG(total_pnl_percent) as avg_performance
FROM portfolios 
WHERE status = 'active'
GROUP BY strftime('%Y-%m', upload_date), broker
ORDER BY month DESC;
```

### 4. Sector & AMC Analysis
```sql
-- Sector-wise distribution (for equity holdings)
SELECT 
    sector,
    COUNT(*) as holdings_count,
    SUM(market_value) as total_value,
    AVG(pnl_percent) as avg_return
FROM holdings h
JOIN portfolios p ON h.portfolio_id = p.id
WHERE p.status = 'active' AND h.asset_type = 'Equity' AND h.sector IS NOT NULL
GROUP BY sector
ORDER BY total_value DESC;

-- AMC-wise mutual fund analysis
SELECT 
    amc,
    COUNT(*) as fund_count,
    SUM(market_value) as total_investment,
    AVG(pnl_percent) as avg_return,
    SUM(CASE WHEN pnl > 0 THEN 1 ELSE 0 END) as profitable_funds
FROM holdings h
JOIN portfolios p ON h.portfolio_id = p.id
WHERE p.status = 'active' AND h.asset_type = 'MutualFund' AND h.amc IS NOT NULL
GROUP BY amc
ORDER BY total_investment DESC;
```

## Data Migration Examples

### CSV to SQLite Migration
**Purpose**: Show how existing CSV data maps to the new schema.

**CSV Row:**
```csv
Company Name,Symbol,Asset Type,Quantity,Avg Price,Current Price,Market Value,Investment,P&L,P&L%,Broker
HDFC Bank Ltd,HDFCBANK,Equity,100,1450.50,1520.75,152075,145050,7025,4.84,zerodha
```

**SQLite Insert:**
```sql
-- First insert portfolio
INSERT INTO portfolios (broker, file_name, holdings_count, total_value, total_investment, total_pnl, total_pnl_percent)
VALUES ('zerodha', 'migrated_from_csv.xlsx', 1, 152075, 145050, 7025, 4.84);

-- Then insert holding
INSERT INTO holdings (portfolio_id, company_name, symbol, asset_type, quantity, avg_price, current_price, 
                     market_value, invested_value, pnl, pnl_percent, broker)
VALUES (1, 'HDFC Bank Ltd', 'HDFCBANK', 'Equity', 100, 1450.50, 1520.75, 
        152075, 145050, 7025, 4.84, 'zerodha');
```

## Database Size Estimates

### Storage Requirements
```sql
-- Estimate database size for different portfolio sizes
-- Small Portfolio (1,000 holdings): ~500KB
-- Medium Portfolio (10,000 holdings): ~5MB  
-- Large Portfolio (100,000 holdings): ~50MB
-- Enterprise (1,000,000 holdings): ~500MB

-- Check actual database size
SELECT 
    COUNT(*) as total_portfolios,
    (SELECT COUNT(*) FROM holdings) as total_holdings,
    (SELECT SUM(total_value) FROM portfolios WHERE status = 'active') as total_portfolio_value,
    datetime('now') as last_checked;
```

This schema provides a robust foundation for your portfolio management application with proper normalization, performance optimization, and data integrity constraints. The examples show how real-world data from Zerodha and Groww files would be stored and queried efficiently.
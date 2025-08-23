# SQLite Implementation Plan 🚀 - Revised Schema

## Overview
Migration from CSV-based storage to SQLite database with complete raw upload tracking and processed data separation for enhanced portfolio analysis.

## Revised Architecture
- **Raw Upload Tracking**: Store exact uploaded data with unique datetime references
- **Data Processing Pipeline**: Transform raw data into normalized holdings
- **Upload-Specific Analytics**: Each upload generates its own metrics and dashboards
- **Historical Comparison**: Compare portfolio performance across different uploads

## Phase 1: Database Setup & Core Infrastructure (Day 1)

### 1.1 Dependencies & Package.json
- [x] Create `package.json` with required dependencies
- [ ] Install `better-sqlite3` for SQLite operations
- [ ] Install `express` for enhanced server capabilities
- [ ] Install `cors` for cross-origin support
- [ ] Install `multer` for file upload handling

### 1.2 Revised Database Schema Creation
- [x] Create `db/migrations/` folder for schema versions
- [ ] Create initial migration `002_revised_schema.sql`
- [ ] Design tables: `upload_batches`, `raw_upload_data`, `processed_holdings`, `upload_summary_stats`
- [ ] Add indexes for performance optimization
- [ ] Create upload ID generation logic (YYYYMMDD_HHMMSS_broker format)
- [ ] Create database initialization script

### 1.3 Core SQLite Manager (Enhanced)
- [ ] Create `server/sqliteManager.js`
- [ ] Implement connection management
- [ ] Create upload batch management
- [ ] Create raw data storage operations
- [ ] Create data processing pipeline
- [ ] Create summary statistics calculation
- [ ] Add transaction support for data integrity
- [ ] Implement database backup functionality

## Phase 2: Server API Enhancement (Day 2)

### 2.1 Enhanced Server Structure
- [ ] Refactor `server.js` to use Express
- [ ] Add middleware for CORS and body parsing
- [ ] Implement file upload endpoint
- [ ] Add error handling middleware
- [ ] Create API route structure

### 2.2 API Endpoints Implementation (Revised)
```
POST   /api/upload                      - Upload Excel file and create upload batch
GET    /api/uploads                     - Get all upload batches with summary
GET    /api/uploads/:uploadId           - Get specific upload details with holdings
DELETE /api/uploads/:uploadId           - Delete upload batch and all related data
POST   /api/uploads/:uploadId/reprocess - Reprocess raw data with updated logic

GET    /api/uploads/:uploadId/holdings  - Get processed holdings for specific upload
GET    /api/uploads/:uploadId/summary   - Get pre-calculated summary stats
GET    /api/uploads/:uploadId/raw       - Get raw upload data (debugging)

GET    /api/uploads/compare             - Compare multiple uploads (?uploads=id1,id2,id3)
GET    /api/analytics/history           - Get upload history with trends
GET    /api/analytics/performance       - Get performance metrics across uploads

GET    /api/export/:uploadId/csv        - Export specific upload as CSV
GET    /api/export/combined/csv         - Export all uploads as combined CSV
```

### 2.3 Migration Manager
- [ ] Create `server/migrationManager.js`
- [ ] Implement schema version tracking
- [ ] Create automatic migration runner
- [ ] Add rollback capability
- [ ] Import existing CSV data to SQLite

## Phase 3: Frontend Data Layer Update (Day 3)

### 3.1 Portfolio Store Refactoring (Upload-Centric)
- [ ] Rename `portfolioStoreMemory.js` to `uploadStore.js`
- [ ] Replace in-memory storage with upload-centric API calls
- [ ] Implement upload batch management
- [ ] Add current upload selection state management
- [ ] Implement caching layer for upload-specific data
- [ ] Add offline capability detection
- [ ] Maintain backward compatibility for existing features

### 3.2 API Client Implementation (Enhanced)
- [ ] Create `js/api/uploadAPI.js` for upload operations
- [ ] Create `js/api/analyticsAPI.js` for cross-upload analytics
- [ ] Implement all new API endpoint calls
- [ ] Add error handling and retry logic for large uploads
- [ ] Implement request/response interceptors
- [ ] Add loading states management with progress tracking
- [ ] Create upload comparison utilities

### 3.3 File Upload Enhancement (Multi-Stage Processing)
- [ ] Update `components/upload.js` for new upload pipeline
- [ ] Add upload batch creation with unique ID generation
- [ ] Implement raw data storage step
- [ ] Add processing pipeline with progress tracking
- [ ] Show real-time processing status (pending/processing/completed)
- [ ] Add reprocessing capability for failed uploads
- [ ] Implement drag-and-drop improvements with batch support

## Phase 4: UI Components Update (Day 4) - Major Changes

### 4.1 New Upload Management Dashboard
- [ ] Create `components/uploadManager.js` - Central upload management
- [ ] Add upload history view with timeline
- [ ] Implement upload selection for analysis
- [ ] Add upload comparison interface
- [ ] Create upload status monitoring (processing states)
- [ ] Add reprocessing controls for failed uploads

### 4.2 Dashboard Enhancements (Upload-Specific)
- [ ] Update `components/dashboard.js` for upload-specific analysis
- [ ] Add upload selector dropdown in header
- [ ] Implement upload comparison charts (side-by-side)
- [ ] Add historical performance trending
- [ ] Create upload-specific portfolio distribution charts
- [ ] Add time-series performance visualization
- [ ] Implement interactive date range filtering

### 4.3 Holdings Management (Upload Context)
- [ ] Update `components/holdings.js` with upload context
- [ ] Add upload filter in holdings table
- [ ] Implement cross-upload holding comparison
- [ ] Add "Show Changes Since Last Upload" feature
- [ ] Create detailed holding history view
- [ ] Add bulk operations per upload (delete, export)
- [ ] Implement holding-level change tracking

### 4.4 New Navigation & Layout
- [ ] Create `components/uploadNavigation.js` - Upload timeline nav
- [ ] Add upload breadcrumbs (Home > Uploads > Specific Upload)
- [ ] Create upload comparison page layout
- [ ] Add upload analytics sidebar
- [ ] Implement responsive upload management grid
- [ ] Create upload status badges and indicators

### 4.5 Advanced Analytics Components
- [ ] Create `components/uploadComparison.js` - Side-by-side upload analysis
- [ ] Create `components/performanceTrends.js` - Historical performance
- [ ] Create `components/holdingChanges.js` - Track position changes
- [ ] Add `components/uploadInsights.js` - AI-like insights per upload
- [ ] Create `components/portfolioEvolution.js` - Portfolio changes over time

## Phase 5: Testing & Optimization (Day 5)

### 5.1 Database Performance
- [ ] Add database indexes optimization
- [ ] Implement query performance monitoring
- [ ] Add connection pooling if needed
- [ ] Optimize bulk insert operations
- [ ] Add database maintenance routines

### 5.2 Testing Suite
- [ ] Create unit tests for SQLite operations
- [ ] Test API endpoints with various scenarios
- [ ] Test migration scripts with sample data
- [ ] Performance testing with large datasets
- [ ] Cross-browser compatibility testing

### 5.3 Data Migration Testing
- [ ] Test CSV to SQLite migration
- [ ] Verify data integrity after migration
- [ ] Test rollback scenarios
- [ ] Validate export functionality
- [ ] Test with real broker files

## Database Schema Details

### Portfolios Table
```sql
CREATE TABLE portfolios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    broker TEXT NOT NULL,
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
    status TEXT DEFAULT 'active',
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Holdings Table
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

### Indexes for Performance
```sql
CREATE INDEX idx_holdings_portfolio_id ON holdings(portfolio_id);
CREATE INDEX idx_holdings_symbol ON holdings(symbol);
CREATE INDEX idx_holdings_company ON holdings(company_name);
CREATE INDEX idx_holdings_asset_type ON holdings(asset_type);
CREATE INDEX idx_holdings_broker ON holdings(broker);
CREATE INDEX idx_portfolios_broker ON portfolios(broker);
CREATE INDEX idx_portfolios_upload_date ON portfolios(upload_date);
```

## File Structure After Implementation (Revised)

```
portfolio-viewer-ui/
├── package.json                    # Dependencies and scripts
├── server.js                       # Express server with SQLite
├── db/
│   ├── portfolio.db               # SQLite database file
│   └── migrations/
│       ├── 001_initial_schema.sql
│       └── 002_revised_schema.sql  # New upload-centric schema
├── server/
│   ├── sqliteManager.js           # Core database operations
│   ├── migrationManager.js        # Schema migrations
│   ├── uploadProcessor.js         # Raw data processing pipeline
│   └── routes/
│       ├── uploads.js             # Upload management API routes
│       ├── analytics.js           # Cross-upload analytics
│       └── export.js              # Export functionality
├── js/
│   ├── api/
│   │   ├── uploadAPI.js           # Upload operations client
│   │   └── analyticsAPI.js        # Analytics API client
│   ├── data/
│   │   ├── uploadStore.js         # Upload-centric data store
│   │   ├── fileProcessor.js       # Excel processing (enhanced)
│   │   └── csvGenerator.js        # CSV export utility
│   └── components/
│       ├── uploadManager.js       # New: Upload history & management
│       ├── uploadNavigation.js    # New: Upload timeline navigation
│       ├── uploadComparison.js    # New: Compare multiple uploads
│       ├── performanceTrends.js   # New: Historical performance
│       ├── holdingChanges.js      # New: Position change tracking
│       └── portfolioEvolution.js  # New: Portfolio evolution over time
└── tests/
    ├── database.test.js           # SQLite operations tests
    ├── upload-processing.test.js  # Upload pipeline tests
    └── analytics.test.js          # Analytics tests
```

## Major UI Changes Required

### 1. **New Navigation Structure**
```
Home
├── Upload Manager (New)
│   ├── Upload History
│   ├── Current Upload
│   └── Upload Comparison
├── Dashboard (Updated - Upload Context)
│   ├── Upload Selector
│   ├── Upload-Specific Charts
│   └── Historical Trends
└── Analytics (New)
    ├── Performance Trends
    ├── Portfolio Evolution
    └── Cross-Upload Analysis
```

### 2. **Upload-Centric Workflow**
```
Upload File → Raw Storage → Processing → Upload Dashboard → Analytics
     ↓              ↓            ↓              ↓              ↓
Create Batch → Store JSON → Normalize → Show Results → Compare History
```

### 3. **New UI Components Needed**

#### **Upload Manager Component**
- Upload timeline with status indicators
- Reprocessing controls
- Upload deletion with confirmation
- Batch upload progress tracking

#### **Upload Selector**
- Dropdown in dashboard header
- Quick switch between uploads
- Show upload dates and broker info
- Current upload highlighting

#### **Upload Comparison Interface**
- Side-by-side upload comparison
- Performance delta visualization
- Holdings change tracking
- Interactive comparison charts

#### **Historical Trends**
- Upload-over-time performance
- Portfolio value evolution
- P&L trending charts
- Asset allocation changes

This revised approach transforms your application from a single-portfolio viewer to a comprehensive portfolio tracking system with full historical analysis capabilities!

## Success Criteria

### Functional Requirements
- [ ] Upload Excel files and store in SQLite database
- [ ] View all portfolios with summary statistics
- [ ] Compare multiple portfolios side-by-side
- [ ] Search and filter holdings across all portfolios
- [ ] Export data to CSV format
- [ ] Delete portfolios and their associated data
- [ ] Automatic backup of database file

### Performance Requirements
- [ ] Handle files with 10,000+ holdings efficiently
- [ ] Database operations complete within 2 seconds
- [ ] UI remains responsive during large data operations
- [ ] Memory usage stays under 100MB for typical usage

### Quality Requirements
- [ ] Zero data loss during migration from CSV
- [ ] Proper error handling for all edge cases
- [ ] Comprehensive logging for troubleshooting
- [ ] Database integrity maintained under all conditions
- [ ] Backward compatibility with existing features

## Risk Mitigation

### Data Loss Prevention
- Automatic database backups before major operations
- Transaction rollback on any operation failure
- CSV export available as fallback
- Migration validation with checksums

### Performance Issues
- Database indexes on frequently queried columns
- Pagination for large result sets
- Lazy loading for UI components
- Connection pooling for concurrent operations

### Development Risks
- Incremental implementation with rollback points
- Comprehensive testing at each phase
- Feature flags for gradual rollout
- Fallback to CSV system if critical issues arise

## Timeline Summary

- **Day 1**: Database setup and core infrastructure
- **Day 2**: Server API enhancement and endpoints
- **Day 3**: Frontend data layer updates
- **Day 4**: UI components and new features
- **Day 5**: Testing, optimization, and deployment

**Total Estimated Time**: 5 development days

This plan ensures a smooth transition from CSV-based storage to SQLite while maintaining all existing functionality and adding powerful new features for portfolio management.
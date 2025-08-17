# Portfolio Viewer - Web Application Specification

## Project Overview
A Single Page Application (SPA) built with plain vanilla JavaScript to visualize and manage investment portfolios from multiple brokers (Zerodha and Groww). The application will process Excel files uploaded by users and provide comprehensive investment analytics and portfolio insights.

## Core Objectives
- **Unified Portfolio View**: Consolidate investments from Zerodha and Groww into a single dashboard
- **Real-time Analytics**: Display portfolio performance, gains/losses, and asset allocation
- **Interactive Visualizations**: Provide charts and graphs for better financial insights
- **Data Privacy**: Process all data client-side without server dependencies
- **Responsive Design**: Ensure optimal experience across desktop and mobile devices

## Technical Requirements

### Technology Stack
- **Frontend**: Plain Vanilla JavaScript (ES6+)
- **Styling**: CSS3 with modern features (Grid, Flexbox, Custom Properties)
- **Charts**: Chart.js or D3.js for data visualizations
- **File Processing**: SheetJS (xlsx library) for Excel file parsing
- **Architecture**: Single Page Application (SPA) pattern
- **No Backend**: Client-side only application

### SPA Routing & Views
- **Routing Strategy**: Hash-based routing (e.g., #/dashboard, #/holdings) to avoid server configuration
- **Default Route**: `#/upload` when no data exists; `#/dashboard` when portfolio data is present
- **Views**:
  - `#/upload` – Upload Zerodha/Groww Excel files and map columns
  - `#/dashboard` – Portfolio overview, KPIs, charts
  - `#/holdings` – Holdings table with filters/sort
  - `#/analytics` – Performance, allocation trends, tax breakdown
  - `#/brokers` – Broker comparison and per-broker insights
  - `#/settings` – Preferences (currency, date format, data persistence, theme)
  - `#/about` – App info and privacy notes

### Browser Support
- Modern browsers (Chrome 80+, Firefox 75+, Safari 13+, Edge 80+)
- ES6+ features support required

## Functional Requirements

### 1. File Upload & Data Processing
- **Excel File Support**: Accept .xlsx and .xls files from Zerodha and Groww
- **Data Validation**: Validate file format and required columns
- **Error Handling**: Provide clear feedback for invalid or corrupted files
- **Data Parsing**: Extract investment data including:
  - Stock/Fund names and symbols
  - Quantities and prices
  - Purchase dates
  - Current values
  - Profit/Loss calculations
  - Broker information

#### Broker File Formats & Column Mapping
- Provide a mapping UI to reconcile broker-specific column names to the app's canonical schema.
- Persist successful mappings in local storage per broker for reuse.
- Zerodha typical columns (examples; user can remap): `Symbol`, `ISIN`, `Quantity`, `Avg. Price`, `LTP`, `P&L`, `Trade Date`.
- Groww typical columns (examples; user can remap): `Security Name`, `Ticker`, `Qty`, `Buy Price`, `Current Price`, `Investment`, `Gain/Loss`, `Purchase Date`.
- Required canonical fields after mapping: `symbol`, `companyName`, `quantity`, `avgPrice`, `currentPrice` (optional if not present), `purchaseDate` (optional), `broker`.
- Optional fields: `isin`, `sector`, `assetType`, `dividends`.

### 1.a User Input: Files and Upload UX
- Supported input sources (initial):
  - Zerodha holdings export (e.g., `holdings(zerodha).xlsx`)
  - Groww mutual funds export (e.g., `Mutual_Funds(groww).xlsx`)
- Upload methods: drag-and-drop area or file picker.
- Multiple files allowed per broker; files are merged by canonical keys.
- After selecting files:
  1) The app auto-detects broker type from filename and headers (fallback to manual selection)
  2) Shows a preview grid (first 20 rows) and inferred column mapping
  3) User confirms or adjusts mapping; mappings can be saved per broker
  4) App validates required fields; shows inline errors with suggestions
  5) On confirm, data is normalized and added to the portfolio store

#### 1.b Expected Headers for the Provided Samples (auto-detection + mapping)
Note: Exact column names may vary; the app uses fuzzy matching and allows manual overrides.

- Groww mutual funds sample: common headers observed/expected
  - `Scheme Name` | `Security Name`
  - `Ticker` | `Scheme Code` (optional)
  - `Units`
  - `Avg NAV` | `Average NAV` | `Buy Price`
  - `Current NAV` | `Current Price`
  - `Investment` | `Amount Invested`
  - `Current Value`
  - `Gain/Loss` | `P&L`
  - `Folio` (optional but recommended)
  - `Category` | `Sub-Category` (optional)
  - `AMC` (optional)
  - `Purchase Date` | `First Purchase Date` (optional)
  - `XIRR` (optional)

  Canonical mapping for Groww sample (defaults; user editable):
  - `Scheme Name` → `companyName`
  - `Ticker`/`Scheme Code` → `symbol`
  - `Units` → `quantity`
  - `Avg NAV`/`Buy Price` → `avgPrice`
  - `Current NAV`/`Current Price` → `currentPrice`
  - `Investment` → `investedValue`
  - `Current Value` → `marketValue`
  - `Gain/Loss` → `pnl`
  - `Folio` → `folio` (stored as optional field)
  - `Category`/`Sub-Category` → `mfCategory` (optional)
  - `AMC` → `amc` (optional)
  - `Purchase Date` → `purchaseDate` (optional)
  - Set `assetType` = `MutualFund`; set `broker` = `groww`

- Zerodha holdings sample: common headers observed/expected
  - `Symbol`
  - `ISIN` (optional)
  - `Qty.` | `Quantity`
  - `Avg. Price` | `Avg. cost`
  - `LTP` | `Last Traded Price`
  - `Current value` | `Current Value`
  - `P&L` | `P/L`
  - `Exchange` (optional)
  - `Sector` (optional)
  - `Product` (e.g., `EQUITY`, `ETF`) (optional)
  - `Trade Date` | `Purchase Date` (optional)

  Canonical mapping for Zerodha sample (defaults; user editable):
  - `Symbol` → `symbol`
  - `ISIN` → `isin` (optional)
  - `Qty.`/`Quantity` → `quantity`
  - `Avg. Price`/`Avg. cost` → `avgPrice`
  - `LTP` → `currentPrice`
  - `Current value` → `marketValue`
  - `P&L` → `pnl`
  - `Exchange` → `exchange` (optional)
  - `Sector` → `sector` (optional)
  - `Product` → `assetType` (optional; default `Equity`)
  - `Trade Date`/`Purchase Date` → `purchaseDate` (optional)
  - Set `broker` = `zerodha`

#### 1.c Validation Rules
- Required after mapping:
  - Groww MF: `companyName`, `quantity`, one of (`avgPrice` or `investedValue`), and at least one of (`currentPrice` or `marketValue`).
  - Zerodha holdings: `symbol`, `quantity`, and at least one of (`avgPrice`, `currentPrice`).
- Numeric parsing: strip `,` thousands separators; handle `₹`/currency symbols; support parentheses for negatives.
- Date parsing: accept `DD-MM-YYYY`, `DD/MM/YYYY`, `YYYY-MM-DD`, and locale variants; invalid dates flagged.
- Duplicates: rows with identical key (Equity: `symbol+broker`; MF: `companyName+folio+broker`) are aggregated by summing quantities and value-weighted average price.
- Outliers: extreme `pnlPercent` (> ±300%) flagged for review.

#### 1.d Merge & Update Behavior
- Append vs Replace: User chooses when uploading a new file for an existing broker.
- Merge logic:
  - Equity: group by `symbol` (case-insensitive), optionally by `exchange` if present.
  - Mutual funds: group by `companyName + folio` when `folio` present; else by `companyName`.
- Recompute derived fields: `marketValue`, `investedValue`, `pnl`, `pnlPercent` recalculated if source lacks them.

#### 1.e UX States & Errors
- Show per-file chip with status: Pending → Processing → Mapped → Imported or Failed.
- Inline mapping warnings for missing or ambiguous columns with one-click fixes.
- Downloadable sample templates for both brokers generated by the app.

### 2. Portfolio Dashboard
- **Summary Cards**: Display total portfolio value, today's P&L, overall P&L
- **Asset Allocation**: Pie chart showing distribution across asset classes
- **Top Performers**: List of best and worst performing investments
- **Sector Distribution**: Breakdown by industry sectors
- **Broker Comparison**: Side-by-side comparison of Zerodha vs Groww portfolios

### 3. Investment Analytics
- **Performance Charts**: 
  - Portfolio value over time (line chart)
  - Monthly returns (bar chart)
  - Asset allocation trends
- **Risk Analysis**: Portfolio diversification metrics
- **Dividend Tracking**: Dividend income over time
- **Tax Implications**: Capital gains categorization (short-term vs long-term)
  - India-specific STCG/LTCG rules (configurable holding period thresholds)

### 4. Individual Holdings View
- **Searchable Table**: List all holdings with sorting and filtering
- **Stock Details**: Individual stock performance and metrics
- **Transaction History**: Purchase history for each holding
- **Target Price Tracking**: Set and monitor target prices

### 5. Data Export & Reporting
- **PDF Reports**: Generate portfolio summary reports
- **CSV Export**: Export filtered data for external analysis
- **Print-friendly Views**: Optimized layouts for printing

## User Interface Requirements

### 1. Layout & Navigation
- **Header**: Application logo, navigation menu, portfolio summary
- **Sidebar**: Quick filters, portfolio selector, recent uploads
- **Main Content**: Dynamic content area based on selected view
- **Footer**: App version, data sources, last updated timestamp

### 2. Visual Design
- **Color Scheme**: Professional financial theme (blues, greens for gains, reds for losses)
- **Typography**: Clean, readable fonts optimized for financial data
- **Icons**: Financial and investment-themed icons
- **Responsive**: Mobile-first design with breakpoints at 768px and 1200px

### 3. User Experience
- **Loading States**: Progress indicators during file processing
- **Empty States**: Helpful messaging when no data is available
- **Tooltips**: Contextual help for complex financial metrics
- **Keyboard Navigation**: Support for keyboard-only users
- **Accessibility**: WCAG 2.1 AA compliance

## Data Models

### Portfolio Structure
```javascript
{
  id: "unique_id",
  broker: "zerodha|groww",
  uploadDate: "timestamp",
  totalValue: "number",
  totalInvestment: "number",
  totalPnL: "number",
  holdings: [...]
}
```

### Holding Structure
```javascript
{
  symbol: "RELIANCE",
  companyName: "Reliance Industries Ltd",
  quantity: 10,
  avgPrice: 2500,
  currentPrice: 2650,
  marketValue: 26500,
  investedValue: 25000,
  pnl: 1500,
  pnlPercent: 6,
  sector: "Oil & Gas",
  assetType: "Equity",
  purchaseDate: "2024-01-15",
  broker: "zerodha"
}
```

## Technical Implementation

### 1. File Processing Pipeline
- File upload validation
- Excel parsing using SheetJS
- Data normalization and standardization
- Error handling and user feedback
- Local storage persistence
  - Store raw parsed rows per upload with broker tag
  - Store normalized holdings and computed aggregates
  - Store user-defined column mappings per broker

### 2. State Management
- Centralized state store (vanilla JS)
- Observer pattern for UI updates
- Local storage for data persistence
- Session management
  - In-memory cache with serialization to local storage
  - Simple pub/sub for route and state changes

### 3. Chart Library Integration
- Chart.js for standard charts (pie, bar, line)
- Custom chart configurations for financial data
- Responsive chart sizing
- Export chart functionality
  - Provide PNG export from charts; defer PDF to reporting phase

### 4. Performance Considerations
- Lazy loading for large datasets
- Virtual scrolling for large tables
- Debounced search and filtering
- Optimized re-rendering
  - Avoid full re-draw on small state changes; diff-based updates for tables
  - Web Worker (optional, later) for heavy computations on large portfolios

### 5. User Flows
- First-time user:
  1) Land on `#/upload` → 2) Upload Zerodha/Groww files → 3) Map columns if needed → 4) Review parsed preview → 5) Save → 6) Redirect to `#/dashboard`.
- Returning user with saved data: Open app → Auto-load last state → Land on `#/dashboard` → Navigate to `#/holdings`/`#/analytics` as needed.
- Update data: Go to `#/upload` → Add new files (append/replace options) → Recompute aggregates → Persist.

## Security & Privacy

### Data Security
- **Client-side Processing**: All data processing happens in the browser
- **No Data Transmission**: Files are processed locally, never sent to servers
- **Local Storage**: Data stored in browser's local storage
- **Data Encryption**: Consider encrypting sensitive data in local storage

### Privacy Features
- **Clear Data Option**: Allow users to clear all stored data
- **Session Management**: Option to work in temporary mode
- **No Tracking**: No analytics or tracking scripts
  
### Data Limits & Persistence
- Max file size per upload: 10 MB (soft limit; warn if larger)
- Supported sheets: first sheet by default; allow user to pick if multiple sheets exist
- Persistence scope: browser local storage; optional "session-only" mode to avoid persistence

## File Structure
```
portfolio-viewer/
├── index.html
├── css/
│   ├── main.css
│   ├── components.css
│   └── responsive.css
├── js/
│   ├── main.js
│   ├── data/
│   │   ├── fileProcessor.js
│   │   ├── portfolioStore.js
│   │   └── validators.js
│   ├── components/
│   │   ├── dashboard.js
│   │   ├── charts.js
│   │   ├── tables.js
│   │   └── modals.js
│   └── utils/
│       ├── helpers.js
│       ├── formatters.js
│       └── calculations.js
├── lib/
│   ├── xlsx.min.js
│   ├── chart.min.js
│   └── jspdf.min.js
└── assets/
    ├── images/
    └── icons/
```

## Development Phases

### Phase 1: Foundation (Week 1)
- Setup project structure
- Implement file upload functionality
- Basic Excel parsing
- Simple data display
 - Hash router scaffolding and basic navigation

### Phase 2: Core Features (Week 2)
- Portfolio dashboard
- Basic charts implementation
- Holdings table with sorting/filtering
- Responsive design
 - Column mapping UI and persistence

### Phase 3: Advanced Analytics (Week 3)
- Advanced charts and visualizations
- Performance analytics
- Sector analysis
- Risk metrics
 - Tax categorization and reporting basics (STCG/LTCG)

### Phase 4: Enhancement (Week 4)
- PDF export functionality
- Advanced filtering
- Target price tracking
- Performance optimizations
 - Broker comparison view

### Phase 5: Polish (Week 5)
- UI/UX improvements
- Accessibility features
- Testing and bug fixes
- Documentation

## Success Metrics
- **Functionality**: Successfully processes Zerodha and Groww Excel files
- **Performance**: Handles portfolios with 100+ holdings smoothly
- **Usability**: Intuitive interface requiring minimal learning curve
- **Responsiveness**: Works seamlessly on mobile and desktop
- **Accuracy**: Calculations match broker statements

## Future Enhancements (Optional)
- Support for additional brokers
- Real-time price updates (with API integration)
- Goal tracking and SIP planning
- Advanced tax reporting
- Portfolio rebalancing suggestions
- Benchmark comparison
- Social features (portfolio sharing)

## Notes
- This is a client-side only application for maximum privacy and security
- All data processing happens in the browser
- No server-side dependencies required
- Files are processed locally and not transmitted anywhere
- Users maintain full control of their financial data

---

**Created**: August 17, 2025  
**Last Updated**: August 17, 2025  
**Version**: 1.0
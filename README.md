# Portfolio Viewer UI 📊

A full-stack portfolio management application that processes Excel files from brokers (Zerodha, Groww) and provides comprehensive portfolio visualization and analysis with local SQLite database storage.

## ✨ Features

- **Multi-Broker Support**: Zerodha Holdings & Groww Mutual Funds
- **Smart Data Processing**: Automatic Excel parsing with business logic
- **Interactive Dashboard**: Portfolio distribution, stock & mutual fund charts
- **SQLite Database**: Local persistent storage with full SQL capabilities
- **Data Persistence**: Portfolio data survives application restarts
- **Responsive Design**: Works on desktop and mobile devices
- **Privacy-First**: All data stored locally - no external servers

## 🚀 Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/portfolio-viewer-ui.git
   cd portfolio-viewer-ui
   ```

2. **Start the server**
   ```bash
   # Install dependencies
   npm install
   
   # Start the Node.js server with SQLite support
   npm start
   # or
   node server.js
   ```

3. **Open in browser**
   ```
   http://localhost:3000
   ```

## 📁 Project Structure

```
portfolio-viewer-ui/
├── index.html              # Main application entry point
├── server.js               # Node.js Express server with API endpoints
├── package.json            # Dependencies and scripts
├── css/
│   ├── main.css            # Core styles and theme
│   ├── components.css      # Component-specific styles
│   └── responsive.css      # Mobile-first responsive design
├── js/
│   ├── components/
│   │   ├── upload.js       # File upload & preview component
│   │   ├── dashboard.js    # Portfolio dashboard with charts
│   │   └── holdings.js     # Complete database table view
│   ├── data/
│   │   ├── fileProcessor.js           # Generic Excel file processor
│   │   ├── specificFileProcessor.js  # Broker-specific logic
│   │   ├── portfolioStore.js         # SQLite-backed data store
│   │   └── csvGenerator.js           # CSV export functionality
│   ├── router.js           # Client-side routing
│   └── main.js            # Application initialization
├── server/
│   ├── sqliteManager.js    # SQLite database operations
│   └── migrationManager.js # Database schema migrations
├── db/
│   ├── portfolio.db        # SQLite database file
│   └── migrations/         # Database schema version files
└── sample-files/          # Example Excel files for testing
```

## 🔧 Supported File Formats

### Zerodha Holdings
- **File Pattern**: `holdings-*.xlsx`
- **Required Columns**: Instrument, Qty, Avg. cost, LTP, P&L
- **Asset Detection**: Equity vs Mutual Fund (based on "direct plan" keyword)

### Groww Mutual Funds
- **File Pattern**: `Mutual_Funds_*.xlsx`
- **Required Columns**: Scheme Name, AMC, Units, Invested Value, Current Value, Returns
- **Business Logic**: All treated as Mutual Funds

## 📊 Dashboard Features

### Portfolio Overview
- Total portfolio value and investment amount
- Overall P&L with percentage
- Downloadable unified CSV

### Smart Grouping
- **Nifty 50 Index Funds**: All Nifty 50 schemes grouped together
- **LargeMidCap 250 Funds**: LargeMidCap schemes grouped together  
- **Parag Parikh Flexi Cap**: All Parag Parikh schemes grouped together
- **Individual Display**: Other funds shown separately

### Interactive Charts
- Portfolio distribution (Stock vs Mutual Fund)
- Stock distribution (all individual stocks)
- Mutual fund distribution (grouped by fund families)
- Dynamic color palette for multiple items

## 💾 Database & Storage

### SQLite Database Schema
```sql
-- Portfolio metadata
portfolios (id, broker, file_name, upload_date, holdings_count, total_value, total_investment, total_pnl)

-- Individual holdings
holdings (id, portfolio_id, company_name, symbol, quantity, avg_price, current_price, market_value, invested_value, pnl, pnl_percent, asset_type, broker)
```

### API Endpoints
- `POST /api/portfolio/upload` - Upload and process Excel file
- `GET /api/portfolio/list` - Get all portfolios
- `GET /api/portfolio/:id/holdings` - Get holdings for specific portfolio
- `DELETE /api/portfolio/:id` - Delete portfolio and its holdings
- `GET /api/holdings/search` - Search holdings across all portfolios
- `GET /api/export/csv` - Export all data as CSV

## 💾 Data Processing

### Business Logic
- **Zerodha**: Symbol contains "direct plan" → Mutual Fund, else Equity
- **Groww**: All holdings → Mutual Fund
- **Grouping**: Smart keyword-based fund family grouping
- **Calculations**: P&L, percentages, totals automatically computed

### CSV Output Format
16 columns including:
- Company Name, Symbol, Asset Type, Broker
- Quantity, Avg Price, Current Price
- Invested Value, Market Value, P&L, P&L%
- AMC, ISIN, Sector, NAV Date, Last Updated

## � Migration from CSV to SQLite

The application supports automatic migration from the previous CSV-based storage:

1. **Backward Compatibility**: Existing CSV files automatically imported to SQLite
2. **Data Preservation**: All historical data preserved during migration
3. **Zero Downtime**: Migration happens seamlessly on first startup
4. **Rollback Support**: CSV export functionality maintained

## 🛡️ Privacy & Security

- **Local Storage Only**: SQLite database stored locally in `/db` folder
- **No External Servers**: All data processing happens on your machine
- **No Cloud Sync**: Complete data privacy and control
- **Portable Database**: Single file database can be backed up easily

## 🎨 Technical Stack

- **Backend**: Node.js with Express server
- **Database**: SQLite with better-sqlite3 driver
- **Frontend**: Vanilla JavaScript (ES6+)
- **Charts**: Chart.js for interactive visualizations
- **Excel Processing**: SheetJS (XLSX library)
- **Styling**: CSS3 with CSS Variables for theming
- **Architecture**: Component-based SPA with RESTful API

## 📋 Dependencies

```json
{
  "dependencies": {
    "better-sqlite3": "^8.7.0",
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "multer": "^1.4.5"
  }
}
```

## 📱 Browser Compatibility

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## 🚦 Development

### Adding New Brokers

1. **Create processor** in `specificFileProcessor.js`
2. **Add detection logic** in `detectBrokerFromFile()`
3. **Define column mapping** in broker-specific method
4. **Update business logic** for asset type classification

### Customizing Charts

1. **Modify grouping logic** in `dashboard.js`
2. **Update color palette** in `getChartColors()` method
3. **Add new chart types** in dashboard component

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Chart.js](https://www.chartjs.org/) for beautiful charts
- [SheetJS](https://sheetjs.com/) for Excel processing
- All the open source contributors

## 📞 Support

If you encounter any issues or have questions:

1. Check the browser console for error messages
2. Ensure your Excel files match the supported formats
3. Try with the provided sample files first
4. Open an issue on GitHub

---

**Made with ❤️ for portfolio management enthusiasts**
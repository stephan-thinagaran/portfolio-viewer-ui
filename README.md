# Portfolio Viewer UI 📊

A client-side portfolio management application that processes Excel files from brokers (Zerodha, Groww) and provides comprehensive portfolio visualization and analysis.

## ✨ Features

- **Multi-Broker Support**: Zerodha Holdings & Groww Mutual Funds
- **Smart Data Processing**: Automatic Excel parsing with business logic
- **Interactive Dashboard**: Portfolio distribution, stock & mutual fund charts
- **Unified Database**: Complete portfolio data in single CSV format
- **Privacy-First**: All data stays in your browser - no server storage
- **Responsive Design**: Works on desktop and mobile devices

## 🚀 Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/portfolio-viewer-ui.git
   cd portfolio-viewer-ui
   ```

2. **Start local server**
   ```bash
   # Using Python
   python -m http.server 8000
   
   # Using Node.js
   npx serve .
   
   # Using PHP
   php -S localhost:8000
   ```

3. **Open in browser**
   ```
   http://localhost:8000
   ```

## 📁 Project Structure

```
portfolio-viewer-ui/
├── index.html              # Main application entry point
├── css/
│   ├── main.css            # Core styles and theme
│   └── components.css      # Component-specific styles
├── js/
│   ├── components/
│   │   ├── upload.js       # File upload & preview component
│   │   ├── dashboard.js    # Portfolio dashboard with charts
│   │   └── holdings.js     # Complete database table view
│   ├── data/
│   │   ├── fileProcessor.js           # Generic Excel file processor
│   │   ├── specificFileProcessor.js  # Broker-specific logic
│   │   ├── portfolioStoreMemory.js   # In-memory data store
│   │   └── csvGenerator.js           # Unified CSV generation
│   ├── router.js           # Client-side routing
│   └── main.js            # Application initialization
├── sample-files/          # Example Excel files for testing
└── db/                   # Generated CSV database (gitignored)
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

## 🛡️ Privacy & Security

- **Client-Side Only**: No data sent to external servers
- **Memory Storage**: Data cleared when browser closes
- **Local Processing**: Excel parsing done in browser
- **No Tracking**: No analytics or user tracking

## 🎨 Technical Stack

- **Frontend**: Vanilla JavaScript (ES6+)
- **Charts**: Chart.js for interactive visualizations
- **Excel Processing**: SheetJS (XLSX library)
- **Styling**: CSS3 with CSS Variables for theming
- **Architecture**: Component-based SPA with client-side routing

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
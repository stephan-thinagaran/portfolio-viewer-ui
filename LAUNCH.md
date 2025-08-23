# Portfolio Viewer - Launch Instructions

## 🚀 How to Launch Your Application

### Prerequisites
- Node.js installed on your system
- All dependencies installed (run `npm install` if needed)

### Launch Steps

1. **Open PowerShell in project directory:**
   ```bash
   cd C:\GitStephan\portfolio-viewer-web-ui
   ```

2. **Start the server:**
   ```bash
   node server.js
   ```

3. **Open your browser and visit:**
   ```
   http://localhost:3000
   ```

### What You'll See
- Server initializes SQLite database automatically
- All API endpoints are available
- Upload and manage your portfolio files
- Data is persistently stored in `data/portfolio.db`

### Stopping the Application
- Press `Ctrl+C` in the terminal to stop the server
- Database connection will close gracefully

## 📁 Project Structure (Clean)

```
portfolio-viewer-web-ui/
├── server.js                 # Main server with SQLite integration
├── package.json              # Dependencies
├── index.html                # Main web interface
├── server/
│   ├── sqliteManager.js      # SQLite database operations
│   └── csvManager.js         # Legacy CSV operations
├── db/
│   └── migrations/           # Database schema migrations
├── data/                     # SQLite database storage
├── css/                      # Stylesheets
├── js/                       # Frontend JavaScript
├── sample-files/             # Sample portfolio files
└── docs/                     # Documentation
```

## 🎯 Ready to Use!

Your Portfolio Viewer now has:
- ✅ SQLite database for persistent storage
- ✅ Upload-centric architecture with unique IDs
- ✅ Raw data preservation for audit trails
- ✅ RESTful API endpoints
- ✅ Backward compatibility with existing frontend
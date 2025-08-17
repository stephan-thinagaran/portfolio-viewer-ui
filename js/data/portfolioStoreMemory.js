// In-memory portfolio data store (NO localStorage - pure memory only)
class PortfolioStore {
  constructor() {
    this.data = {
      portfolios: [],
      holdings: [],
      lastUpdated: null,
      csvContent: null,
      version: '1.0'
    };
    this.subscribers = new Set();
    console.log('📊 Portfolio store initialized (memory-only, no localStorage)');
  }

  // Add portfolio data (replaces all existing data)
  addPortfolio(broker, rawData, holdings) {
    console.log(`🔍 PortfolioStore - Adding portfolio:`, { broker, rawDataLength: rawData?.length, holdingsLength: holdings?.length });
    
    // Clear existing data first (NO NOTIFICATION)
    this.data = {
      portfolios: [],
      holdings: [],
      csvContent: null,
      lastUpdated: null,
      version: '1.0'
    };
    
    const portfolio = {
      id: `${broker}-${Date.now()}`,
      broker,
      uploadDate: new Date().toISOString(),
      rawRows: rawData?.length || 0,
      holdings: holdings?.length || 0,
      totalValue: this.calculateTotal(holdings, 'marketValue'),
      totalInvestment: this.calculateTotal(holdings, 'investedValue'),
      totalPnL: this.calculateTotal(holdings, 'pnl')
    };

    console.log(`🔍 PortfolioStore - Created portfolio:`, portfolio);

    // Add new data
    this.data.portfolios.push(portfolio);
    this.data.holdings = [...holdings]; // Store holdings directly
    this.data.lastUpdated = new Date().toISOString();
    
    // Generate CSV content
    this.data.csvContent = csvGenerator.generateCSV(holdings);
    
    // Save CSV to server database (background operation)
    this.saveCSVToServer();
    
    // NO SUBSCRIBER NOTIFICATIONS TO PREVENT BLOCKING
    console.log('📊 Portfolio added successfully (memory-only, no localStorage, no notifications)');
    
    return portfolio;
  }

  // Get all holdings
  getHoldings() {
    return this.data.holdings || [];
  }

  // Get portfolio summary using CSV generator
  getSummary() {
    if (!this.data.holdings || this.data.holdings.length === 0) {
      return { 
        totalInvestment: 0, 
        totalMarketValue: 0, 
        totalPnL: 0, 
        totalPnLPercent: 0, 
        count: 0,
        byBroker: {},
        byAssetType: {},
        holdings: []
      };
    }

    return csvGenerator.getSummary(this.data.holdings);
  }

  // Get CSV content
  getCSVContent() {
    return this.data.csvContent;
  }

  // Download CSV file
  downloadCSV() {
    if (!this.data.csvContent) {
      console.warn('⚠️ No CSV content available');
      return null;
    }
    
    return csvGenerator.downloadCSV(this.data.csvContent, 'portfolio_export');
  }

  // Utility: calculate total for a field
  calculateTotal(items, field) {
    if (!items || !Array.isArray(items) || items.length === 0) {
      return 0;
    }
    return items.reduce((sum, item) => sum + (parseFloat(item[field]) || 0), 0);
  }

  // Clear all data (NO localStorage involved)
  clear(notify = false) {
    console.log('🧹 Clearing portfolio data (memory-only)...');
    this.data = {
      portfolios: [],
      holdings: [],
      csvContent: null,
      lastUpdated: null,
      version: '1.0'
    };
    
    // Clear excessive subscribers to prevent performance issues
    if (this.subscribers.size > 5) {
      console.warn(`🧹 Clearing ${this.subscribers.size} subscribers to prevent performance issues`);
      this.subscribers.clear();
    }
    
    // NO NOTIFICATIONS to prevent blocking
    console.log('🧹 Portfolio cleared (memory-only, no localStorage, no notifications)');
  }

  // Subscribe to changes (minimal implementation)
  subscribe(callback) {
    // Prevent duplicate subscriptions
    if (this.subscribers.has(callback)) {
      console.warn('⚠️ Attempted to subscribe an already subscribed callback');
      return () => this.subscribers.delete(callback);
    }
    
    this.subscribers.add(callback);
    console.log(`📢 New subscriber added. Total subscribers: ${this.subscribers.size}`);
    
    // Warn if too many subscribers
    if (this.subscribers.size > 3) {
      console.warn(`⚠️ Too many subscribers (${this.subscribers.size})! This may cause performance issues.`);
    }
    
    return () => {
      this.subscribers.delete(callback);
      console.log(`📢 Subscriber removed. Total subscribers: ${this.subscribers.size}`);
    };
  }

  // Get last updated time
  getLastUpdated() {
    return this.data.lastUpdated;
  }

  // Check if store has data
  hasData() {
    return this.data.holdings && this.data.holdings.length > 0;
  }

  // Clear all subscribers (emergency cleanup)
  clearAllSubscribers() {
    const count = this.subscribers.size;
    this.subscribers.clear();
    console.log(`🧹 Cleared ${count} subscribers`);
  }

  // Save CSV content to server database
  async saveCSVToServer() {
    if (!this.data.csvContent) {
      console.warn('⚠️ No CSV content to save to server');
      return;
    }

    try {
      console.log('💾 Saving CSV to server database...');
      const result = await csvGenerator.saveToServer(this.data.csvContent);
      
      if (result.success) {
        console.log(`✅ CSV saved to server: ${result.filename}`);
      } else {
        console.warn('⚠️ Failed to save CSV to server:', result.error);
      }
    } catch (error) {
      console.error('❌ Error saving CSV to server:', error);
    }
  }
}

// Export for global use - MEMORY ONLY, NO localStorage
window.portfolioStore = new PortfolioStore();
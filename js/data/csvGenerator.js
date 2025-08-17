// CSV Generator for unified portfolio data
class CSVGenerator {
  constructor() {
    this.headers = [
      'Broker',
      'Asset_Type', 
      'Company_Name',
      'Symbol',
      'Quantity',
      'Avg_Price',
      'Current_Price',
      'Invested_Value',
      'Market_Value',
      'PnL',
      'PnL_Percent',
      'Category',
      'AMC',
      'Folio',
      'Exchange',
      'Upload_Date'
    ];
  }

  // Convert broker-specific holding to unified model
  unifyHolding(holding) {
    const unified = {
      broker: holding.broker || 'Unknown',
      assetType: this.normalizeAssetType(holding.assetType),
      companyName: holding.companyName || holding.schemeName || 'Unknown',
      symbol: holding.symbol || '',
      quantity: parseFloat(holding.quantity) || 0,
      avgPrice: parseFloat(holding.avgPrice) || 0,
      currentPrice: parseFloat(holding.currentPrice) || 0,
      investedValue: parseFloat(holding.investedValue) || 0,
      marketValue: parseFloat(holding.marketValue) || 0,
      pnl: parseFloat(holding.pnl) || 0,
      pnlPercent: 0,
      category: holding.category || '',
      amc: holding.amc || '',
      folio: holding.folio || '',
      exchange: holding.exchange || '',
      uploadDate: new Date().toISOString().split('T')[0]
    };

    // Calculate P&L percentage
    if (unified.investedValue > 0) {
      unified.pnlPercent = (unified.pnl / unified.investedValue) * 100;
    }

    return unified;
  }

  normalizeAssetType(assetType) {
    if (!assetType) return 'Unknown';
    const type = assetType.toLowerCase();
    if (type.includes('mutual') || type.includes('fund')) return 'Mutual Fund';
    if (type.includes('equity') || type.includes('stock')) return 'Equity';
    if (type.includes('bond')) return 'Bond';
    if (type.includes('etf')) return 'ETF';
    return assetType;
  }

  // Generate CSV content from holdings array
  generateCSV(holdings) {
    console.log(`📄 Generating CSV for ${holdings.length} holdings`);
    
    if (holdings.length === 0) {
      console.log(`📄 No holdings to generate CSV for`);
      return this.headers.join(',') + '\n';
    }
    
    try {
      // Convert to unified model
      const unifiedHoldings = holdings.map(holding => this.unifyHolding(holding));
      
      // Generate CSV rows
      const csvRows = [
        this.headers.join(','), // Header row
        ...unifiedHoldings.map(holding => this.formatCSVRow(holding))
      ];
      
      const csvContent = csvRows.join('\n');
      console.log(`📄 Generated CSV with ${csvRows.length - 1} rows, ${csvContent.length} characters`);
      
      return csvContent;
    } catch (error) {
      console.error('❌ Error generating CSV:', error);
      return this.headers.join(',') + '\n';
    }
  }

  formatCSVRow(holding) {
    return [
      this.escapeCSVField(holding.broker),
      this.escapeCSVField(holding.assetType),
      this.escapeCSVField(holding.companyName),
      this.escapeCSVField(holding.symbol),
      holding.quantity.toString(),
      holding.avgPrice.toFixed(2),
      holding.currentPrice.toFixed(2),
      holding.investedValue.toFixed(2),
      holding.marketValue.toFixed(2),
      holding.pnl.toFixed(2),
      holding.pnlPercent.toFixed(2),
      this.escapeCSVField(holding.category),
      this.escapeCSVField(holding.amc),
      this.escapeCSVField(holding.folio),
      this.escapeCSVField(holding.exchange),
      holding.uploadDate
    ].join(',');
  }

  escapeCSVField(field) {
    if (!field) return '';
    const str = field.toString();
    // Escape fields that contain commas, quotes, or newlines
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  // Save CSV to server database (single file)
  async saveToServer(csvContent) {
    try {
      const response = await fetch('/api/csv/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          csvContent: csvContent
        })
      });

      const result = await response.json();
      
      if (result.success) {
        console.log(`💾 Portfolio database updated: ${result.filename}`);
        console.log(`📊 Records saved: ${result.size} characters`);
      } else {
        console.warn('⚠️ Failed to update portfolio database:', result.error);
      }
      
      return result;
    } catch (error) {
      console.error('❌ Error updating portfolio database:', error);
      return { success: false, error: error.message };
    }
  }

  // Load CSV from server database
  async loadFromServer() {
    try {
      const response = await fetch('/api/csv/load');
      const result = await response.json();
      
      if (result.success) {
        console.log(`📖 Portfolio database loaded: ${result.size} characters`);
        return result.content;
      } else {
        console.log('� No portfolio database found');
        return null;
      }
    } catch (error) {
      console.error('❌ Error loading portfolio database:', error);
      return null;
    }
  }

  // Download CSV file (browser download only)
  downloadCSV(csvContent, filename = 'portfolio_export') {
    const timestamp = new Date().toISOString().split('T')[0];
    const fullFilename = `${filename}_${timestamp}.csv`;
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', fullFilename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      console.log(`📥 Downloaded CSV: ${fullFilename}`);
      return fullFilename;
    } else {
      console.error('❌ Browser does not support file downloads');
      return null;
    }
  }

  // Get summary statistics from unified holdings
  getSummary(holdings) {
    const unifiedHoldings = holdings.map(holding => this.unifyHolding(holding));
    
    const totalInvestment = unifiedHoldings.reduce((sum, h) => sum + h.investedValue, 0);
    const totalMarketValue = unifiedHoldings.reduce((sum, h) => sum + h.marketValue, 0);
    const totalPnL = totalMarketValue - totalInvestment;
    const totalPnLPercent = totalInvestment > 0 ? (totalPnL / totalInvestment) * 100 : 0;

    // Group by broker
    const brokerSummary = {};
    unifiedHoldings.forEach(holding => {
      if (!brokerSummary[holding.broker]) {
        brokerSummary[holding.broker] = {
          count: 0,
          investment: 0,
          marketValue: 0,
          pnl: 0
        };
      }
      brokerSummary[holding.broker].count++;
      brokerSummary[holding.broker].investment += holding.investedValue;
      brokerSummary[holding.broker].marketValue += holding.marketValue;
      brokerSummary[holding.broker].pnl += holding.pnl;
    });

    // Group by asset type
    const assetTypeSummary = {};
    unifiedHoldings.forEach(holding => {
      if (!assetTypeSummary[holding.assetType]) {
        assetTypeSummary[holding.assetType] = {
          count: 0,
          investment: 0,
          marketValue: 0,
          pnl: 0
        };
      }
      assetTypeSummary[holding.assetType].count++;
      assetTypeSummary[holding.assetType].investment += holding.investedValue;
      assetTypeSummary[holding.assetType].marketValue += holding.marketValue;
      assetTypeSummary[holding.assetType].pnl += holding.pnl;
    });

    return {
      totalInvestment,
      totalMarketValue,
      totalPnL,
      totalPnLPercent,
      count: unifiedHoldings.length,
      byBroker: brokerSummary,
      byAssetType: assetTypeSummary,
      holdings: unifiedHoldings
    };
  }
}

// Export for global use
window.csvGenerator = new CSVGenerator();
// Excel file processor for Zerodha and Groww
class FileProcessor {
  constructor() {
    this.brokerMappings = {
      groww: {
        // Groww Mutual Funds typical mapping
        'Scheme Name': 'companyName',
        'Security Name': 'companyName',
        'Ticker': 'symbol',
        'Scheme Code': 'symbol',
        'Units': 'quantity',
        'Avg NAV': 'avgPrice',
        'Average NAV': 'avgPrice',
        'Buy Price': 'avgPrice',
        'Current NAV': 'currentPrice',
        'Current Price': 'currentPrice',
        'Investment': 'investedValue',
        'Amount Invested': 'investedValue',
        'Current Value': 'marketValue',
        'Gain/Loss': 'pnl',
        'P&L': 'pnl',
        'Folio': 'folio',
        'Category': 'mfCategory',
        'Sub-Category': 'mfCategory',
        'AMC': 'amc',
        'Purchase Date': 'purchaseDate',
        'First Purchase Date': 'purchaseDate',
        'XIRR': 'xirr'
      },
      zerodha: {
        // Zerodha Holdings typical mapping
        'Symbol': 'symbol',
        'ISIN': 'isin',
        'Qty.': 'quantity',
        'Quantity': 'quantity',
        'Avg. Price': 'avgPrice',
        'Avg. cost': 'avgPrice',
        'LTP': 'currentPrice',
        'Last Traded Price': 'currentPrice',
        'Current value': 'marketValue',
        'Current Value': 'marketValue',
        'P&L': 'pnl',
        'P/L': 'pnl',
        'Exchange': 'exchange',
        'Sector': 'sector',
        'Product': 'assetType',
        'Trade Date': 'purchaseDate',
        'Purchase Date': 'purchaseDate'
      }
    };
  }

  // Process Excel file
  async processFile(file) {
    try {
      const arrayBuffer = await this.readFileAsArrayBuffer(file);
      const workbook = XLSX.read(arrayBuffer, { type: 'array' });
      
      console.log(`📄 Processing ${file.name}, sheets: ${workbook.SheetNames.join(', ')}`);
      
      // Get appropriate worksheet based on broker type
      const preliminaryBroker = this.detectBrokerFromFilename(file.name);
      let worksheet;
      let sheetName;
      
      if (preliminaryBroker === 'zerodha') {
        // For Zerodha, look for "Combined" sheet first, then use first sheet
        const combinedSheet = workbook.SheetNames.find(name => 
          name.toLowerCase().includes('combined') || 
          name.toLowerCase().includes('holdings')
        );
        sheetName = combinedSheet || workbook.SheetNames[0];
        console.log(`🏦 Zerodha file: Using sheet "${sheetName}"`);
      } else {
        // For Groww, use the first sheet (should be the only one)
        sheetName = workbook.SheetNames[0];
        console.log(`🌱 Groww file: Using sheet "${sheetName}"`);
      }
      
      worksheet = workbook.Sheets[sheetName];
      if (!worksheet) {
        throw new Error(`Sheet "${sheetName}" not found in file`);
      }
      
      // Convert to JSON
      const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      
      if (rawData.length < 2) {
        throw new Error('File must have at least header and one data row');
      }

      // Filter out empty rows
      const filteredData = rawData.filter(row => 
        row && row.length > 0 && row.some(cell => cell !== null && cell !== undefined && cell !== '')
      );
      
      if (filteredData.length < 2) {
        throw new Error('No valid data rows found after filtering empty rows');
      }

      console.log(`📊 Found ${filteredData.length - 1} data rows (after filtering empty rows)`);
      console.log(`🔍 Debug - First 3 data rows:`, filteredData.slice(0, 3));
      console.log(`🔍 Debug - Headers:`, filteredData[0]);
      
      // Final broker detection using headers
      const broker = this.detectBroker(file.name, filteredData[0]);
      console.log(`🔍 Debug - Detected broker: ${broker}`);
      
      // Process data
      const result = this.parseData(filteredData, broker);
      console.log(`🔍 Debug - Parse result: ${result.holdings.length} holdings, ${result.errors.length} errors`);
      console.log(`🔍 Debug - First 2 holdings:`, result.holdings.slice(0, 2));
      
      return {
        success: true,
        broker,
        fileName: file.name,
        sheetName,
        rawData: filteredData,
        headers: filteredData[0],
        parsedCount: result.holdings.length,
        holdings: result.holdings,
        errors: result.errors,
        warnings: result.warnings
      };
      
    } catch (error) {
      console.error(`❌ Error processing ${file.name}:`, error);
      return {
        success: false,
        error: error.message,
        fileName: file.name
      };
    }
  }

  // Read file as array buffer
  readFileAsArrayBuffer(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = e => resolve(e.target.result);
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsArrayBuffer(file);
    });
  }

  // Detect broker from filename only (preliminary)
  detectBrokerFromFilename(filename) {
    const name = filename.toLowerCase();
    
    if (name.includes('groww') || name.includes('mutual_funds')) {
      return 'groww';
    }
    if (name.includes('zerodha') || name.includes('holdings')) {
      return 'zerodha';
    }
    
    // Default to zerodha
    return 'zerodha';
  }

  // Detect broker from filename and headers (final)
  detectBroker(filename, headers) {
    const name = filename.toLowerCase();
    const headerStr = (headers || []).join(' ').toLowerCase();
    
    console.log(`🔍 Detecting broker for ${filename}`);
    console.log(`📋 Headers: ${headerStr}`);
    
    // Strong indicators for Groww
    if (name.includes('groww') || name.includes('mutual_funds') || 
        headerStr.includes('scheme name') || headerStr.includes('amc') || 
        headerStr.includes('folio') || headerStr.includes('nav')) {
      console.log(`✅ Detected: Groww (mutual funds)`);
      return 'groww';
    }
    
    // Strong indicators for Zerodha
    if (name.includes('zerodha') || name.includes('holdings') || 
        headerStr.includes('symbol') || headerStr.includes('isin') || 
        headerStr.includes('ltp') || headerStr.includes('exchange')) {
      console.log(`✅ Detected: Zerodha (equity holdings)`);
      return 'zerodha';
    }
    
    // Fallback based on filename
    const detected = this.detectBrokerFromFilename(filename);
    console.log(`⚠️ Using filename fallback: ${detected}`);
    return detected;
  }

  // Parse raw data to normalized holdings
  parseData(rawData, broker) {
    const [headers, ...rows] = rawData;
    const mappings = this.brokerMappings[broker] || {};
    const holdings = [];
    const errors = [];
    const warnings = [];

    console.log(`🔍 Debug - parseData called with broker: ${broker}, rows: ${rows.length}`);
    console.log(`🔍 Debug - Available mappings:`, Object.keys(mappings));

    // Create column mapping
    const columnMap = {};
    headers.forEach((header, index) => {
      const canonical = mappings[header] || null;
      if (canonical) {
        columnMap[index] = canonical;
      }
    });
    
    console.log(`🔍 Debug - Created column map:`, columnMap);

    // Process each row
    rows.forEach((row, rowIndex) => {
      try {
        const holding = this.parseRow(row, columnMap, broker);
        if (holding) {
          holdings.push(holding);
        }
      } catch (error) {
        errors.push(`Row ${rowIndex + 2}: ${error.message}`);
      }
    });

    // Validation
    if (holdings.length === 0) {
      errors.push('No valid holdings found. Please check column mappings.');
    }

    return { holdings, errors, warnings };
  }

  // Parse individual row
  parseRow(row, columnMap, broker) {
    const holding = { broker };

    // Map columns
    Object.entries(columnMap).forEach(([colIndex, field]) => {
      const value = row[colIndex];
      if (value !== undefined && value !== null && value !== '') {
        holding[field] = value;
      }
    });

    // Validation - require basic fields
    if (broker === 'groww') {
      if (!holding.companyName) throw new Error('Missing company name');
    } else {
      if (!holding.symbol) throw new Error('Missing symbol');
    }

    if (!holding.quantity) throw new Error('Missing quantity');

    // Clean and convert numeric fields
    this.cleanNumericFields(holding);

    // Set defaults
    holding.assetType = holding.assetType || (broker === 'groww' ? 'MutualFund' : 'Equity');
    holding.symbol = holding.symbol || holding.companyName;
    holding.companyName = holding.companyName || holding.symbol;

    // Calculate derived fields
    this.calculateDerivedFields(holding);

    return holding;
  }

  // Clean numeric fields
  cleanNumericFields(holding) {
    const numericFields = ['quantity', 'avgPrice', 'currentPrice', 'marketValue', 'investedValue', 'pnl'];
    
    numericFields.forEach(field => {
      if (holding[field] !== undefined) {
        let value = holding[field];
        
        // Handle string values
        if (typeof value === 'string') {
          // Remove currency symbols and commas
          value = value.replace(/[₹,$]/g, '').replace(/,/g, '');
          // Handle parentheses for negative values
          if (value.includes('(') && value.includes(')')) {
            value = '-' + value.replace(/[()]/g, '');
          }
        }
        
        const parsed = parseFloat(value);
        holding[field] = isNaN(parsed) ? 0 : parsed;
      }
    });
  }

  // Calculate derived fields
  calculateDerivedFields(holding) {
    const { quantity, avgPrice, currentPrice, marketValue, investedValue } = holding;

    // Calculate missing values
    if (!investedValue && quantity && avgPrice) {
      holding.investedValue = quantity * avgPrice;
    }
    
    if (!marketValue && quantity && currentPrice) {
      holding.marketValue = quantity * currentPrice;
    }
    
    if (!holding.pnl && marketValue && investedValue) {
      holding.pnl = marketValue - investedValue;
    }
    
    if (holding.investedValue && holding.investedValue > 0) {
      holding.pnlPercent = (holding.pnl / holding.investedValue) * 100;
    } else {
      holding.pnlPercent = 0;
    }
  }

  // Get sample mapping for broker
  getSampleMapping(broker) {
    return this.brokerMappings[broker] || {};
  }
}

// Export for global use
window.fileProcessor = new FileProcessor();
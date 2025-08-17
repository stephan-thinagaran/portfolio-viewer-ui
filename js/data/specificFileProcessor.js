// Specific Excel file processors for actual sample files
class SpecificFileProcessor {
  constructor() {
    // Based on actual sample file structures
    this.zerodhaHoldingsMapping = {
      // Will be filled after examining holdings-XKC597.xlsx
    };
    
    this.growwMutualFundsMapping = {
      // Will be filled after examining Mutual_Funds_5688950315_17-08-2025_17-08-2025.xlsx
    };
  }

  async processFile(file, selectedBroker = null) {
    console.log(`📂 Processing file: ${file.name} with broker: ${selectedBroker || 'auto-detect'}`);
    
    try {
      const buffer = await this.readFileBuffer(file);
      const workbook = XLSX.read(buffer, { type: 'array' });
      
      console.log(`📊 Workbook sheets: ${workbook.SheetNames.join(', ')}`);
      
      // Determine broker
      const broker = selectedBroker || this.detectBrokerFromFile(file.name, workbook);
      console.log(`🏢 Using broker: ${broker}`);
      
      // Process based on broker type
      if (broker === 'zerodha') {
        return this.processZerodhaFile(file, workbook, selectedBroker);
      } else if (broker === 'groww') {
        return this.processGrowwFile(file, workbook, selectedBroker);
      } else {
        throw new Error(`Unknown broker: ${broker}`);
      }
      
    } catch (error) {
      console.error(`❌ Error processing ${file.name}:`, error);
      return {
        success: false,
        fileName: file.name,
        error: error.message
      };
    }
  }

  async readFileBuffer(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(new Uint8Array(e.target.result));
      reader.onerror = (e) => reject(e);
      reader.readAsArrayBuffer(file);
    });
  }

  detectBrokerFromFile(filename, workbook) {
    const name = filename.toLowerCase();
    
    // Check filename patterns
    if (name.includes('holdings') && name.includes('xkc')) {
      return 'zerodha';
    }
    if (name.includes('mutual_funds') || name.includes('groww')) {
      return 'groww';
    }
    
    // Check sheet names
    const sheetNames = workbook.SheetNames.join(' ').toLowerCase();
    if (sheetNames.includes('holdings') || sheetNames.includes('equity')) {
      return 'zerodha';
    }
    if (sheetNames.includes('mutual') || sheetNames.includes('funds')) {
      return 'groww';
    }
    
    // Default
    return 'zerodha';
  }

  processZerodhaFile(file, workbook, selectedBroker = 'zerodha') {
    console.log(`🔹 Processing Zerodha file: ${file.name} with broker: ${selectedBroker}`);
    
    // Look specifically for "Combined" sheet first, then fallback to other patterns
    let sheetName = null;
    
    // Priority 1: Look for "Combined" sheet (as shown in your screenshot)
    const combinedSheet = workbook.SheetNames.find(name => 
      name.toLowerCase() === 'combined'
    );
    
    if (combinedSheet) {
      sheetName = combinedSheet;
      console.log(`✅ Found target "Combined" sheet`);
    } else {
      // Fallback to other holdings-related sheets
      const fallbackSheet = workbook.SheetNames.find(name => 
        name.toLowerCase().includes('holdings') ||
        name.toLowerCase().includes('equity') ||
        name.toLowerCase().includes('portfolio')
      );
      
      if (fallbackSheet) {
        sheetName = fallbackSheet;
        console.log(`⚠️ Using fallback sheet: ${sheetName} (Combined sheet not found)`);
      } else {
        sheetName = workbook.SheetNames[0];
        console.log(`⚠️ Using first sheet: ${sheetName} (no holdings sheet found)`);
      }
    }
    
    console.log(`📋 Processing Zerodha sheet: ${sheetName}`);
    const rawData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { header: 1 });
    
    // Filter empty rows but keep the structure for Zerodha's Combined format
    const filteredData = this.filterZerodhaRows(rawData);
    
    if (filteredData.length < 2) {
      throw new Error('No valid data found in Zerodha Combined sheet');
    }
    
    console.log(`📊 Zerodha Combined headers:`, filteredData[0]);
    console.log(`📊 Sample data:`, filteredData[1]);
    
    // Parse Zerodha Combined format
    const holdings = this.parseZerodhaHoldings(filteredData, selectedBroker);
    
    return {
      success: true,
      broker: selectedBroker,
      fileName: file.name,
      sheetName,
      rawData: filteredData,
      headers: filteredData[0],
      parsedCount: holdings.length,
      holdings: holdings,
      errors: [],
      warnings: []
    };
  }

  processGrowwFile(file, workbook, selectedBroker = 'groww') {
    console.log(`🔹 Processing Groww file: ${file.name} with broker: ${selectedBroker}`);
    
    // Use first sheet (typically mutual funds data)
    const sheetName = workbook.SheetNames[0];
    console.log(`📋 Using sheet: ${sheetName}`);
    
    const rawData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { header: 1 });
    
    // Find the table with Scheme Name, AMC, Category columns
    const targetTable = this.findGrowwMutualFundsTable(rawData);
    
    if (!targetTable || targetTable.length < 2) {
      throw new Error('No valid mutual funds table found with Scheme Name, AMC, Category columns');
    }
    
    console.log(`📊 Found Groww mutual funds table with ${targetTable.length - 1} rows`);
    console.log(`📊 Groww headers:`, targetTable[0]);
    console.log(`📊 Sample data:`, targetTable[1]);
    
    // Parse Groww specific format
    const holdings = this.parseGrowwHoldings(targetTable, selectedBroker);
    
    return {
      success: true,
      broker: selectedBroker,
      fileName: file.name,
      sheetName,
      rawData: targetTable,
      headers: targetTable[0],
      parsedCount: holdings.length,
      holdings: holdings,
      errors: [],
      warnings: []
    };
  }

  findGrowwMutualFundsTable(rawData) {
    console.log(`🔍 Looking for Groww Holdings table in ${rawData.length} rows`);
    
    // Look for the "HOLDINGS AS ON" section header first
    let holdingsStartIndex = -1;
    for (let i = 0; i < rawData.length; i++) {
      const row = rawData[i];
      if (!row || row.length === 0) continue;
      
      const firstCell = (row[0] || '').toString().toUpperCase();
      if (firstCell.includes('HOLDINGS AS ON')) {
        console.log(`✅ Found "HOLDINGS AS ON" section at row ${i + 1}`);
        holdingsStartIndex = i;
        break;
      }
    }
    
    if (holdingsStartIndex === -1) {
      console.warn('❌ Could not find "HOLDINGS AS ON" section');
      // Fallback to original method
      return this.findGrowwMutualFundsTableFallback(rawData);
    }
    
    // Find the header row that contains Scheme Name, AMC, Category (after holdings section)
    let headerRowIndex = -1;
    let headerRow = null;
    
    for (let i = holdingsStartIndex + 1; i < rawData.length; i++) {
      const row = rawData[i];
      if (!row || row.length === 0) continue;
      
      // Convert row to lowercase strings for matching
      const rowStr = row.map(cell => (cell || '').toString().toLowerCase());
      
      // Check if this row contains the required columns for Holdings table
      const hasScheme = rowStr.some(cell => cell.includes('scheme') && cell.includes('name'));
      const hasAmc = rowStr.some(cell => cell === 'amc');
      const hasCategory = rowStr.some(cell => cell === 'category');
      const hasUnits = rowStr.some(cell => cell === 'units');
      const hasInvestedValue = rowStr.some(cell => cell.includes('invested') && cell.includes('value'));
      
      if (hasScheme && hasAmc && hasCategory && hasUnits && hasInvestedValue) {
        headerRowIndex = i;
        headerRow = row;
        console.log(`✅ Found Holdings header at row ${i + 1}:`, row);
        break;
      }
    }
    
    if (headerRowIndex === -1) {
      console.warn('❌ Could not find Holdings header row');
      return null;
    }
    
    // Extract data from header row onwards
    const tableData = [];
    tableData.push(headerRow); // Add header
    
    // Add data rows (skip empty rows and summary rows)
    for (let i = headerRowIndex + 1; i < rawData.length; i++) {
      const row = rawData[i];
      if (!row || row.length === 0) continue;
      
      // Skip summary/total rows
      const firstCell = (row[0] || '').toString().toLowerCase();
      if (firstCell.includes('total') || 
          firstCell.includes('summary') || 
          firstCell.includes('grand') ||
          firstCell === '') {
        continue;
      }
      
      // Check if row has actual scheme data (scheme name in first column)
      const schemeName = (row[0] || '').toString().trim();
      if (schemeName && schemeName !== '' && !schemeName.toLowerCase().includes('total')) {
        tableData.push(row);
      }
    }
    
    console.log(`📋 Extracted ${tableData.length - 1} Holdings data rows`);
    return tableData;
  }

  findGrowwMutualFundsTableFallback(rawData) {
    console.log(`🔍 Looking for Groww mutual funds table in ${rawData.length} rows`);
    
    // Find the header row that contains Scheme Name, AMC, Category
    let headerRowIndex = -1;
    let headerRow = null;
    
    for (let i = 0; i < rawData.length; i++) {
      const row = rawData[i];
      if (!row || row.length === 0) continue;
      
      // Convert row to lowercase strings for matching
      const rowStr = row.map(cell => (cell || '').toString().toLowerCase());
      
      // Check if this row contains the required columns
      const hasScheme = rowStr.some(cell => cell.includes('scheme') && cell.includes('name'));
      const hasAmc = rowStr.some(cell => cell.includes('amc'));
      const hasCategory = rowStr.some(cell => cell.includes('category'));
      
      if (hasScheme && hasAmc && hasCategory) {
        headerRowIndex = i;
        headerRow = row;
        console.log(`✅ Found mutual funds header at row ${i + 1}:`, row);
        break;
      }
    }
    
    if (headerRowIndex === -1) {
      console.warn('❌ Could not find header row with Scheme Name, AMC, Category');
      return null;
    }
    
    // Extract data from header row onwards
    const tableData = [];
    tableData.push(headerRow); // Add header
    
    // Add data rows (skip empty rows and summary rows)
    for (let i = headerRowIndex + 1; i < rawData.length; i++) {
      const row = rawData[i];
      if (!row || row.length === 0) continue;
      
      // Skip summary/total rows
      const firstCell = (row[0] || '').toString().toLowerCase();
      if (firstCell.includes('total') || 
          firstCell.includes('summary') || 
          firstCell.includes('grand') ||
          firstCell === '') {
        continue;
      }
      
      // Check if row has actual scheme data
      const hasSchemeData = row.some(cell => 
        cell && cell.toString().trim() !== '' && 
        !cell.toString().toLowerCase().includes('total')
      );
      
      if (hasSchemeData) {
        tableData.push(row);
      }
    }
    
    console.log(`📋 Extracted ${tableData.length - 1} data rows from mutual funds table`);
    return tableData;
  }

  filterZerodhaRows(rawData) {
    console.log(`🔍 Filtering Zerodha Combined sheet data from ${rawData.length} rows`);
    
    // Find the header row that contains Symbol, ISIN, Sector, etc.
    let headerRowIndex = -1;
    let headerRow = null;
    
    for (let i = 0; i < rawData.length; i++) {
      const row = rawData[i];
      if (!row || row.length === 0) continue;
      
      // Convert row to lowercase strings for matching
      const rowStr = row.map(cell => (cell || '').toString().toLowerCase());
      
      // Look for Zerodha Combined sheet headers
      const hasSymbol = rowStr.some(cell => cell === 'symbol');
      const hasISIN = rowStr.some(cell => cell === 'isin');
      const hasInstrumentType = rowStr.some(cell => cell.includes('instrument type'));
      
      if (hasSymbol && hasISIN && hasInstrumentType) {
        headerRowIndex = i;
        headerRow = row;
        console.log(`✅ Found Zerodha Combined header at row ${i + 1}:`, row);
        break;
      }
    }
    
    if (headerRowIndex === -1) {
      console.warn('❌ Could not find Zerodha Combined header row');
      // Fallback to first row as header
      headerRowIndex = 0;
      headerRow = rawData[0];
      console.log(`⚠️ Using first row as header:`, headerRow);
    }
    
    // Extract data from header row onwards
    const filteredData = [];
    filteredData.push(headerRow); // Add header
    
    // Add data rows (skip empty rows and summary rows)
    for (let i = headerRowIndex + 1; i < rawData.length; i++) {
      const row = rawData[i];
      if (!row || row.length === 0) continue;
      
      // Skip rows that don't have a valid symbol (first column)
      const symbol = (row[0] || '').toString().trim();
      if (!symbol || symbol === '' || symbol.toLowerCase().includes('total')) {
        continue;
      }
      
      // Must have some numeric data (quantity, price, etc.)
      const hasNumericData = row.some((cell, idx) => 
        idx > 0 && // Skip symbol column
        !isNaN(parseFloat(cell)) && 
        parseFloat(cell) !== 0
      );
      
      if (hasNumericData) {
        filteredData.push(row);
      }
    }
    
    console.log(`📋 Filtered to ${filteredData.length - 1} valid Zerodha holding rows`);
    return filteredData;
  }

  filterEmptyRows(rawData) {
    return rawData.filter((row, index) => {
      // Keep first row (headers)
      if (index === 0) return true;
      
      // Filter out rows that are clearly not holding data
      if (!row || row.length === 0) return false;
      
      // Skip rows that are summary/header rows
      const firstCell = (row[0] || '').toString().toLowerCase();
      if (firstCell.includes('statement') || 
          firstCell.includes('summary') || 
          firstCell.includes('total') ||
          firstCell.includes('holding summary') ||
          firstCell.includes('current portfolio value') ||
          firstCell === '' || 
          firstCell === null) {
        return false;
      }
      
      // Check if row has some actual data (not all empty/zero)
      const hasData = row.some(cell => 
        cell !== null && 
        cell !== undefined && 
        cell !== '' && 
        cell !== 0 &&
        !isNaN(parseFloat(cell))
      );
      
      return hasData;
    });
  }

  parseZerodhaHoldings(data, selectedBroker = 'zerodha') {
    const [headers, ...rows] = data;
    const holdings = [];
    
    console.log(`🔍 Parsing ${rows.length} Zerodha rows with broker: ${selectedBroker}`);
    
    rows.forEach((row, index) => {
      try {
        // This will be customized based on actual file structure
        const holding = this.createZerodhaHolding(headers, row, index, selectedBroker);
        if (holding) {
          holdings.push(holding);
        }
      } catch (error) {
        console.warn(`⚠️ Error parsing Zerodha row ${index + 2}:`, error.message);
      }
    });
    
    console.log(`✅ Parsed ${holdings.length} Zerodha holdings`);
    return holdings;
  }

  parseGrowwHoldings(data, selectedBroker = 'groww') {
    const [headers, ...rows] = data;
    const holdings = [];
    
    console.log(`🔍 Parsing ${rows.length} Groww rows with broker: ${selectedBroker}`);
    
    rows.forEach((row, index) => {
      try {
        // This will be customized based on actual file structure
        const holding = this.createGrowwHolding(headers, row, index, selectedBroker);
        if (holding) {
          holdings.push(holding);
        }
      } catch (error) {
        console.warn(`⚠️ Error parsing Groww row ${index + 2}:`, error.message);
      }
    });
    
    console.log(`✅ Parsed ${holdings.length} Groww holdings`);
    return holdings;
  }

  createZerodhaHolding(headers, row, index, selectedBroker = 'zerodha') {
    console.log(`🔍 Zerodha Combined row ${index + 2}:`, row.slice(0, 15)); // Log first 15 columns
    console.log(`🔍 Headers:`, headers.slice(0, 15));
    
    // Based on your Excel screenshot, the Combined sheet has these exact columns:
    // A=Symbol, B=ISIN, C=Sector, D=Instrument Type, E=Quantity Available, 
    // F=Quantity Discrepancy, G=Quantity Long Term, H=Quantity Pledged, 
    // I=Quantity Pledged External, J=Average Price, K=Previous Closing Price, 
    // L=Unrealized P&L, M=Unrealized P&L Pct.
    
    // Direct column mapping (0-based index)
    const symbol = (row[0] || '').toString().trim();
    const isin = (row[1] || '').toString().trim();
    const sector = (row[2] || '').toString().trim();
    const instrumentType = (row[3] || '').toString().trim();
    const quantityAvailable = parseFloat(row[4]) || 0;
    const averagePrice = parseFloat(row[9]) || 0; // Column J (0-based index 9)
    const previousClosingPrice = parseFloat(row[10]) || 0; // Column K (0-based index 10)
    const unrealizedPnL = parseFloat(row[11]) || 0; // Column L (0-based index 11)
    const unrealizedPnLPct = parseFloat(row[12]) || 0; // Column M (0-based index 12)
    
    // Use quantity available as the main quantity
    const quantity = quantityAvailable;
    
    // Calculate values
    const investedValue = quantity * averagePrice;
    const currentPrice = previousClosingPrice; // Use previous closing as current price
    const marketValue = quantity * currentPrice;
    const pnl = unrealizedPnL; // Use the calculated unrealized P&L from sheet
    
    // Validate that we have minimum required data
    if (!symbol || symbol === '' || quantity <= 0 || averagePrice <= 0) {
      console.warn(`⚠️ Skipping invalid Zerodha row ${index + 2}: symbol="${symbol}", qty=${quantity}, price=${averagePrice}`);
      return null;
    }
    
    console.log(`✅ Parsed Zerodha holding: ${symbol}, Qty: ${quantity}, Avg: ₹${averagePrice}, Current: ₹${currentPrice}, P&L: ₹${pnl}`);
    
    return {
      broker: selectedBroker, // Use selected broker from user choice
      companyName: symbol,
      symbol: symbol,
      isin: isin,
      sector: sector,
      instrumentType: instrumentType,
      quantity: quantity,
      avgPrice: averagePrice,
      currentPrice: currentPrice,
      investedValue: investedValue,
      marketValue: marketValue,
      pnl: pnl,
      pnlPercent: unrealizedPnLPct,
      assetType: this.mapZerodhaInstrumentType(instrumentType, symbol),
      exchange: this.detectExchange(symbol, isin),
      category: sector // Use sector as category
    };
  }

  createGrowwHolding(headers, row, index, selectedBroker = 'groww') {
    console.log(`🔍 Groww Holdings row ${index + 2}:`, row.slice(0, 12)); // Log first 12 columns
    console.log(`🔍 Headers:`, headers.slice(0, 12));
    
    // Based on your Excel screenshot, the Groww Holdings sheet has these exact columns:
    // A=Scheme Name, B=AMC, C=Category, D=Sub-category, E=Folio No., F=Source, 
    // G=Units, H=Invested Value, I=Current Value, J=Returns, K=XIRR
    
    // Direct column mapping (0-based index)
    const schemeName = (row[0] || '').toString().trim();
    const amc = (row[1] || '').toString().trim();
    const category = (row[2] || '').toString().trim();
    const subCategory = (row[3] || '').toString().trim();
    const folioNo = (row[4] || '').toString().trim();
    const source = (row[5] || '').toString().trim();
    const units = parseFloat(row[6]) || 0; // Column G
    const investedValue = parseFloat(row[7]) || 0; // Column H  
    const currentValue = parseFloat(row[8]) || 0; // Column I
    const returns = parseFloat(row[9]) || 0; // Column J
    const xirr = parseFloat(row[10]) || 0; // Column K
    
    // Calculate derived values
    const avgNav = units > 0 ? investedValue / units : 0;
    const currentNav = units > 0 ? currentValue / units : 0;
    const pnl = returns; // Use the returns column as P&L
    const pnlPercent = investedValue > 0 ? (pnl / investedValue) * 100 : 0;
    
    // Validate that we have minimum required data
    if (!schemeName || schemeName === '' || units <= 0 || investedValue <= 0) {
      console.warn(`⚠️ Skipping invalid Groww row ${index + 2}: scheme="${schemeName}", units=${units}, invested=${investedValue}`);
      return null;
    }
    
    console.log(`✅ Parsed Groww holding: ${schemeName}, Units: ${units}, Invested: ₹${investedValue}, Current: ₹${currentValue}, Returns: ₹${returns}`);
    
    return {
      broker: selectedBroker, // Use selected broker from user choice
      companyName: schemeName,
      schemeName: schemeName,
      symbol: folioNo, // Use folio as symbol since there's no ISIN
      quantity: units,
      avgPrice: avgNav,
      currentPrice: currentNav,
      investedValue: investedValue,
      marketValue: currentValue,
      pnl: pnl,
      pnlPercent: pnlPercent,
      assetType: 'Mutual Fund', // Business Logic: All Groww holdings are mutual funds
      folio: folioNo,
      amc: amc,
      category: category, // Use the category from Groww data
      subCategory: subCategory,
      source: source,
      xirr: xirr
    };
  }

  // Map Zerodha instrument types to our standard asset types
  mapZerodhaInstrumentType(instrumentType, symbol = '') {
    if (!instrumentType) return 'Equity';
    
    const type = instrumentType.toString().toLowerCase();
    const symbolLower = symbol.toString().toLowerCase();
    
    // Business Logic: If symbol contains "direct plan", classify as Mutual Fund
    if (symbolLower.includes('direct plan')) {
      return 'Mutual Fund';
    }
    
    if (type.includes('etf')) return 'ETF';
    if (type.includes('mutual') || type.includes('fund')) return 'Mutual Fund';
    if (type.includes('bond') || type.includes('debt')) return 'Bond';
    
    // Default: treat as stocks/equity
    return 'Equity';
  }

  // Detect exchange from symbol or ISIN
  detectExchange(symbol, isin) {
    if (!symbol) return 'NSE';
    
    const sym = symbol.toString().toUpperCase();
    
    // BSE specific patterns
    if (sym.includes('BSE') || (isin && isin.startsWith('INE'))) {
      return 'BSE';
    }
    
    // ETF patterns
    if (sym.includes('ETF') || sym.includes('GOLD') || sym.includes('NIFTY')) {
      return 'NSE';
    }
    
    // Default to NSE
    return 'NSE';
  }
}

// Replace the global fileProcessor
window.specificFileProcessor = new SpecificFileProcessor();
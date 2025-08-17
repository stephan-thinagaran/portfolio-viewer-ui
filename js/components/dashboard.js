// Dashboard component for portfolio overview
class DashboardComponent {
  constructor() {
    this.charts = {};
    this.unsubscribe = null;
    this.colorPalette = [
      '#22c55e', '#38bdf8', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4',
      '#84cc16', '#f97316', '#ec4899', '#14b8a6', '#6366f1', '#f43f5e',
      '#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4',
      '#84cc16', '#f97316', '#ec4899', '#14b8a6', '#6366f1', '#f43f5e'
    ];
  }

  // Generate colors for chart data
  getChartColors(count) {
    const colors = [];
    for (let i = 0; i < count; i++) {
      colors.push(this.colorPalette[i % this.colorPalette.length]);
    }
    return colors;
  }

  render() {
    const summary = portfolioStore.getSummary();
    
    if (summary.count === 0) {
      return `
        <div class="card">
          <h2>🏠 Portfolio Dashboard</h2>
          <div style="text-align: center; padding: 40px;">
            <p>📝 No portfolio data found</p>
            <p>Upload your Zerodha and Groww Excel files to get started.</p>
            <br>
            <button onclick="router.navigate('/upload')" class="btn">Upload Files</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="grid">
        <div class="card">
          <h2>🏠 Portfolio Overview</h2>
          <div class="kpi-grid">
            <div class="kpi">
              <div class="label">Total Value</div>
              <div class="value">₹${this.formatNumber(summary.totalMarketValue, 0)}</div>
            </div>
            <div class="kpi">
              <div class="label">Total Investment</div>
              <div class="value">₹${this.formatNumber(summary.totalInvestment, 0)}</div>
            </div>
            <div class="kpi">
              <div class="label">Total P&L</div>
              <div class="value">₹${this.formatNumber(summary.totalPnL, 0)}</div>
              <div class="delta ${summary.totalPnL >= 0 ? 'pos' : 'neg'}">
                ${summary.totalPnLPercent >= 0 ? '+' : ''}${this.formatNumber(summary.totalPnLPercent)}%
              </div>
            </div>
          </div>
          <div style="margin-top: 20px; text-align: center;">
            <button onclick="portfolioStore.downloadCSV()" class="btn" style="background: var(--accent); color: white;">
              📥 Download CSV
            </button>
          </div>
        </div>

        <div class="grid cols-3">
          <div class="card">
            <h3>📊 Portfolio Distribution</h3>
            <div class="chart-container" style="position: relative; height: 250px; width: 100%;">
              <canvas id="allocation-chart"></canvas>
            </div>
          </div>
          
          <div class="card">
            <h3>📈 Stock Distribution</h3>
            <div class="chart-container" style="position: relative; height: 250px; width: 100%;">
              <canvas id="stock-chart"></canvas>
            </div>
          </div>
          
          <div class="card">
            <h3>🏦 Mutual Fund Distribution</h3>
            <div class="chart-container" style="position: relative; height: 250px; width: 100%;">
              <canvas id="mutual-fund-chart"></canvas>
            </div>
          </div>
        </div>

        <div class="grid cols-2">
          <div class="card">
            <h3>📈 Stocks Holdings</h3>
            <div id="stocks-holdings"></div>
          </div>
          
          <div class="card">
            <h3>🏦 Mutual Funds Holdings</h3>
            <div id="mutual-funds-holdings"></div>
          </div>
        </div>

        <div class="card">
          <h3>📈 Performance Summary</h3>
          <div id="performance-summary"></div>
        </div>
      </div>
    `;
  }

  mount() {
    const appElement = document.getElementById('app');
    
    // Show loading state initially
    appElement.innerHTML = this.renderLoadingState();
    
    // Simulate loading for better UX
    setTimeout(() => {
      appElement.innerHTML = this.render();
      
      if (portfolioStore.getSummary().count > 0) {
        this.renderCharts();
        this.renderStockHoldings();
        this.renderMutualFundHoldings();
        this.renderPerformanceSummary();
      }

      this.updateStatus();
      
      // Subscribe to store changes (only if not already subscribed)
      if (!this.unsubscribe) {
        console.log('🔄 Dashboard subscribing to portfolio store...');
        this.unsubscribe = portfolioStore.subscribe(() => {
          console.log('🔄 Dashboard received store update, re-rendering...');
          // Prevent infinite subscription loop - re-render without re-subscribing
          const appElement = document.getElementById('app');
          appElement.innerHTML = this.render();
          
          if (portfolioStore.getSummary().count > 0) {
            this.renderCharts();
            this.renderStockHoldings();
            this.renderMutualFundHoldings();
            this.renderPerformanceSummary();
          }
          this.updateStatus();
        });
      } else {
        console.log('🔄 Dashboard already subscribed to portfolio store');
      }
    }, 500);
  }

  renderLoadingState() {
    return `
      <div class="card" style="text-align: center; padding: 60px;">
        <h2>🏠 Loading Portfolio Dashboard...</h2>
        <div class="progress-container show">
          <div class="progress-text">Loading your portfolio data...</div>
          <div class="progress-bar-wrapper">
            <div class="progress-bar" style="width: 100%; animation: pulse 1.5s ease-in-out infinite;"></div>
          </div>
          <div class="progress-details">Please wait while we prepare your analytics</div>
        </div>
      </div>
      <style>
        @keyframes pulse {
          0% { opacity: 0.6; }
          50% { opacity: 1; }
          100% { opacity: 0.6; }
        }
      </style>
    `;
  }

  unmount() {
    console.log('🔄 Dashboard unmounting...');
    
    // Clean up charts
    Object.values(this.charts).forEach(chart => {
      if (chart && typeof chart.destroy === 'function') {
        chart.destroy();
      }
    });
    this.charts = {};
    
    // Unsubscribe from store
    if (this.unsubscribe) {
      console.log('🔄 Dashboard unsubscribing from portfolio store...');
      this.unsubscribe();
      this.unsubscribe = null;
    }
  }

  renderCharts() {
    console.log('📊 Rendering charts...');
    
    // Wait for Chart.js to be available
    if (typeof Chart === 'undefined') {
      console.warn('⚠️ Chart.js not loaded yet, retrying...');
      setTimeout(() => this.renderCharts(), 500);
      return;
    }
    
    const summary = portfolioStore.getSummary();
    console.log('📊 Chart data summary:', summary);
    
    if (!summary || summary.count === 0) {
      console.warn('⚠️ No data available for charts');
      return;
    }

    // Render charts with error handling
    try {
      this.renderAllocationChart();
      this.renderStockChart();
      this.renderMutualFundChart();
      console.log('✅ Charts rendered successfully');
    } catch (error) {
      console.error('❌ Error rendering charts:', error);
      
      // Show error state
      const allocationContainer = document.getElementById('allocation-chart')?.parentElement;
      const stockContainer = document.getElementById('stock-chart')?.parentElement;
      const mutualFundContainer = document.getElementById('mutual-fund-chart')?.parentElement;
      
      if (allocationContainer) {
        allocationContainer.innerHTML = `
          <h3>📊 Portfolio Distribution</h3>
          <div style="display: flex; align-items: center; justify-content: center; height: 200px; color: var(--muted);">
            <div>⚠️ Error loading chart</div>
          </div>
        `;
      }
      
      if (stockContainer) {
        stockContainer.innerHTML = `
          <h3>📈 Stock Distribution</h3>
          <div style="display: flex; align-items: center; justify-content: center; height: 200px; color: var(--muted);">
            <div>⚠️ Error loading chart</div>
          </div>
        `;
      }
      
      if (mutualFundContainer) {
        mutualFundContainer.innerHTML = `
          <h3>� Mutual Fund Distribution</h3>
          <div style="display: flex; align-items: center; justify-content: center; height: 200px; color: var(--muted);">
            <div>⚠️ Error loading chart</div>
          </div>
        `;
      }
    }
  }

  renderAllocationChart() {
    const canvas = document.getElementById('allocation-chart');
    if (!canvas) {
      console.warn('❌ Allocation chart canvas not found');
      return;
    }

    try {
      const summary = portfolioStore.getSummary();
      
      // Calculate stocks vs mutual funds percentage
      const stocksValue = (summary.byAssetType['Equity']?.marketValue || 0);
      const etfValue = (summary.byAssetType['ETF']?.marketValue || 0);
      const mutualFundsValue = (summary.byAssetType['Mutual Fund']?.marketValue || 0);
      
      const totalStocksValue = stocksValue + etfValue;
      const totalValue = totalStocksValue + mutualFundsValue;
      
      if (totalValue === 0) {
        console.warn('⚠️ No market value data for allocation chart');
        return;
      }

      const stocksPercent = ((totalStocksValue / totalValue) * 100).toFixed(1);
      const mutualFundsPercent = ((mutualFundsValue / totalValue) * 100).toFixed(1);
      
      const allocationData = [];
      if (totalStocksValue > 0) {
        allocationData.push({
          label: 'Stocks & ETFs',
          value: totalStocksValue,
          percent: stocksPercent
        });
      }
      if (mutualFundsValue > 0) {
        allocationData.push({
          label: 'Mutual Funds',
          value: mutualFundsValue,
          percent: mutualFundsPercent
        });
      }

      if (allocationData.length === 0) {
        console.warn('⚠️ No allocation data for chart');
        return;
      }

      // Destroy existing chart
      if (this.charts.allocation) {
        this.charts.allocation.destroy();
      }

      console.log('📊 Creating allocation chart with data:', allocationData);

      this.charts.allocation = new Chart(canvas.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: allocationData.map(d => `${d.label} (${d.percent}%)`),
          datasets: [{
            data: allocationData.map(d => d.value),
            backgroundColor: ['#22c55e', '#38bdf8'],
            borderWidth: 2,
            borderColor: '#0f172a'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: { 
                color: '#e5e7eb', 
                padding: 8,
                usePointStyle: true,
                pointStyle: 'circle'
              }
            }
          },
          layout: {
            padding: 10
          }
        }
      });
      
      console.log('✅ Allocation chart created successfully');
    } catch (error) {
      console.error('❌ Error creating allocation chart:', error);
    }
  }

  renderStockChart() {
    const canvas = document.getElementById('stock-chart');
    if (!canvas) {
      console.warn('❌ Stock chart canvas not found');
      return;
    }

    try {
      const allHoldings = portfolioStore.getHoldings();
      const stockHoldings = allHoldings.filter(holding => {
        const assetType = holding.assetType || '';
        return assetType.toLowerCase().includes('equity') || assetType.toLowerCase().includes('etf');
      });

      if (stockHoldings.length === 0) {
        console.warn('⚠️ No stock data for stock chart');
        return;
      }

      // Show all stocks (no grouping)
      const sortedStocks = stockHoldings
        .sort((a, b) => (b.marketValue || 0) - (a.marketValue || 0));

      const stockData = sortedStocks.map(holding => ({
        label: holding.symbol || holding.companyName,
        value: holding.marketValue || 0
      }));

      // Destroy existing chart
      if (this.charts.stock) {
        this.charts.stock.destroy();
      }

      console.log('📊 Creating stock chart with data:', stockData);

      this.charts.stock = new Chart(canvas.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: stockData.map(d => d.label),
          datasets: [{
            data: stockData.map(d => d.value),
            backgroundColor: this.getChartColors(stockData.length),
            borderWidth: 2,
            borderColor: '#0f172a'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: { 
                color: '#e5e7eb', 
                padding: 8,
                usePointStyle: true,
                pointStyle: 'circle'
              }
            }
          },
          layout: {
            padding: 10
          }
        }
      });
      
      console.log('✅ Stock chart created successfully');
    } catch (error) {
      console.error('❌ Error creating stock chart:', error);
    }
  }

  renderMutualFundChart() {
    const canvas = document.getElementById('mutual-fund-chart');
    if (!canvas) {
      console.warn('❌ Mutual fund chart canvas not found');
      return;
    }

    try {
      const allHoldings = portfolioStore.getHoldings();
      const mutualFundHoldings = allHoldings.filter(holding => {
        const assetType = holding.assetType || '';
        return assetType.toLowerCase().includes('mutual') || assetType.toLowerCase().includes('fund');
      });

      if (mutualFundHoldings.length === 0) {
        console.warn('⚠️ No mutual fund data for mutual fund chart');
        return;
      }

      // Group funds by common keywords and show all groups
      const fundGroups = {};

      mutualFundHoldings.forEach(holding => {
        const schemeName = (holding.companyName || '').toUpperCase();
        const marketValue = holding.marketValue || 0;
        let groupKey = '';
        
        if (schemeName.includes('NIFTY 50') && schemeName.includes('INDEX')) {
          groupKey = 'Nifty 50 Index Funds';
        } else if (schemeName.includes('LARGEMIDCAP 250') || (schemeName.includes('LARGE') && schemeName.includes('MID') && schemeName.includes('CAP'))) {
          groupKey = 'LargeMidCap 250 Index Funds';
        } else if (schemeName.includes('PARAG PARIKH FLEXI CAP')) {
          groupKey = 'Parag Parikh Flexi Cap Funds';
        } else {
          // Use actual fund name for non-grouped funds
          groupKey = holding.companyName || 'Unknown Fund';
        }

        if (!fundGroups[groupKey]) {
          fundGroups[groupKey] = 0;
        }
        fundGroups[groupKey] += marketValue;
      });

      // Create chart data for all groups with values > 0, sorted by value
      const fundData = Object.entries(fundGroups)
        .filter(([label, value]) => value > 0)
        .sort(([, a], [, b]) => b - a)
        .map(([label, value]) => ({
          label: label,
          value: value
        }));

      if (fundData.length === 0) {
        console.warn('⚠️ No grouped mutual fund data for chart');
        return;
      }

      // Destroy existing chart
      if (this.charts.mutualFund) {
        this.charts.mutualFund.destroy();
      }

      console.log('📊 Creating grouped mutual fund chart with data:', fundData);

      this.charts.mutualFund = new Chart(canvas.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: fundData.map(d => d.label),
          datasets: [{
            data: fundData.map(d => d.value),
            backgroundColor: this.getChartColors(fundData.length),
            borderWidth: 2,
            borderColor: '#0f172a'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: { 
                color: '#e5e7eb', 
                padding: 8,
                usePointStyle: true,
                pointStyle: 'circle'
              }
            }
          },
          layout: {
            padding: 10
          }
        }
      });
      
      console.log('✅ Mutual fund chart created successfully');
    } catch (error) {
      console.error('❌ Error creating mutual fund chart:', error);
    }
  }

  renderStockHoldings() {
    const allHoldings = portfolioStore.getHoldings();
    const stockHoldings = allHoldings
      .filter(holding => {
        const assetType = holding.assetType || '';
        return assetType.toLowerCase().includes('equity') || assetType.toLowerCase().includes('etf');
      })
      .sort((a, b) => (b.marketValue || 0) - (a.marketValue || 0))
      .slice(0, 10);

    if (stockHoldings.length === 0) {
      document.getElementById('stocks-holdings').innerHTML = `
        <div style="text-align: center; padding: 20px; color: var(--muted);">
          <p>📈 No stock holdings found</p>
        </div>
      `;
      return;
    }

    const html = `
      <div style="max-height: 400px; overflow-y: auto;">
        <table class="table">
          <thead>
            <tr>
              <th>Symbol/Name</th>
              <th>Quantity</th>
              <th>Invested Amount</th>
              <th>Current Amount</th>
              <th>Profit</th>
              <th>Profit %</th>
            </tr>
          </thead>
          <tbody>
            ${stockHoldings.map(holding => `
              <tr>
                <td>
                  <strong>${holding.symbol || holding.companyName || 'N/A'}</strong>
                  ${holding.symbol && holding.companyName && holding.symbol !== holding.companyName ? 
                    `<br><small style="color: var(--muted);">${holding.companyName}</small>` : ''}
                  <br><small class="badge">${holding.broker}</small>
                </td>
                <td>${this.formatNumber(holding.quantity)}</td>
                <td>₹${this.formatNumber(holding.investedValue || 0, 0)}</td>
                <td>₹${this.formatNumber(holding.marketValue || 0, 0)}</td>
                <td class="${(holding.pnl || 0) >= 0 ? 'pos' : 'neg'}">
                  ₹${this.formatNumber(holding.pnl || 0, 0)}
                </td>
                <td class="${(holding.pnlPercent || 0) >= 0 ? 'pos' : 'neg'}">
                  ${(holding.pnlPercent || 0) >= 0 ? '+' : ''}${this.formatNumber(holding.pnlPercent || 0)}%
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    document.getElementById('stocks-holdings').innerHTML = html;
  }

  renderMutualFundHoldings() {
    const allHoldings = portfolioStore.getHoldings();
    const mutualFundHoldings = allHoldings
      .filter(holding => {
        const assetType = holding.assetType || '';
        return assetType.toLowerCase().includes('mutual') || assetType.toLowerCase().includes('fund');
      });

    if (mutualFundHoldings.length === 0) {
      document.getElementById('mutual-funds-holdings').innerHTML = `
        <div style="text-align: center; padding: 20px; color: var(--muted);">
          <p>🏦 No mutual fund holdings found</p>
        </div>
      `;
      return;
    }

    // Group funds by common keywords and aggregate values
    const fundGroups = {};

    mutualFundHoldings.forEach(holding => {
      const schemeName = (holding.companyName || '').toUpperCase();
      let groupKey = '';
      
      if (schemeName.includes('NIFTY 50') && schemeName.includes('INDEX')) {
        groupKey = 'Nifty 50 Index Funds';
      } else if (schemeName.includes('LARGEMIDCAP 250') || (schemeName.includes('LARGE') && schemeName.includes('MID') && schemeName.includes('CAP'))) {
        groupKey = 'LargeMidCap 250 Index Funds';
      } else if (schemeName.includes('PARAG PARIKH FLEXI CAP')) {
        groupKey = 'Parag Parikh Flexi Cap Funds';
      } else {
        groupKey = holding.companyName || 'Unknown Fund';
      }

      if (!fundGroups[groupKey]) {
        fundGroups[groupKey] = {
          companyName: groupKey,
          quantity: 0,
          investedValue: 0,
          marketValue: 0,
          pnl: 0,
          pnlPercent: 0,
          broker: holding.broker,
          amc: holding.amc || 'Multiple',
          count: 0
        };
      }

      // Aggregate values
      fundGroups[groupKey].quantity += (holding.quantity || 0);
      fundGroups[groupKey].investedValue += (holding.investedValue || 0);
      fundGroups[groupKey].marketValue += (holding.marketValue || 0);
      fundGroups[groupKey].pnl += (holding.pnl || 0);
      fundGroups[groupKey].count += 1;
      
      // If multiple brokers, show as "Multiple"
      if (fundGroups[groupKey].broker !== holding.broker) {
        fundGroups[groupKey].broker = 'Multiple';
      }
      
      // If multiple AMCs, show as "Multiple"
      if (fundGroups[groupKey].amc !== holding.amc && holding.amc) {
        fundGroups[groupKey].amc = 'Multiple';
      }
    });

    // Calculate percentage for each group
    Object.values(fundGroups).forEach(group => {
      if (group.investedValue > 0) {
        group.pnlPercent = (group.pnl / group.investedValue) * 100;
      }
    });

    // Convert to array and sort by market value
    const groupedHoldings = Object.values(fundGroups)
      .sort((a, b) => (b.marketValue || 0) - (a.marketValue || 0));

    const html = `
      <div style="max-height: 400px; overflow-y: auto;">
        <table class="table">
          <thead>
            <tr>
              <th>Scheme Group</th>
              <th>Units</th>
              <th>Invested Amount</th>
              <th>Current Amount</th>
              <th>Profit</th>
              <th>Profit %</th>
            </tr>
          </thead>
          <tbody>
            ${groupedHoldings.map(holding => `
              <tr>
                <td>
                  <strong>${holding.companyName}</strong>
                  ${holding.amc !== 'Multiple' && holding.amc ? `<br><small style="color: var(--muted);">${holding.amc}</small>` : ''}
                  <br><small class="badge">${holding.broker}</small>
                  ${holding.count > 1 ? `<br><small style="color: var(--accent);">${holding.count} schemes</small>` : ''}
                </td>
                <td>${this.formatNumber(holding.quantity, 3)}</td>
                <td>₹${this.formatNumber(holding.investedValue || 0, 0)}</td>
                <td>₹${this.formatNumber(holding.marketValue || 0, 0)}</td>
                <td class="${(holding.pnl || 0) >= 0 ? 'pos' : 'neg'}">
                  ₹${this.formatNumber(holding.pnl || 0, 0)}
                </td>
                <td class="${(holding.pnlPercent || 0) >= 0 ? 'pos' : 'neg'}">
                  ${(holding.pnlPercent || 0) >= 0 ? '+' : ''}${this.formatNumber(holding.pnlPercent || 0)}%
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    document.getElementById('mutual-funds-holdings').innerHTML = html;
  }

  renderTopHoldings() {
    const holdings = portfolioStore.getHoldings()
      .sort((a, b) => (b.marketValue || 0) - (a.marketValue || 0))
      .slice(0, 10);

    if (holdings.length === 0) return;

    const html = `
      <table class="table">
        <thead>
          <tr>
            <th>Symbol/Name</th>
            <th>Broker</th>
            <th>Quantity</th>
            <th>Market Value</th>
            <th>P&L</th>
            <th>P&L %</th>
          </tr>
        </thead>
        <tbody>
          ${holdings.map(holding => `
            <tr>
              <td>
                <strong>${holding.companyName || holding.symbol || 'N/A'}</strong>
                ${holding.symbol && holding.companyName && holding.symbol !== holding.companyName ? 
                  `<br><small style="color: var(--muted);">${holding.symbol}</small>` : ''}
              </td>
              <td>
                <span class="badge">${holding.broker}</span>
              </td>
              <td>${this.formatNumber(holding.quantity)}</td>
              <td>₹${this.formatNumber(holding.marketValue || 0, 0)}</td>
              <td class="${(holding.pnl || 0) >= 0 ? 'pos' : 'neg'}">
                ₹${this.formatNumber(holding.pnl || 0, 0)}
              </td>
              <td class="${(holding.pnlPercent || 0) >= 0 ? 'pos' : 'neg'}">
                ${(holding.pnlPercent || 0) >= 0 ? '+' : ''}${this.formatNumber(holding.pnlPercent || 0)}%
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;

    document.getElementById('top-holdings').innerHTML = html;
  }

  renderPerformanceSummary() {
    const holdings = portfolioStore.getHoldings();
    const winners = holdings.filter(h => (h.pnl || 0) > 0).length;
    const losers = holdings.filter(h => (h.pnl || 0) < 0).length;
    const neutral = holdings.length - winners - losers;

    const summary = portfolioStore.getSummary();
    const avgReturn = holdings.length > 0 ? 
      holdings.reduce((sum, h) => sum + (h.pnlPercent || 0), 0) / holdings.length : 0;

    const html = `
      <div class="grid cols-3">
        <div class="kpi">
          <div class="label">Winners</div>
          <div class="value" style="color: var(--primary);">${winners}</div>
        </div>
        <div class="kpi">
          <div class="label">Losers</div>
          <div class="value" style="color: var(--danger);">${losers}</div>
        </div>
        <div class="kpi">
          <div class="label">Avg Return</div>
          <div class="value ${avgReturn >= 0 ? 'pos' : 'neg'}">
            ${avgReturn >= 0 ? '+' : ''}${this.formatNumber(avgReturn)}%
          </div>
        </div>
      </div>
    `;

    document.getElementById('performance-summary').innerHTML = html;
  }

  updateStatus() {
    const lastUpdated = portfolioStore.getLastUpdated();
    if (lastUpdated) {
      document.getElementById('last-updated').textContent = 
        `Last updated: ${new Date(lastUpdated).toLocaleString()}`;
    }
  }

  formatNumber(value, decimals = 2) {
    if (!value && value !== 0) return '0';
    return parseFloat(value).toLocaleString('en-IN', { 
      minimumFractionDigits: decimals, 
      maximumFractionDigits: decimals 
    });
  }
}

// Export for global use
window.DashboardComponent = DashboardComponent;
// Holdings component for detailed view of all holdings
class HoldingsComponent {
  constructor() {
    this.unsubscribe = null;
  }

  mount() {
    console.log('📊 Holdings: Mounting component');
    
    // Subscribe to portfolio updates
    this.unsubscribe = portfolioStore.subscribe(() => {
      this.render();
    });
    
    this.render();
    return this;
  }

  unmount() {
    console.log('🧹 Holdings: Unmounting component');
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
  }

  render() {
    console.log('🎨 Holdings: Rendering component - UPDATED VERSION');
    console.log('🔍 Holdings: This should show ONLY the table');
    
    const allHoldings = portfolioStore.getHoldings();

    if (!portfolioStore.hasData()) {
      document.getElementById('app').innerHTML = `
        <div style="display: flex; justify-content: center; align-items: center; height: 60vh; flex-direction: column; gap: 20px;">
          <div style="font-size: 48px;">📋</div>
          <h2>No Portfolio Data</h2>
          <p>Upload your portfolio files to view the database table.</p>
          <button onclick="router.navigate('/upload')" class="btn-primary">📤 Upload Portfolio Files</button>
        </div>
      `;
      return;
    }

    // Show the database table
    document.getElementById('app').innerHTML = `
      <div style="padding: 0; margin: 0; overflow: auto; max-height: calc(100vh - 100px);">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px; min-width: 1600px;">
          <thead>
            <tr style="background: var(--bg-soft); position: sticky; top: 0; z-index: 10;">
              <th style="padding: 10px 6px; text-align: left; font-weight: 600; border-bottom: 2px solid var(--border); font-size: 12px; white-space: nowrap;">Company Name</th>
              <th style="padding: 10px 6px; text-align: left; font-weight: 600; border-bottom: 2px solid var(--border); font-size: 12px; white-space: nowrap;">Symbol</th>
              <th style="padding: 10px 6px; text-align: left; font-weight: 600; border-bottom: 2px solid var(--border); font-size: 12px; white-space: nowrap;">Asset Type</th>
              <th style="padding: 10px 6px; text-align: left; font-weight: 600; border-bottom: 2px solid var(--border); font-size: 12px; white-space: nowrap;">Broker</th>
              <th style="padding: 10px 6px; text-align: left; font-weight: 600; border-bottom: 2px solid var(--border); font-size: 12px; white-space: nowrap;">Quantity</th>
              <th style="padding: 10px 6px; text-align: left; font-weight: 600; border-bottom: 2px solid var(--border); font-size: 12px; white-space: nowrap;">Avg Price</th>
              <th style="padding: 10px 6px; text-align: left; font-weight: 600; border-bottom: 2px solid var(--border); font-size: 12px; white-space: nowrap;">Current Price</th>
              <th style="padding: 10px 6px; text-align: left; font-weight: 600; border-bottom: 2px solid var(--border); font-size: 12px; white-space: nowrap;">Invested Value</th>
              <th style="padding: 10px 6px; text-align: left; font-weight: 600; border-bottom: 2px solid var(--border); font-size: 12px; white-space: nowrap;">Market Value</th>
              <th style="padding: 10px 6px; text-align: left; font-weight: 600; border-bottom: 2px solid var(--border); font-size: 12px; white-space: nowrap;">P&L</th>
              <th style="padding: 10px 6px; text-align: left; font-weight: 600; border-bottom: 2px solid var(--border); font-size: 12px; white-space: nowrap;">P&L %</th>
              <th style="padding: 10px 6px; text-align: left; font-weight: 600; border-bottom: 2px solid var(--border); font-size: 12px; white-space: nowrap;">AMC</th>
              <th style="padding: 10px 6px; text-align: left; font-weight: 600; border-bottom: 2px solid var(--border); font-size: 12px; white-space: nowrap;">ISIN</th>
              <th style="padding: 10px 6px; text-align: left; font-weight: 600; border-bottom: 2px solid var(--border); font-size: 12px; white-space: nowrap;">Sector</th>
              <th style="padding: 10px 6px; text-align: left; font-weight: 600; border-bottom: 2px solid var(--border); font-size: 12px; white-space: nowrap;">NAV Date</th>
              <th style="padding: 10px 6px; text-align: left; font-weight: 600; border-bottom: 2px solid var(--border); font-size: 12px; white-space: nowrap;">Last Updated</th>
            </tr>
          </thead>
          <tbody>
            ${allHoldings.map(holding => `
              <tr style="border-bottom: 1px solid var(--border);">
                <td style="padding: 8px 6px; font-size: 12px;"><strong>${holding.companyName || 'N/A'}</strong></td>
                <td style="padding: 8px 6px; font-size: 12px;">${holding.symbol || 'N/A'}</td>
                <td style="padding: 8px 6px; font-size: 12px;">
                  <span style="display: inline-block; padding: 2px 6px; border-radius: 10px; font-size: 10px; font-weight: 500; text-transform: uppercase; white-space: nowrap; ${(holding.assetType || '').toLowerCase().includes('equity') ? 'background: rgba(34, 197, 94, 0.1); color: var(--success); border: 1px solid rgba(34, 197, 94, 0.2);' : 'background: rgba(56, 189, 248, 0.1); color: var(--primary); border: 1px solid rgba(56, 189, 248, 0.2);'}">${holding.assetType || 'N/A'}</span>
                </td>
                <td style="padding: 8px 6px; font-size: 12px;">
                  <span style="display: inline-block; padding: 2px 6px; border-radius: 10px; font-size: 10px; font-weight: 500; background: var(--accent); color: white; white-space: nowrap;">${holding.broker || 'N/A'}</span>
                </td>
                <td style="padding: 8px 6px; font-size: 12px;">${this.formatNumber(holding.quantity || 0, 3)}</td>
                <td style="padding: 8px 6px; font-size: 12px;">₹${this.formatNumber(holding.avgPrice || 0, 2)}</td>
                <td style="padding: 8px 6px; font-size: 12px;">₹${this.formatNumber(holding.currentPrice || 0, 2)}</td>
                <td style="padding: 8px 6px; font-size: 12px;">₹${this.formatNumber(holding.investedValue || 0, 0)}</td>
                <td style="padding: 8px 6px; font-size: 12px;">₹${this.formatNumber(holding.marketValue || 0, 0)}</td>
                <td style="padding: 8px 6px; font-size: 12px; color: ${(holding.pnl || 0) >= 0 ? 'var(--success)' : 'var(--danger)'};">
                  ₹${this.formatNumber(holding.pnl || 0, 0)}
                </td>
                <td style="padding: 8px 6px; font-size: 12px; color: ${(holding.pnlPercent || 0) >= 0 ? 'var(--success)' : 'var(--danger)'};">
                  ${(holding.pnlPercent || 0) >= 0 ? '+' : ''}${this.formatNumber(holding.pnlPercent || 0, 2)}%
                </td>
                <td style="padding: 8px 6px; font-size: 12px;">${holding.amc || 'N/A'}</td>
                <td style="padding: 8px 6px; font-size: 12px;"><small>${holding.isin || 'N/A'}</small></td>
                <td style="padding: 8px 6px; font-size: 12px;">${holding.sector || 'N/A'}</td>
                <td style="padding: 8px 6px; font-size: 12px;"><small>${holding.navDate || 'N/A'}</small></td>
                <td style="padding: 8px 6px; font-size: 12px;"><small>${holding.lastUpdated || 'N/A'}</small></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  formatNumber(num, decimals = 2) {
    if (typeof num !== 'number' || isNaN(num)) {
      return '0';
    }
    
    if (decimals === 0) {
      return Math.round(num).toLocaleString('en-IN');
    }
    
    return num.toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
}

// Export for global use
window.HoldingsComponent = HoldingsComponent;
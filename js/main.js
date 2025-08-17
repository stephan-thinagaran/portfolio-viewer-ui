// Main application entry point
class PortfolioApp {
  constructor() {
    this.currentComponent = null;
    this.init();
  }

  init() {
    // Initialize router with routes
    router.addRoute('/upload', () => this.showUpload());
    router.addRoute('/dashboard', () => this.showDashboard());
    router.addRoute('/holdings', () => this.showHoldings());
    
    // Default route logic
    if (!portfolioStore.hasData() && window.location.hash !== '#/upload') {
      router.navigate('/upload');
    }
    
    // Initialize last updated display
    this.updateLastUpdatedDisplay();
    
    console.log('Portfolio Viewer initialized');
  }

  showUpload() {
    console.log('📁 Showing Upload component');
    this.unmountCurrentComponent();
    this.currentComponent = new UploadComponent();
    this.currentComponent.mount();
    return this.currentComponent; // Return component for router
  }

  showDashboard() {
    console.log('📊 Showing Dashboard component');
    this.unmountCurrentComponent();
    this.currentComponent = new DashboardComponent();
    this.currentComponent.mount();
    return this.currentComponent; // Return component for router
  }

  showHoldings() {
    console.log('📋 Showing Holdings component - UPDATED VERSION');
    console.log('📋 Holdings route called - should show ONLY table');
    this.unmountCurrentComponent();
    this.currentComponent = new HoldingsComponent();
    this.currentComponent.mount();
    return this.currentComponent; // Return component for router
  }

  unmountCurrentComponent() {
    if (this.currentComponent && typeof this.currentComponent.unmount === 'function') {
      this.currentComponent.unmount();
    }
    this.currentComponent = null;
  }

  updateLastUpdatedDisplay() {
    const lastUpdated = portfolioStore.getLastUpdated();
    const element = document.getElementById('last-updated');
    
    if (element && lastUpdated) {
      element.textContent = `Last updated: ${new Date(lastUpdated).toLocaleString()}`;
    }
    
    // Subscribe to store changes to update timestamp
    portfolioStore.subscribe(() => {
      this.updateLastUpdatedDisplay();
    });
  }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.app = new PortfolioApp();
});
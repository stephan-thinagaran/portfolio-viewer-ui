// Simple hash-based SPA router
class Router {
  constructor() {
    this.routes = {};
    this.currentRoute = null;
    this.currentComponent = null;
    this.init();
  }

  init() {
    window.addEventListener('hashchange', () => this.handleRoute());
    window.addEventListener('load', () => this.handleRoute());
  }

  addRoute(path, handler) {
    this.routes[path] = handler;
  }

  handleRoute() {
    const hash = window.location.hash.slice(1) || '/upload';
    const [path] = hash.split('?');
    
    console.log(`🔄 Router: Navigating from ${this.currentRoute} to ${path}`);
    
    // Unmount current component if it exists
    if (this.currentComponent && typeof this.currentComponent.unmount === 'function') {
      console.log(`🧹 Router: Unmounting current component`);
      this.currentComponent.unmount();
      this.currentComponent = null;
    }
    
    // Update nav active state
    document.querySelectorAll('.app-nav a').forEach(link => {
      const href = link.getAttribute('href');
      if (href === `#${path}`) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });

    if (this.routes[path]) {
      this.currentRoute = path;
      console.log(`✅ Router: Route handler found for ${path}`);
      const component = this.routes[path]();
      // Store component reference for later unmounting
      if (component && typeof component.unmount === 'function') {
        this.currentComponent = component;
      }
    } else {
      console.log(`❌ Router: No route handler for ${path}, redirecting to /upload`);
      this.navigate('/upload');
    }
  }

  navigate(path) {
    console.log(`🚀 Router: Navigating to ${path}`);
    window.location.hash = path;
  }

  getCurrentRoute() {
    return this.currentRoute;
  }
}

// Export for global use
window.router = new Router();
// Simple Node.js HTTP server for Portfolio Viewer
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

// Import CSV manager
const ServerCSVManager = require('./server/csvManager');
const csvManager = new ServerCSVManager();

// MIME types for different file extensions
const mimeTypes = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.csv': 'text/csv'
};

const server = http.createServer(async (req, res) => {
  // Parse URL and remove query parameters
  let filePath = req.url.split('?')[0];
  
  // Handle API endpoints
  if (filePath.startsWith('/api/')) {
    await handleAPIRequest(req, res, filePath);
    return;
  }
  
  // Handle root path and hash routes (SPA support)
  if (filePath === '/' || filePath.startsWith('/#/')) {
    filePath = '/index.html';
  }
  
  // Remove leading slash and resolve full path
  const fullPath = path.join(__dirname, filePath.substring(1));
  const ext = path.extname(fullPath).toLowerCase();
  const contentType = mimeTypes[ext] || 'application/octet-stream';

  // Check if file exists
  fs.access(fullPath, fs.constants.F_OK, (err) => {
    if (err) {
      // File not found - serve index.html for SPA routes
      if (req.url.startsWith('/#/')) {
        const indexPath = path.join(__dirname, 'index.html');
        fs.readFile(indexPath, (err, content) => {
          if (err) {
            res.writeHead(500, { 'Content-Type': 'text/plain' });
            res.end('Server Error');
            return;
          }
          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end(content);
        });
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('File Not Found');
      }
      return;
    }

    // Serve the file
    fs.readFile(fullPath, (err, content) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Server Error');
        return;
      }

      // Add CORS headers for development
      res.writeHead(200, {
        'Content-Type': contentType,
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
      });
      res.end(content);
    });
  });
});

// Handle API requests
async function handleAPIRequest(req, res, filePath) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  try {
    if (filePath === '/api/csv/save' && req.method === 'POST') {
      await handleSaveCSV(req, res);
    } else if (filePath === '/api/csv/load' && req.method === 'GET') {
      await handleLoadCSV(req, res);
    } else if (filePath === '/api/csv/info' && req.method === 'GET') {
      await handleCSVInfo(req, res);
    } else if (filePath === '/api/csv/clear' && req.method === 'DELETE') {
      await handleClearCSV(req, res);
    } else {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'API endpoint not found' }));
    }
  } catch (error) {
    console.error('API Error:', error);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Internal server error' }));
  }
}

// Handle CSV save request (overwrite database)
async function handleSaveCSV(req, res) {
  let body = '';
  req.on('data', chunk => {
    body += chunk.toString();
  });
  
  req.on('end', async () => {
    try {
      const { csvContent } = JSON.parse(body);
      const result = await csvManager.saveCSV(csvContent);
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
    } catch (error) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: error.message }));
    }
  });
}

// Handle CSV load request (read database)
async function handleLoadCSV(req, res) {
  const result = await csvManager.loadCSV();
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(result));
}

// Handle CSV info request
async function handleCSVInfo(req, res) {
  const info = await csvManager.getDatabaseInfo();
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(info));
}

// Handle CSV clear request
async function handleClearCSV(req, res) {
  const result = await csvManager.clearDatabase();
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(result));
}

server.listen(PORT, () => {
  console.log(`🚀 Portfolio Viewer server running at:`);
  console.log(`   Local:   http://localhost:${PORT}`);
  console.log(`   Network: http://127.0.0.1:${PORT}`);
  console.log('');
  console.log('📁 Serving files from:', __dirname);
  console.log(`📄 CSV database saved to: ${path.join(__dirname, 'db')}`);
  console.log('🔄 Press Ctrl+C to stop the server');
});

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down server...');
  server.close(() => {
    console.log('✅ Server stopped');
    process.exit(0);
  });
});
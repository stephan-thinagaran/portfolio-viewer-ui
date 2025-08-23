// Simple Node.js HTTP server for Portfolio Viewer with SQLite Database
const http = require('http');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const PORT = 3000;

// Import SQLite manager
const SQLiteManager = require('./server/sqliteManager');
let dbManager;

// Initialize database on startup
async function initializeDatabase() {
  try {
    dbManager = new SQLiteManager();
    await dbManager.init();
    console.log('✅ Database initialized successfully');
  } catch (error) {
    console.error('❌ Failed to initialize database:', error);
    process.exit(1);
  }
}

// Configure multer for file uploads (memory storage)
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  }
});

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
  '.csv': 'text/csv',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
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
    // Upload Management API
    if (filePath === '/api/uploads' && req.method === 'POST') {
      await handleFileUpload(req, res);
    } else if (filePath === '/api/uploads' && req.method === 'GET') {
      await handleGetUploads(req, res);
    } else if (filePath.startsWith('/api/uploads/') && req.method === 'GET') {
      const uploadId = filePath.split('/')[3];
      await handleGetUpload(req, res, uploadId);
    } else if (filePath.startsWith('/api/uploads/') && req.method === 'DELETE') {
      const uploadId = filePath.split('/')[3];
      await handleDeleteUpload(req, res, uploadId);
    }
    
    // Holdings API
    else if (filePath === '/api/holdings' && req.method === 'GET') {
      await handleGetAllHoldings(req, res);
    } else if (filePath.startsWith('/api/holdings/') && req.method === 'GET') {
      const uploadId = filePath.split('/')[3];
      await handleGetHoldingsByUpload(req, res, uploadId);
    }
    
    // Raw Data API
    else if (filePath.startsWith('/api/raw-data/') && req.method === 'GET') {
      const uploadId = filePath.split('/')[3];
      await handleGetRawData(req, res, uploadId);
    }
    
    // Statistics API
    else if (filePath === '/api/stats/summary' && req.method === 'GET') {
      await handleGetSummaryStats(req, res);
    } else if (filePath.startsWith('/api/stats/') && req.method === 'GET') {
      const uploadId = filePath.split('/')[3];
      await handleGetUploadStats(req, res, uploadId);
    }
    
    // Database API
    else if (filePath === '/api/database/info' && req.method === 'GET') {
      await handleDatabaseInfo(req, res);
    }
    
    // Legacy CSV API (for backward compatibility)
    else if (filePath === '/api/csv/save' && req.method === 'POST') {
      await handleLegacySaveCSV(req, res);
    } else if (filePath === '/api/csv/load' && req.method === 'GET') {
      await handleLegacyLoadCSV(req, res);
    } else if (filePath === '/api/csv/info' && req.method === 'GET') {
      await handleDatabaseInfo(req, res);
    } else if (filePath === '/api/csv/clear' && req.method === 'DELETE') {
      await handleClearDatabase(req, res);
    }
    
    else {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'API endpoint not found' }));
    }
  } catch (error) {
    console.error('API Error:', error);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Internal server error', details: error.message }));
  }
}

// === NEW UPLOAD-CENTRIC API HANDLERS ===

// Handle file upload
async function handleFileUpload(req, res) {
  let body = '';
  req.on('data', chunk => {
    body += chunk.toString();
  });
  
  req.on('end', async () => {
    try {
      const { csvContent, broker, filename } = JSON.parse(body);
      
      if (!csvContent || !broker || !filename) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ 
          success: false, 
          error: 'Missing required fields: csvContent, broker, filename' 
        }));
        return;
      }
      
      // Create upload batch
      const createResult = await dbManager.createUploadBatch(
        broker, 
        filename, 
        Buffer.byteLength(csvContent, 'utf8')
      );
      
      if (!createResult.success) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(createResult));
        return;
      }
      
      const uploadId = createResult.uploadId;
      
      // Update status to processing
      await dbManager.updateUploadStatus(uploadId, 'processing');
      
      // Store raw data
      const rawResult = await dbManager.storeRawData(uploadId, csvContent);
      
      if (!rawResult.success) {
        await dbManager.updateUploadStatus(uploadId, 'error', 'Failed to store raw data');
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(rawResult));
        return;
      }
      
      // TODO: Process CSV data into holdings (placeholder for now)
      // This would call a CSV processor to parse and store holdings
      
      // Update status to completed
      await dbManager.updateUploadStatus(uploadId, 'completed');
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        success: true,
        uploadId,
        message: 'File uploaded and stored successfully'
      }));
      
    } catch (error) {
      console.error('Upload error:', error);
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: error.message }));
    }
  });
}

// Get all uploads
async function handleGetUploads(req, res) {
  const result = await dbManager.getAllUploads();
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(result));
}

// Get specific upload
async function handleGetUpload(req, res, uploadId) {
  const result = await dbManager.getUploadBatch(uploadId);
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(result));
}

// Delete upload
async function handleDeleteUpload(req, res, uploadId) {
  const result = await dbManager.deleteUploadBatch(uploadId);
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(result));
}

// Get all holdings
async function handleGetAllHoldings(req, res) {
  const result = await dbManager.getHoldingsWithContext();
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(result));
}

// Get holdings for specific upload
async function handleGetHoldingsByUpload(req, res, uploadId) {
  const result = await dbManager.getProcessedHoldings(uploadId);
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(result));
}

// Get raw data for upload
async function handleGetRawData(req, res, uploadId) {
  const result = await dbManager.getRawData(uploadId);
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(result));
}

// Get summary statistics
async function handleGetSummaryStats(req, res) {
  const uploadsResult = await dbManager.getAllUploads();
  if (!uploadsResult.success) {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(uploadsResult));
    return;
  }
  
  const summary = {
    totalUploads: uploadsResult.uploads.length,
    totalHoldings: uploadsResult.uploads.reduce((sum, u) => sum + (u.total_holdings || 0), 0),
    totalMarketValue: uploadsResult.uploads.reduce((sum, u) => sum + (u.total_market_value || 0), 0),
    uploads: uploadsResult.uploads
  };
  
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ success: true, summary }));
}

// Get upload statistics
async function handleGetUploadStats(req, res, uploadId) {
  const result = await dbManager.calculateSummaryStats(uploadId);
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(result));
}

// Get database info
async function handleDatabaseInfo(req, res) {
  const result = await dbManager.getDatabaseInfo();
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(result));
}

// === LEGACY CSV API HANDLERS (for backward compatibility) ===

// Legacy save CSV (converts to upload format)
async function handleLegacySaveCSV(req, res) {
  let body = '';
  req.on('data', chunk => {
    body += chunk.toString();
  });
  
  req.on('end', async () => {
    try {
      const { csvContent } = JSON.parse(body);
      
      // Create upload batch with legacy format
      const result = await dbManager.createUploadBatch(
        'legacy', 
        'legacy_data.csv', 
        Buffer.byteLength(csvContent, 'utf8')
      );
      
      if (result.success) {
        await dbManager.storeRawData(result.uploadId, csvContent);
        await dbManager.updateUploadStatus(result.uploadId, 'completed');
      }
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
    } catch (error) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: error.message }));
    }
  });
}

// Legacy load CSV (returns most recent upload)
async function handleLegacyLoadCSV(req, res) {
  const uploadsResult = await dbManager.getAllUploads();
  
  if (!uploadsResult.success || uploadsResult.uploads.length === 0) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: false, error: 'No data found' }));
    return;
  }
  
  // Get the most recent upload
  const latestUpload = uploadsResult.uploads[0];
  const rawDataResult = await dbManager.getRawData(latestUpload.upload_id);
  
  if (rawDataResult.success) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      success: true,
      csvContent: rawDataResult.rawData.raw_data_content
    }));
  } else {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(rawDataResult));
  }
}

// Clear database
async function handleClearDatabase(req, res) {
  const uploadsResult = await dbManager.getAllUploads();
  
  if (!uploadsResult.success || uploadsResult.uploads.length === 0) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, message: 'Database already empty' }));
    return;
  }
  
  // Delete all uploads (cascade will handle related data)
  let deletedCount = 0;
  for (const upload of uploadsResult.uploads) {
    const deleteResult = await dbManager.deleteUploadBatch(upload.upload_id);
    if (deleteResult.success) deletedCount++;
  }
  
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ 
    success: true, 
    message: `Deleted ${deletedCount} upload batches` 
  }));
}

// Start server after database initialization
async function startServer() {
  await initializeDatabase();
  
  server.listen(PORT, () => {
    console.log(`🚀 Portfolio Viewer server running at:`);
    console.log(`   Local:   http://localhost:${PORT}`);
    console.log(`   Network: http://127.0.0.1:${PORT}`);
    console.log('');
    console.log('📁 Serving files from:', __dirname);
    console.log(`📄 SQLite database: ${path.join(__dirname, 'data', 'portfolio.db')}`);
    console.log('');
    console.log('🔗 New API Endpoints:');
    console.log('   POST   /api/uploads           - Upload and store CSV/Excel files');
    console.log('   GET    /api/uploads           - List all uploads');
    console.log('   GET    /api/uploads/{id}      - Get specific upload');
    console.log('   DELETE /api/uploads/{id}      - Delete upload');
    console.log('   GET    /api/holdings          - Get all holdings');
    console.log('   GET    /api/holdings/{id}     - Get holdings for upload');
    console.log('   GET    /api/raw-data/{id}     - Get raw data for upload');
    console.log('   GET    /api/stats/summary     - Get summary statistics');
    console.log('   GET    /api/database/info     - Get database info');
    console.log('');
    console.log('🔄 Press Ctrl+C to stop the server');
  });
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n👋 Shutting down server...');
  
  if (dbManager) {
    await dbManager.close();
  }
  
  server.close(() => {
    console.log('✅ Server stopped');
    process.exit(0);
  });
});

// Start the server
startServer().catch(error => {
  console.error('❌ Failed to start server:', error);
  process.exit(1);
});
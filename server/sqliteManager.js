const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

class SQLiteManager {
  constructor() {
    this.db = null;
    this.dbPath = path.join(__dirname, '..', 'data', 'portfolio.db');
  }

  // Initialize database connection and run migrations
  init() {
    return new Promise((resolve, reject) => {
      // Create data directory if it doesn't exist
      const dataDir = path.dirname(this.dbPath);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
        console.log('📁 Created data directory');
      }

      // Connect to database
      this.db = new sqlite3.Database(this.dbPath, (err) => {
        if (err) {
          console.error('❌ Database connection failed:', err.message);
          reject(err);
          return;
        }

        console.log('✅ Connected to SQLite database');
        
        // Run migrations
        this.runMigrations()
          .then(() => {
            console.log('🚀 SQLite Database initialized successfully');
            resolve();
          })
          .catch(reject);
      });
    });
  }

  // Run database migrations
  runMigrations() {
    return new Promise((resolve, reject) => {
      try {
        const migrationsDir = path.join(__dirname, '..', 'db', 'migrations');
        
        if (!fs.existsSync(migrationsDir)) {
          console.log('📝 No migrations directory found, skipping migrations');
          resolve();
          return;
        }

        const migrationFiles = fs.readdirSync(migrationsDir)
          .filter(file => file.endsWith('.sql'))
          .sort();

        if (migrationFiles.length === 0) {
          console.log('📝 No migration files found, skipping migrations');
          resolve();
          return;
        }

        console.log(`🔄 Running ${migrationFiles.length} migrations`);
        
        let migrationIndex = 0;

        const runNextMigration = () => {
          if (migrationIndex >= migrationFiles.length) {
            console.log('✅ All migrations completed');
            resolve();
            return;
          }

          const file = migrationFiles[migrationIndex];
          let sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
          
          console.log(`🔄 Running migration: ${file}`);
          
          // Clean up SQL - remove transaction statements and comments
          sql = sql
            .replace(/BEGIN\s+TRANSACTION;?/gi, '')
            .replace(/COMMIT;?/gi, '')
            .replace(/END;?/gi, '')
            .replace(/--[^\r\n]*/g, '') // Remove line comments
            .replace(/\/\*[\s\S]*?\*\//g, ''); // Remove block comments
          
          // Split SQL into individual statements and execute them
          const statements = sql.split(';')
            .map(stmt => stmt.trim())
            .filter(stmt => stmt.length > 0);
          
          let statementIndex = 0;
          let hasError = false;
          
          const runNextStatement = () => {
            if (statementIndex >= statements.length) {
              if (!hasError) {
                console.log(`✅ Migration completed: ${file}`);
              }
              migrationIndex++;
              runNextMigration();
              return;
            }
            
            const statement = statements[statementIndex];
            if (statement.trim()) {
              this.db.run(statement, (err) => {
                if (err) {
                  console.error(`❌ Migration statement failed in ${file}: ${statement.substring(0, 50)}...`, err.message);
                  hasError = true;
                }
                statementIndex++;
                runNextStatement();
              });
            } else {
              statementIndex++;
              runNextStatement();
            }
          };
          
          runNextStatement();
        };
        
        runNextMigration();
        
      } catch (error) {
        console.error('❌ Migration failed:', error);
        reject(error);
      }
    });
  }

  // Generate unique upload ID: YYYYMMDD_HHMMSS_broker
  generateUploadId(broker) {
    const now = new Date();
    const date = now.toISOString().slice(0, 10).replace(/-/g, '');
    const time = now.toTimeString().slice(0, 8).replace(/:/g, '');
    return `${date}_${time}_${broker}`;
  }

  // 1. UPLOAD BATCH OPERATIONS

  // Create new upload batch
  createUploadBatch(broker, originalFilename, fileSize) {
    return new Promise((resolve, reject) => {
      const uploadId = this.generateUploadId(broker);
      
      const sql = `
        INSERT INTO upload_batches (
          upload_id, broker, original_filename, file_size, processing_status
        ) VALUES (?, ?, ?, ?, 'pending')
      `;

      this.db.run(sql, [uploadId, broker, originalFilename, fileSize], function(err) {
        if (err) {
          console.error('❌ Failed to create upload batch:', err);
          resolve({ success: false, error: err.message });
          return;
        }

        console.log(`✅ Upload batch created: ${uploadId}`);
        resolve({
          success: true,
          uploadId,
          changes: this.changes
        });
      });
    });
  }

  // Update upload batch processing status
  updateUploadStatus(uploadId, status, notes = null) {
    return new Promise((resolve, reject) => {
      const sql = `
        UPDATE upload_batches 
        SET processing_status = ?, 
            processing_notes = ?,
            processing_started_at = CASE WHEN ? = 'processing' THEN CURRENT_TIMESTAMP ELSE processing_started_at END,
            processing_completed_at = CASE WHEN ? IN ('completed', 'error') THEN CURRENT_TIMESTAMP ELSE processing_completed_at END,
            updated_at = CURRENT_TIMESTAMP
        WHERE upload_id = ?
      `;

      this.db.run(sql, [status, notes, status, status, uploadId], function(err) {
        if (err) {
          console.error('❌ Failed to update upload status:', err);
          resolve({ success: false, error: err.message });
          return;
        }

        console.log(`✅ Upload status updated: ${uploadId} -> ${status}`);
        resolve({ success: true, changes: this.changes });
      });
    });
  }

  // Get all upload batches
  getAllUploads() {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT ub.*, uss.total_holdings, uss.total_market_value, uss.total_investment, 
               uss.total_pnl, uss.total_pnl_percent, uss.equity_count, uss.mutual_fund_count
        FROM upload_batches ub
        LEFT JOIN upload_summary_stats uss ON ub.upload_id = uss.upload_id
        ORDER BY ub.upload_timestamp DESC
      `;
      
      this.db.all(sql, [], (err, uploads) => {
        if (err) {
          console.error('❌ Failed to get uploads:', err);
          resolve({ success: false, error: err.message });
          return;
        }

        console.log(`📊 Retrieved ${uploads.length} upload batches`);
        resolve({
          success: true,
          uploads
        });
      });
    });
  }

  // Get specific upload batch
  getUploadBatch(uploadId) {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT ub.*, uss.total_holdings, uss.total_market_value, uss.total_investment, 
               uss.total_pnl, uss.total_pnl_percent, uss.equity_count, uss.mutual_fund_count
        FROM upload_batches ub
        LEFT JOIN upload_summary_stats uss ON ub.upload_id = uss.upload_id
        WHERE ub.upload_id = ?
      `;
      
      this.db.get(sql, [uploadId], (err, upload) => {
        if (err) {
          console.error('❌ Failed to get upload batch:', err);
          resolve({ success: false, error: err.message });
          return;
        }

        if (!upload) {
          resolve({ success: false, error: 'Upload not found' });
          return;
        }

        resolve({
          success: true,
          upload
        });
      });
    });
  }

  // Delete upload batch and all related data
  deleteUploadBatch(uploadId) {
    return new Promise((resolve, reject) => {
      // Delete will cascade to raw_data, processed_holdings, and summary_stats
      const sql = 'DELETE FROM upload_batches WHERE upload_id = ?';
      
      this.db.run(sql, [uploadId], function(err) {
        if (err) {
          console.error('❌ Failed to delete upload batch:', err);
          resolve({ success: false, error: err.message });
          return;
        }

        console.log(`🗑️ Upload batch deleted: ${uploadId}`);
        resolve({
          success: true,
          changes: this.changes
        });
      });
    });
  }

  // 2. RAW DATA OPERATIONS

  // Store raw CSV data
  storeRawData(uploadId, csvData) {
    return new Promise((resolve, reject) => {
      const sql = 'INSERT INTO raw_upload_data (upload_id, raw_data_content) VALUES (?, ?)';
      
      this.db.run(sql, [uploadId, csvData], function(err) {
        if (err) {
          console.error('❌ Failed to store raw data:', err);
          resolve({ success: false, error: err.message });
          return;
        }

        console.log(`💾 Raw data stored for upload: ${uploadId}`);
        resolve({ success: true, changes: this.changes });
      });
    });
  }

  // Get raw data for specific upload
  getRawData(uploadId) {
    return new Promise((resolve, reject) => {
      const sql = 'SELECT * FROM raw_upload_data WHERE upload_id = ?';
      
      this.db.get(sql, [uploadId], (err, data) => {
        if (err) {
          console.error('❌ Failed to get raw data:', err);
          resolve({ success: false, error: err.message });
          return;
        }

        if (!data) {
          resolve({ success: false, error: 'Raw data not found' });
          return;
        }

        resolve({
          success: true,
          rawData: data
        });
      });
    });
  }

  // Delete raw data for upload
  deleteRawData(uploadId) {
    return new Promise((resolve, reject) => {
      const sql = 'DELETE FROM raw_upload_data WHERE upload_id = ?';
      
      this.db.run(sql, [uploadId], function(err) {
        if (err) {
          console.error('❌ Failed to delete raw data:', err);
          resolve({ success: false, error: err.message });
          return;
        }

        console.log(`🗑️ Raw data deleted for upload: ${uploadId}`);
        resolve({ success: true, changes: this.changes });
      });
    });
  }

  // 3. PROCESSED HOLDINGS OPERATIONS

  // Store processed holdings data (single holding)
  addProcessedHolding(uploadId, holdingData) {
    return new Promise((resolve, reject) => {
      const {
        instrument_name, symbol, quantity, avg_price, ltp, market_value,
        investment_value, pnl, pnl_percent, instrument_type, exchange,
        isin, provider_specific_data
      } = holdingData;

      const sql = `
        INSERT INTO processed_holdings (
          upload_id, instrument_name, symbol, quantity, avg_price, ltp,
          market_value, investment_value, pnl, pnl_percent, instrument_type,
          exchange, isin, provider_specific_data
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      this.db.run(sql, [
        uploadId, instrument_name, symbol, quantity, avg_price, ltp,
        market_value, investment_value, pnl, pnl_percent, instrument_type,
        exchange, isin, JSON.stringify(provider_specific_data)
      ], function(err) {
        if (err) {
          console.error('❌ Failed to add processed holding:', err);
          resolve({ success: false, error: err.message });
          return;
        }

        resolve({ success: true, id: this.lastID });
      });
    });
  }

  // Store multiple processed holdings
  addProcessedHoldings(uploadId, holdingsArray) {
    return new Promise((resolve, reject) => {
      // Start transaction
      this.db.serialize(() => {
        this.db.run('BEGIN TRANSACTION');
        
        let completed = 0;
        let hasError = false;
        const results = [];
        
        if (holdingsArray.length === 0) {
          this.db.run('COMMIT');
          resolve({ success: true, results: [] });
          return;
        }

        holdingsArray.forEach((holding, index) => {
          this.addProcessedHolding(uploadId, holding)
            .then(result => {
              results[index] = result;
              completed++;
              
              if (completed === holdingsArray.length) {
                if (hasError) {
                  this.db.run('ROLLBACK');
                  resolve({ success: false, error: 'Transaction rolled back due to errors', results });
                } else {
                  this.db.run('COMMIT');
                  console.log(`✅ Added ${holdingsArray.length} processed holdings for upload: ${uploadId}`);
                  resolve({ success: true, results });
                }
              }
            })
            .catch(error => {
              hasError = true;
              results[index] = { success: false, error: error.message };
              completed++;
              
              if (completed === holdingsArray.length) {
                this.db.run('ROLLBACK');
                resolve({ success: false, error: 'Transaction rolled back due to errors', results });
              }
            });
        });
      });
    });
  }

  // Get holdings for specific upload
  getProcessedHoldings(uploadId) {
    return new Promise((resolve, reject) => {
      const sql = 'SELECT * FROM processed_holdings WHERE upload_id = ? ORDER BY id';
      
      this.db.all(sql, [uploadId], (err, holdings) => {
        if (err) {
          console.error('❌ Failed to get processed holdings:', err);
          resolve({ success: false, error: err.message });
          return;
        }

        const processedHoldings = holdings.map(holding => ({
          ...holding,
          provider_specific_data: holding.provider_specific_data ? JSON.parse(holding.provider_specific_data) : null
        }));

        console.log(`📊 Retrieved ${holdings.length} processed holdings for upload: ${uploadId}`);
        resolve({
          success: true,
          holdings: processedHoldings
        });
      });
    });
  }

  // Get all holdings with upload context
  getHoldingsWithContext(uploadId = null) {
    return new Promise((resolve, reject) => {
      let sql = `
        SELECT 
          ph.*,
          ub.broker, ub.upload_timestamp, ub.original_filename
        FROM processed_holdings ph
        JOIN upload_batches ub ON ph.upload_id = ub.upload_id
      `;
      const params = [];

      if (uploadId) {
        sql += ' WHERE ph.upload_id = ?';
        params.push(uploadId);
      }

      sql += ' ORDER BY ub.upload_timestamp DESC, ph.id';

      this.db.all(sql, params, (err, holdings) => {
        if (err) {
          console.error('❌ Failed to get holdings with context:', err);
          resolve({ success: false, error: err.message });
          return;
        }

        const processedHoldings = holdings.map(holding => ({
          ...holding,
          provider_specific_data: holding.provider_specific_data ? JSON.parse(holding.provider_specific_data) : null
        }));

        resolve({
          success: true,
          holdings: processedHoldings
        });
      });
    });
  }

  // 4. SUMMARY STATS OPERATIONS

  // Calculate and store summary statistics
  calculateSummaryStats(uploadId) {
    return new Promise((resolve, reject) => {
      // First get aggregated data
      const sql = `
        SELECT 
          COUNT(*) as total_holdings,
          SUM(market_value) as total_market_value,
          SUM(investment_value) as total_investment,
          SUM(pnl) as total_pnl,
          AVG(pnl_percent) as avg_pnl_percent,
          SUM(CASE WHEN instrument_type = 'equity' THEN 1 ELSE 0 END) as equity_count,
          SUM(CASE WHEN instrument_type = 'mutual_fund' THEN 1 ELSE 0 END) as mutual_fund_count
        FROM processed_holdings 
        WHERE upload_id = ?
      `;
      
      this.db.get(sql, [uploadId], (err, stats) => {
        if (err) {
          console.error('❌ Failed to calculate summary stats:', err);
          resolve({ success: false, error: err.message });
          return;
        }

        // Calculate total PnL percentage
        const totalPnlPercent = stats.total_investment > 0 ? 
          ((stats.total_market_value - stats.total_investment) / stats.total_investment) * 100 : 0;

        // Insert/update summary stats
        const insertSql = `
          INSERT OR REPLACE INTO upload_summary_stats (
            upload_id, total_holdings, total_market_value, total_investment,
            total_pnl, total_pnl_percent, equity_count, mutual_fund_count
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;

        this.db.run(insertSql, [
          uploadId, stats.total_holdings, stats.total_market_value, 
          stats.total_investment, stats.total_pnl, totalPnlPercent,
          stats.equity_count, stats.mutual_fund_count
        ], function(err) {
          if (err) {
            console.error('❌ Failed to store summary stats:', err);
            resolve({ success: false, error: err.message });
            return;
          }

          console.log(`📊 Summary stats calculated for upload: ${uploadId}`);
          resolve({
            success: true,
            stats: {
              uploadId,
              totalHoldings: stats.total_holdings,
              totalMarketValue: stats.total_market_value,
              totalInvestment: stats.total_investment,
              totalPnl: stats.total_pnl,
              totalPnlPercent: totalPnlPercent,
              equityCount: stats.equity_count,
              mutualFundCount: stats.mutual_fund_count
            }
          });
        });
      });
    });
  }

  // Get existing summary stats
  getSummaryStats(uploadId) {
    return new Promise((resolve, reject) => {
      const sql = 'SELECT * FROM upload_summary_stats WHERE upload_id = ?';
      
      this.db.get(sql, [uploadId], (err, stats) => {
        if (err) {
          console.error('❌ Failed to get summary stats:', err);
          resolve({ success: false, error: err.message });
          return;
        }

        if (!stats) {
          resolve({ success: false, error: 'Summary stats not found' });
          return;
        }

        resolve({
          success: true,
          stats
        });
      });
    });
  }

  // 5. COMPARISON & ANALYTICS

  // Compare multiple uploads
  compareUploads(uploadIds) {
    return new Promise((resolve, reject) => {
      const placeholders = uploadIds.map(() => '?').join(',');
      const sql = `
        SELECT ub.*, uss.total_holdings, uss.total_market_value, uss.total_investment, 
               uss.total_pnl, uss.total_pnl_percent, uss.equity_count, uss.mutual_fund_count
        FROM upload_batches ub
        LEFT JOIN upload_summary_stats uss ON ub.upload_id = uss.upload_id
        WHERE ub.upload_id IN (${placeholders})
        ORDER BY ub.upload_timestamp DESC
      `;
      
      this.db.all(sql, uploadIds, (err, uploads) => {
        if (err) {
          console.error('❌ Failed to compare uploads:', err);
          resolve({ success: false, error: err.message });
          return;
        }

        if (uploads.length === 0) {
          resolve({ success: false, error: 'No uploads found for comparison' });
          return;
        }

        // Calculate comparison metrics
        const comparison = {
          uploads,
          totalUploads: uploads.length,
          totalHoldings: uploads.reduce((sum, u) => sum + (u.total_holdings || 0), 0),
          totalMarketValue: uploads.reduce((sum, u) => sum + (u.total_market_value || 0), 0),
          totalInvestment: uploads.reduce((sum, u) => sum + (u.total_investment || 0), 0),
          avgPnlPercent: uploads.reduce((sum, u) => sum + (u.total_pnl_percent || 0), 0) / uploads.length
        };

        console.log(`📊 Compared ${uploads.length} uploads`);
        resolve({
          success: true,
          comparison
        });
      });
    });
  }

  // Get upload history with filters
  getUploadHistory(broker = null, limit = 50) {
    return new Promise((resolve, reject) => {
      let sql = `
        SELECT ub.*, uss.total_holdings, uss.total_market_value, uss.total_investment, 
               uss.total_pnl, uss.total_pnl_percent, uss.equity_count, uss.mutual_fund_count
        FROM upload_batches ub
        LEFT JOIN upload_summary_stats uss ON ub.upload_id = uss.upload_id
      `;
      const params = [];
      
      if (broker) {
        sql += ' WHERE ub.broker = ?';
        params.push(broker);
      }
      
      sql += ' ORDER BY ub.upload_timestamp DESC LIMIT ?';
      params.push(limit);
      
      this.db.all(sql, params, (err, history) => {
        if (err) {
          console.error('❌ Failed to get upload history:', err);
          resolve({ success: false, error: err.message });
          return;
        }

        console.log(`📊 Retrieved ${history.length} upload history records`);
        resolve({
          success: true,
          history
        });
      });
    });
  }

  // 6. DATABASE MANAGEMENT

  // Close database connection
  close() {
    return new Promise((resolve, reject) => {
      if (this.db) {
        this.db.close((err) => {
          if (err) {
            console.error('❌ Error closing database:', err);
            reject(err);
            return;
          }
          console.log('📊 SQLite database connection closed');
          resolve();
        });
      } else {
        resolve();
      }
    });
  }

  // Get database info
  getDatabaseInfo() {
    return new Promise((resolve, reject) => {
      const queries = {
        uploadCount: 'SELECT COUNT(*) as count FROM upload_batches',
        holdingsCount: 'SELECT COUNT(*) as count FROM processed_holdings',
        rawDataCount: 'SELECT COUNT(*) as count FROM raw_upload_data'
      };

      const results = {};
      let completed = 0;
      const total = Object.keys(queries).length;

      Object.entries(queries).forEach(([key, sql]) => {
        this.db.get(sql, [], (err, result) => {
          if (err) {
            console.error(`❌ Failed to get ${key}:`, err);
            results[key] = 0;
          } else {
            results[key] = result.count;
          }

          completed++;
          if (completed === total) {
            try {
              const fileStats = fs.statSync(this.dbPath);
              
              resolve({
                success: true,
                info: {
                  databasePath: this.dbPath,
                  fileSize: fileStats.size,
                  uploadBatches: results.uploadCount,
                  processedHoldings: results.holdingsCount,
                  rawDataRows: results.rawDataCount,
                  lastModified: fileStats.mtime
                }
              });
            } catch (error) {
              resolve({
                success: false,
                error: error.message
              });
            }
          }
        });
      });
    });
  }
}

module.exports = SQLiteManager;
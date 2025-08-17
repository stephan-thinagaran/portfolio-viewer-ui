// Server-side CSV file manager - Single CSV as database
const fs = require('fs').promises;
const path = require('path');

class ServerCSVManager {
  constructor() {
    this.csvDir = path.join(__dirname, '..', 'db');
    this.csvFilePath = path.join(this.csvDir, 'portfolio_database.csv');
    this.ensureCSVDirectory();
  }

  async ensureCSVDirectory() {
    try {
      await fs.mkdir(this.csvDir, { recursive: true });
      console.log(`📁 CSV database directory ready: ${this.csvDir}`);
    } catch (error) {
      console.error('Failed to create CSV database directory:', error);
    }
  }

  // Save CSV content (overwrites existing file)
  async saveCSV(csvContent) {
    try {
      // Always overwrite the single database file
      await fs.writeFile(this.csvFilePath, csvContent, 'utf8');
      console.log(`� Portfolio database updated: ${this.csvFilePath}`);
      console.log(`📊 Database size: ${csvContent.length} characters`);
      
      return {
        success: true,
        filename: 'portfolio_database.csv',
        path: this.csvFilePath,
        size: csvContent.length,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Failed to save CSV database:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Read CSV content (load database)
  async loadCSV() {
    try {
      const csvContent = await fs.readFile(this.csvFilePath, 'utf8');
      console.log(`📖 Portfolio database loaded: ${csvContent.length} characters`);
      
      return {
        success: true,
        content: csvContent,
        size: csvContent.length
      };
    } catch (error) {
      if (error.code === 'ENOENT') {
        console.log('📝 No portfolio database found (first run)');
        return {
          success: false,
          error: 'No database file found',
          isEmpty: true
        };
      }
      
      console.error('❌ Failed to load CSV database:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Check if database exists
  async databaseExists() {
    try {
      await fs.access(this.csvFilePath);
      return true;
    } catch {
      return false;
    }
  }

  // Clear database (delete file)
  async clearDatabase() {
    try {
      await fs.unlink(this.csvFilePath);
      console.log('🧹 Portfolio database cleared');
      return { success: true };
    } catch (error) {
      if (error.code === 'ENOENT') {
        console.log('📝 Database already empty');
        return { success: true };
      }
      console.error('❌ Failed to clear database:', error);
      return { success: false, error: error.message };
    }
  }

  // Get database info
  async getDatabaseInfo() {
    try {
      if (!(await this.databaseExists())) {
        return {
          exists: false,
          size: 0,
          records: 0,
          lastModified: null
        };
      }

      const stats = await fs.stat(this.csvFilePath);
      const content = await fs.readFile(this.csvFilePath, 'utf8');
      const lines = content.split('\n').filter(line => line.trim());
      const records = Math.max(0, lines.length - 1); // Subtract header row

      return {
        exists: true,
        size: stats.size,
        records: records,
        lastModified: stats.mtime,
        path: this.csvFilePath
      };
    } catch (error) {
      console.error('❌ Failed to get database info:', error);
      return {
        exists: false,
        error: error.message
      };
    }
  }
}

module.exports = ServerCSVManager;
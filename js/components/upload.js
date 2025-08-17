// Upload component for file processing
class UploadComponent {
  constructor() {
    this.uploadedFiles = [];
    this.processingFiles = new Set();
    this.saveOperation = null;
    this.currentOperation = null; // Track any ongoing operation for cancellation
  }

  render() {
    return `
      <div class="grid">
        <div class="card">
          <h2>📁 Upload Portfolio Files</h2>
          <p class="text-muted">Upload Excel files from Zerodha and Groww. Data is processed locally in your browser.</p>
          
          <div id="file-upload-sections">
            <!-- Initial file upload section -->
            <div class="file-upload-section" data-section="0">
              <div class="upload-row">
                <div class="provider-selection">
                  <label>Provider <span style="color: red;">*</span></label>
                  <select class="provider-select" required>
                    <option value="">Select Provider</option>
                    <option value="zerodha">Zerodha</option>
                    <option value="groww">Groww</option>
                  </select>
                </div>
                <div class="file-selection">
                  <label>Excel File <span style="color: red;">*</span></label>
                  <div class="file-input-wrapper">
                    <input type="file" class="file-input" accept=".xlsx,.xls" required>
                    <button type="button" class="btn file-picker-btn">Choose File</button>
                    <span class="file-name">No file selected</span>
                  </div>
                </div>
                <div class="actions">
                  <button type="button" class="btn-icon add-file-btn" title="Add another file">
                    <span>+</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
          
          <div style="margin-top: 20px;">
            <button type="button" id="process-files-btn" class="btn btn-primary" disabled>
              📤 Process Files
            </button>
            <button type="button" id="clear-all-btn" class="btn">
              🗑️ Clear All
            </button>
          </div>
          
          <!-- Progress and status sections remain the same -->>
          
          <!-- Progress Bar -->
          <div class="progress-container" id="progress-container">
            <div class="progress-text" id="progress-text">Processing files...</div>
            <div class="progress-bar-wrapper">
              <div class="progress-bar" id="progress-bar"></div>
            </div>
            <div class="progress-details" id="progress-details">Preparing...</div>
            <button id="cancel-operation-btn" class="btn" style="background: var(--danger); display: none; margin-top: 8px;">Cancel Operation</button>
          </div>
          
          <!-- Notification -->
          <div class="notification" id="notification">
            <span id="notification-text"></span>
          </div>
        </div>

        <div class="card" id="file-status-card" style="display: none;">
          <h3>📊 Processing Status</h3>
          <div id="file-status-list"></div>
        </div>

        <div class="card" id="preview-card" style="display: none;">
          <div class="toolbar">
            <h3>👀 Data Preview</h3>
            <div class="status-row">
              <button id="save-btn" class="btn secondary" disabled>Save to Portfolio</button>
              <button id="cancel-save-btn" class="btn" style="background: var(--danger); display: none;">Cancel Save</button>
              <button id="clear-btn" class="btn" style="background: var(--danger);">Clear All</button>
            </div>
          </div>
          <div id="preview-content"></div>
          
          <!-- Data Storage Info -->
          <div style="margin-top: 16px; padding: 12px; background: var(--bg-soft); border-radius: 8px; border-left: 4px solid var(--accent);">
            <h4 style="margin: 0 0 8px 0; color: var(--accent);">📁 Data Storage Information</h4>
            <div id="storage-info" style="font-size: 14px; color: var(--muted);"></div>
          </div>
        </div>
      </div>

      <!-- Loading Overlay -->
      <div class="loading-overlay" id="loading-overlay">
        <div class="loading-content">
          <div class="loading-spinner"></div>
          <div class="loading-title" id="loading-title">Processing Portfolio</div>
          <div class="loading-message" id="loading-message">Saving your portfolio data in the background...</div>
          <button class="loading-cancel-btn" id="loading-cancel-btn" style="display: none;">Cancel</button>
        </div>
      </div>
    `;
  }

  mount() {
    const appElement = document.getElementById('app');
    appElement.innerHTML = this.render();
    this.attachEventListeners();
    this.updateStatus();
  }

  attachEventListeners() {
    // Process files button
    const processBtn = document.getElementById('process-files-btn');
    if (processBtn) {
      processBtn.addEventListener('click', () => this.processAllFiles());
    }
    
    // Clear all button
    const clearAllBtn = document.getElementById('clear-all-btn');
    if (clearAllBtn) {
      clearAllBtn.addEventListener('click', () => this.clearAllFiles());
    }
    
    // Initial file upload section
    this.attachSectionListeners(0);
    
    // Existing save/clear functionality
    const saveBtn = document.getElementById('save-btn');
    const cancelSaveBtn = document.getElementById('cancel-save-btn');
    const cancelOperationBtn = document.getElementById('cancel-operation-btn');
    const clearBtn = document.getElementById('clear-btn');
    const loadingCancelBtn = document.getElementById('loading-cancel-btn');

    if (saveBtn) saveBtn.addEventListener('click', () => this.saveToPortfolio());
    if (cancelSaveBtn) cancelSaveBtn.addEventListener('click', () => this.cancelSaveOperation());
    if (cancelOperationBtn) cancelOperationBtn.addEventListener('click', () => this.cancelCurrentOperation());
    if (clearBtn) clearBtn.addEventListener('click', () => this.clearFiles());
    if (loadingCancelBtn) loadingCancelBtn.addEventListener('click', () => this.cancelSaveOperation());
  }

  attachSectionListeners(sectionIndex) {
    const section = document.querySelector(`[data-section="${sectionIndex}"]`);
    if (!section) return;
    
    const filePickerBtn = section.querySelector('.file-picker-btn');
    const fileInput = section.querySelector('.file-input');
    const fileName = section.querySelector('.file-name');
    const providerSelect = section.querySelector('.provider-select');
    const addBtn = section.querySelector('.add-file-btn');
    const removeBtn = section.querySelector('.remove-file-btn');
    
    // File picker click
    if (filePickerBtn && fileInput) {
      filePickerBtn.addEventListener('click', () => fileInput.click());
    }
    
    // File selection
    if (fileInput && fileName) {
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
          fileName.textContent = file.name;
          fileName.style.color = 'var(--text)';
          this.validateAndUpdateProcessButton();
        }
      });
    }
    
    // Provider selection change
    if (providerSelect) {
      providerSelect.addEventListener('change', () => {
        this.validateAndUpdateProcessButton();
      });
    }
    
    // Add file button
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        this.addFileSection();
      });
    }
    
    // Remove file button
    if (removeBtn) {
      removeBtn.addEventListener('click', () => {
        this.removeFileSection(sectionIndex);
      });
    }
  }

  // Add a new file upload section
  addFileSection() {
    const container = document.getElementById('file-upload-sections');
    const sections = container.querySelectorAll('.file-upload-section');
    const newIndex = sections.length;
    
    const sectionHTML = `
      <div class="file-upload-section" data-section="${newIndex}">
        <div class="upload-row">
          <div class="provider-selection">
            <label>Provider <span style="color: red;">*</span></label>
            <select class="provider-select" required>
              <option value="">Select Provider</option>
              <option value="zerodha">Zerodha</option>
              <option value="groww">Groww</option>
            </select>
          </div>
          <div class="file-selection">
            <label>Excel File <span style="color: red;">*</span></label>
            <div class="file-input-wrapper">
              <input type="file" class="file-input" accept=".xlsx,.xls" required>
              <button type="button" class="btn file-picker-btn">Choose File</button>
              <span class="file-name">No file selected</span>
            </div>
          </div>
          <div class="actions">
            <button type="button" class="btn-icon add-file-btn" title="Add another file">
              <span>+</span>
            </button>
            <button type="button" class="btn-icon remove-btn remove-file-btn" title="Remove this file" style="margin-left: 5px;">
              <span>−</span>
            </button>
          </div>
        </div>
      </div>
    `;
    
    container.insertAdjacentHTML('beforeend', sectionHTML);
    this.attachSectionListeners(newIndex);
    this.updateRemoveButtons();
  }

  // Remove a file upload section
  removeFileSection(sectionIndex) {
    const section = document.querySelector(`[data-section="${sectionIndex}"]`);
    if (section) {
      section.remove();
      this.updateRemoveButtons();
      this.validateAndUpdateProcessButton();
    }
  }

  // Update visibility of remove buttons
  updateRemoveButtons() {
    const sections = document.querySelectorAll('.file-upload-section');
    const removeButtons = document.querySelectorAll('.remove-file-btn');
    
    removeButtons.forEach(btn => {
      btn.style.display = sections.length > 1 ? 'flex' : 'none';
    });
  }

  // Validate and update process button
  validateAndUpdateProcessButton() {
    const sections = document.querySelectorAll('.file-upload-section');
    const processBtn = document.getElementById('process-files-btn');
    
    let allValid = true;
    
    sections.forEach(section => {
      const provider = section.querySelector('.provider-select').value;
      const fileInput = section.querySelector('.file-input');
      const hasFile = fileInput.files.length > 0;
      
      if (!provider || !hasFile) {
        allValid = false;
      }
    });
    
    if (processBtn) {
      processBtn.disabled = !allValid;
      processBtn.textContent = allValid ? '📤 Process Files' : '📤 Process Files (Select files and providers)';
    }
  }

  // Process all files
  async processAllFiles() {
    const sections = document.querySelectorAll('.file-upload-section');
    const filesToProcess = [];
    
    sections.forEach(section => {
      const provider = section.querySelector('.provider-select').value;
      const fileInput = section.querySelector('.file-input');
      const file = fileInput.files[0];
      
      if (provider && file) {
        filesToProcess.push({ file, provider });
      }
    });
    
    if (filesToProcess.length === 0) {
      this.showNotification('❌ No valid files to process', 'error');
      return;
    }
    
    await this.processFilesWithProviders(filesToProcess);
  }

  // Clear all files
  clearAllFiles() {
    const container = document.getElementById('file-upload-sections');
    container.innerHTML = `
      <div class="file-upload-section" data-section="0">
        <div class="upload-row">
          <div class="provider-selection">
            <label>Provider <span style="color: red;">*</span></label>
            <select class="provider-select" required>
              <option value="">Select Provider</option>
              <option value="zerodha">Zerodha</option>
              <option value="groww">Groww</option>
            </select>
          </div>
          <div class="file-selection">
            <label>Excel File <span style="color: red;">*</span></label>
            <div class="file-input-wrapper">
              <input type="file" class="file-input" accept=".xlsx,.xls" required>
              <button type="button" class="btn file-picker-btn">Choose File</button>
              <span class="file-name">No file selected</span>
            </div>
          </div>
          <div class="actions">
            <button type="button" class="btn-icon add-file-btn" title="Add another file">
              <span>+</span>
            </button>
          </div>
        </div>
      </div>
    `;
    
    this.attachSectionListeners(0);
    this.uploadedFiles = [];
    this.validateAndUpdateProcessButton();
  }

  // Process files with providers
  async processFilesWithProviders(filesToProcess) {
    console.log(`📁 Processing ${filesToProcess.length} files with specific providers`);
    
    // Clear existing and show progress
    this.uploadedFiles = [];
    this.processingFiles.clear();
    this.currentOperation = {
      cancel: () => {
        cancelled = true;
        console.log('🚫 File processing cancelled by user');
      }
    };

    let cancelled = false;
    this.showProgress();
    this.showCancelButton();
    this.showStatusCard();

    try {
      let processedFiles = 0;
      const successCount = 0;

      for (const {file, provider} of filesToProcess) {
        if (cancelled) break;
        
        this.processingFiles.add(file.name);
        this.updateProgress(
          (processedFiles / filesToProcess.length) * 100,
          'Processing files...',
          `Processing ${file.name} (${processedFiles + 1}/${filesToProcess.length})`
        );

        // Process file with specific provider
        const result = await this.processFileAsync(file, provider);
        
        if (cancelled) break;
        
        this.uploadedFiles = this.uploadedFiles.filter(f => f.fileName !== file.name);
        this.uploadedFiles.push(result);
        
        if (result.success) {
          this.updateFileStatus(file.name, 'success', `✅ ${result.parsedCount} holdings parsed`);
        } else {
          this.updateFileStatus(file.name, 'error', `❌ ${result.error}`);
        }
        
        processedFiles++;
        this.processingFiles.delete(file.name);
      }

      if (!cancelled) {
        this.updateProgress(100, 'Processing complete!', `${processedFiles} files processed`);
        
        setTimeout(() => {
          this.hideProgress();
          this.hideCancelButton();
          this.updateStorageInfo();
          
          const successCount = this.uploadedFiles.filter(f => f.success).length;
          const errorCount = this.uploadedFiles.filter(f => !f.success).length;
          
          if (successCount > 0) {
            this.showNotification(
              `✅ Successfully processed ${successCount} file(s)${errorCount > 0 ? ` (${errorCount} failed)` : ''}`, 
              'success'
            );
            this.updatePreview();
            this.updateStatus();
            this.updateSaveButton(); // Enable save button after successful processing
          } else {
            this.showNotification('❌ No files were processed successfully', 'error');
          }
        }, 1000);
      }
    } catch (error) {
      console.error('❌ File processing error:', error);
      this.hideProgress();
      this.hideCancelButton();
      this.showNotification(`❌ Processing failed: ${error.message}`, 'error');
    } finally {
      this.currentOperation = null;
    }
  }

  hideStatusCards() {
    document.getElementById('file-status-card').style.display = 'none';
    document.getElementById('preview-card').style.display = 'none';
  }

  async handleFiles(fileList) {
    const files = Array.from(fileList).filter(file => 
      file.name.endsWith('.xlsx') || file.name.endsWith('.xls')
    );

    if (files.length === 0) {
      this.showNotification('Please select Excel files (.xlsx or .xls)', 'error');
      return;
    }

    // Get selected broker
    const brokerSelect = document.getElementById('broker-select');
    const selectedBroker = brokerSelect?.value || null;
    
    console.log(`📁 Starting async processing of ${files.length} files with broker: ${selectedBroker || 'auto-detect'}`);

    // Setup cancellable operation
    let cancelled = false;
    this.currentOperation = {
      cancel: () => {
        cancelled = true;
        console.log('🚫 File processing cancelled by user');
      }
    };

    this.hideNotification();
    this.showProgress();
    this.showCancelButton();
    this.showStatusCard();

    const totalFiles = files.length;
    let processedFiles = 0;

    this.updateProgress(0, `Processing ${totalFiles} file(s)...`, 'Initializing...');

    try {
      // Process files one by one asynchronously
      for (const file of files) {
        if (cancelled) {
          console.log('🚫 Processing cancelled, stopping...');
          break;
        }

        this.processingFiles.add(file.name);
        this.updateProgress(
          (processedFiles / totalFiles) * 100, 
          `Processing ${totalFiles} file(s)...`, 
          `Reading ${file.name}...`
        );
        this.updateFileStatus(file.name, 'processing', '⏳ Reading file...');
        
        try {
          // Use requestAnimationFrame to yield control back to UI
          await new Promise(resolve => requestAnimationFrame(resolve));
          
          if (cancelled) break;
          
          this.updateProgress(
            ((processedFiles + 0.3) / totalFiles) * 100, 
            `Processing ${totalFiles} file(s)...`, 
            `Parsing ${file.name}...`
          );
          this.updateFileStatus(file.name, 'processing', '🔄 Parsing data...');
          
          // Process file asynchronously
          const result = await this.processFileAsync(file, selectedBroker);
          
          if (cancelled) break;
          
          this.uploadedFiles = this.uploadedFiles.filter(f => f.fileName !== file.name);
          this.uploadedFiles.push(result);
          
          if (result.success) {
            this.updateFileStatus(file.name, 'success', `✅ ${result.parsedCount} holdings parsed`);
          } else {
            this.updateFileStatus(file.name, 'error', `❌ ${result.error}`);
          }
          
          processedFiles++;
          this.updateProgress(
            (processedFiles / totalFiles) * 100, 
            `Processing ${totalFiles} file(s)...`, 
            `Completed ${file.name}`
          );
          
        } catch (error) {
          if (!cancelled) {
            console.error(`❌ Error processing ${file.name}:`, error);
            this.updateFileStatus(file.name, 'error', `❌ ${error.message}`);
            processedFiles++;
          }
        } finally {
          this.processingFiles.delete(file.name);
        }

        // Small delay to prevent blocking UI
        await new Promise(resolve => setTimeout(resolve, 50));
      }

      if (!cancelled) {
        // Complete progress
        this.updateProgress(100, 'Processing complete!', `Processed ${processedFiles} file(s) successfully`);
        
        // Hide progress after a short delay
        setTimeout(() => {
          this.hideProgress();
          this.hideCancelButton();
          this.updateStorageInfo(); // Update storage information display
          
          const successCount = this.uploadedFiles.filter(f => f.success).length;
          const errorCount = this.uploadedFiles.filter(f => !f.success).length;
          
          if (successCount > 0) {
            this.showNotification(
              `✅ Successfully processed ${successCount} file(s)${errorCount > 0 ? ` (${errorCount} failed)` : ''}`, 
              'success'
            );
          } else if (errorCount > 0) {
            this.showNotification(`❌ Failed to process ${errorCount} file(s)`, 'error');
          }
        }, 1000);

        this.updatePreview();
        this.updateStorageInfo();
      } else {
        this.hideProgress();
        this.hideCancelButton();
        this.showNotification('🚫 File processing cancelled', 'error');
      }

    } catch (error) {
      console.error('❌ Fatal error during file processing:', error);
      this.hideProgress();
      this.hideCancelButton();
      this.showNotification(`❌ Processing failed: ${error.message}`, 'error');
    } finally {
      this.currentOperation = null;
      this.updateSaveButton();
    }
  }

  // Async file processing method
  async processFileAsync(file, selectedBroker = null) {
    return new Promise((resolve, reject) => {
      // Use setTimeout to make processing truly async and non-blocking
      setTimeout(async () => {
        try {
          const result = await specificFileProcessor.processFile(file, selectedBroker);
          resolve(result);
        } catch (error) {
          reject(error);
        }
      }, 0);
    });
  }

  showStatusCard() {
    document.getElementById('file-status-card').style.display = 'block';
  }

  updateFileStatus(fileName, status, message) {
    const statusList = document.getElementById('file-status-list');
    const existingStatus = statusList.querySelector(`[data-file="${fileName}"]`);
    
    const statusClass = status === 'success' ? 'ok' : status === 'error' ? 'err' : '';
    const statusHTML = `
      <div class="status-row" data-file="${fileName}">
        <span class="badge ${statusClass}">${fileName}</span>
        <span>${message}</span>
      </div>
    `;
    
    if (existingStatus) {
      existingStatus.outerHTML = statusHTML;
    } else {
      statusList.insertAdjacentHTML('beforeend', statusHTML);
    }
  }

  updatePreview() {
    const successfulFiles = this.uploadedFiles.filter(f => f.success);
    
    if (successfulFiles.length === 0) {
      document.getElementById('preview-card').style.display = 'none';
      return;
    }

    document.getElementById('preview-card').style.display = 'block';
    const previewContent = document.getElementById('preview-content');
    
    let html = '';
    successfulFiles.forEach(file => {
      const sample = file.holdings.slice(0, 5); // First 5 holdings
      html += `
        <h4>${file.fileName} (${file.broker.toUpperCase()})</h4>
        <div class="preview">
          <table class="table">
            <thead>
              <tr>
                <th>Symbol/Name</th>
                <th>Quantity</th>
                <th>Avg Price</th>
                <th>Current Price</th>
                <th>P&L</th>
                <th>Asset Type</th>
              </tr>
            </thead>
            <tbody>
              ${sample.map(h => `
                <tr>
                  <td>${h.companyName || h.symbol || 'N/A'}</td>
                  <td>${this.formatNumber(h.quantity)}</td>
                  <td>₹${this.formatNumber(h.avgPrice)}</td>
                  <td>₹${this.formatNumber(h.currentPrice)}</td>
                  <td class="${h.pnl >= 0 ? 'pos' : 'neg'}">₹${this.formatNumber(h.pnl)}</td>
                  <td>${h.assetType || 'N/A'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          ${file.holdings.length > 5 ? `<p><small>... and ${file.holdings.length - 5} more holdings</small></p>` : ''}
        </div>
      `;
    });
    
    previewContent.innerHTML = html;
  }

  updateSaveButton() {
    const saveBtn = document.getElementById('save-btn');
    if (!saveBtn) return;
    
    const hasSuccessfulFiles = this.uploadedFiles.some(f => f.success);
    const isProcessing = this.processingFiles.size > 0;
    
    console.log(`🔍 updateSaveButton Debug:`, {
      uploadedFilesCount: this.uploadedFiles.length,
      successfulFiles: this.uploadedFiles.filter(f => f.success).length,
      hasSuccessfulFiles,
      isProcessing,
      processingFilesCount: this.processingFiles.size
    });
    
    saveBtn.disabled = !hasSuccessfulFiles || isProcessing;
    
    if (hasSuccessfulFiles && !isProcessing) {
      saveBtn.textContent = 'Save to Portfolio';
      saveBtn.style.opacity = '1';
    } else if (isProcessing) {
      saveBtn.textContent = 'Processing...';
      saveBtn.style.opacity = '0.6';
    } else {
      saveBtn.textContent = 'Save to Portfolio';
      saveBtn.style.opacity = '0.6';
    }
    
    console.log(`💾 Save button state: enabled=${!saveBtn.disabled}, files=${this.uploadedFiles.length}, processing=${this.processingFiles.size}`);
  }

  async saveToPortfolio() {
    // Check if any files are still being processed
    if (this.processingFiles.size > 0) {
      this.showNotification('⏳ Please wait for file processing to complete', 'warning');
      return;
    }
    
    const successfulFiles = this.uploadedFiles.filter(f => f.success);
    
    if (successfulFiles.length === 0) {
      this.showNotification('❌ No valid files to save', 'error');
      return;
    }

    console.log(`💾 Starting background save operation for ${successfulFiles.length} files`);

    // Immediate UI feedback - disable save button
    const saveBtn = document.getElementById('save-btn');
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = '⚙️ Processing...';
    }

    // Show centered loading overlay
    this.showLoadingOverlay('Processing Portfolio', 'Saving your portfolio data in the background...');

    // Start truly non-blocking background process
    this.saveOperation = {
      cancelled: false,
      cancel: () => {
        this.saveOperation.cancelled = true;
        console.log('🚫 Save operation cancelled by user');
      }
    };

    // Use setTimeout to make it truly asynchronous and non-blocking
    setTimeout(() => this.runTrulyBackgroundSave(successfulFiles, saveBtn), 100);
  }

  async runTrulyBackgroundSave(successfulFiles, saveBtn) {
    try {
      console.log('� Background save process started...');
      
      // Clear existing portfolio data first
      console.log('🧹 Clearing existing portfolio data...');
      portfolioStore.clear();
      
      // Combine all holdings from all files
      const allHoldings = [];
      
      // Process each file
      for (let i = 0; i < successfulFiles.length; i++) {
        const file = successfulFiles[i];
        console.log(`� Processing ${file.broker} portfolio: ${file.fileName} (${file.holdings.length} holdings)`);
        
        // Add broker info to each holding
        const holdingsWithBroker = file.holdings.map(holding => ({
          ...holding,
          broker: file.broker,
          fileName: file.fileName
        }));
        
        allHoldings.push(...holdingsWithBroker);
      }

      console.log(`📊 Total holdings combined: ${allHoldings.length}`);
      
      // Save to portfolio store (this will generate CSV internally)
      const portfolio = portfolioStore.addPortfolio('combined', [], allHoldings);
      console.log(`✅ Portfolio saved:`, portfolio);

      // Success feedback
      this.showNotification(
        `✅ Portfolio processed successfully! ${allHoldings.length} holdings ready.`, 
        'success'
      );

      // Update button with download option
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = '� Download CSV';
        saveBtn.style.opacity = '1';
        saveBtn.onclick = () => this.downloadPortfolioCSV();
      }

      // Auto-navigate to dashboard after short delay
      setTimeout(() => {
        console.log('🚀 Navigating to dashboard...');
        router.navigate('/dashboard');
      }, 2000);
        
    } catch (error) {
      console.error('❌ Background save operation failed:', error);
      this.showNotification(`❌ Save failed: ${error.message}`, 'error');
      
      // Reset button
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save to Portfolio';
        saveBtn.style.opacity = '1';
      }
    }
  }

  downloadPortfolioCSV() {
    const filename = portfolioStore.downloadCSV();
    if (filename) {
      this.showNotification(`📥 Downloaded: ${filename}`, 'success');
    } else {
      this.showNotification('❌ Failed to download CSV', 'error');
    }
  }

  handleSaveSuccess(fileCount, saveBtn, cancelBtn) {
    this.updateProgress(100, 'Save complete!', `Successfully saved ${fileCount} portfolio(s)`);
    
    setTimeout(() => {
      this.hideProgress();
      this.showNotification(
        `✅ Successfully saved ${fileCount} portfolio(s) to your dashboard!`, 
        'success'
      );
      this.updateStorageInfo(); // Update storage information display
      
      // Reset buttons
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = '✅ Saved to Portfolio';
      }
      if (cancelBtn) {
        cancelBtn.style.display = 'none';
      }
      
      // Navigate to dashboard
      setTimeout(() => {
        console.log('🚀 Navigating to dashboard...');
        router.navigate('/dashboard');
      }, 2000);
    }, 1000);
  }

  handleSaveError(errorMessage, saveBtn, cancelBtn) {
    this.hideProgress();
    this.showNotification(`❌ Save failed: ${errorMessage}`, 'error');
    
    // Reset buttons
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save to Portfolio';
    }
    if (cancelBtn) {
      cancelBtn.style.display = 'none';
    }
  }

  cancelSaveOperation() {
    if (this.saveOperation) {
      this.saveOperation.cancel();
      this.saveOperation = null;
    }
    
    this.hideProgress();
    this.hideLoadingOverlay();
    this.showNotification('🚫 Save operation cancelled', 'error');
    
    // Reset buttons
    const saveBtn = document.getElementById('save-btn');
    const cancelBtn = document.getElementById('cancel-save-btn');
    
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save to Portfolio';
    }
    if (cancelBtn) {
      cancelBtn.style.display = 'none';
    }
  }

  // Cancel current operation (file processing)
  cancelCurrentOperation() {
    if (this.currentOperation) {
      this.currentOperation.cancel();
      this.currentOperation = null;
    }
  }

  // Show/hide cancel button
  showCancelButton() {
    const cancelBtn = document.getElementById('cancel-operation-btn');
    if (cancelBtn) {
      cancelBtn.style.display = 'inline-block';
    }
  }

  hideCancelButton() {
    const cancelBtn = document.getElementById('cancel-operation-btn');
    if (cancelBtn) {
      cancelBtn.style.display = 'none';
    }
  }

  // Update storage information display
  updateStorageInfo() {
    const storageInfo = document.getElementById('storage-info');
    if (!storageInfo) return;

    const successfulFiles = this.uploadedFiles.filter(f => f.success);
    const totalHoldings = successfulFiles.reduce((sum, f) => sum + f.parsedCount, 0);
    const totalSize = this.calculateStorageSize();

    let html = `
      <div style="margin-bottom: 8px;">
        <strong>📊 Current Session Data:</strong><br>
        • ${successfulFiles.length} files successfully processed<br>
        • ${totalHoldings} total holdings parsed<br>
        • ~${totalSize} estimated storage size
      </div>
      <div style="margin-bottom: 8px;">
        <strong>💾 Data Storage Locations:</strong><br>
        • <code>uploadedFiles[]</code> - Temporary session data (${this.uploadedFiles.length} items)<br>
        • <code>portfolioStore.data.holdings[]</code> - In-memory portfolio data<br>
        • <code>db/portfolio_database.csv</code> - Server-side CSV database
      </div>
      <div>
        <strong>🔒 Privacy:</strong> All data stays local - no external servers. CSV saved to local database file.
      </div>
    `;

    storageInfo.innerHTML = html;
  }

  calculateStorageSize() {
    try {
      const dataStr = JSON.stringify(this.uploadedFiles);
      const sizeBytes = new Blob([dataStr]).size;
      
      if (sizeBytes < 1024) return `${sizeBytes} bytes`;
      if (sizeBytes < 1024 * 1024) return `${Math.round(sizeBytes / 1024)} KB`;
      return `${Math.round(sizeBytes / (1024 * 1024))} MB`;
    } catch {
      return 'Unknown';
    }
  }

  clearFiles() {
    const clearBtn = document.getElementById('clear-btn');
    if (clearBtn) {
      clearBtn.disabled = true;
      clearBtn.textContent = '⏳ Clearing...';
    }

    // Show progress
    this.showProgress();
    this.updateProgress(50, 'Clearing files...', 'Removing uploaded data...');
    
    setTimeout(() => {
      this.uploadedFiles = [];
      this.processingFiles.clear();
      
      this.updateProgress(100, 'Clear complete!', 'All files cleared');
      
      setTimeout(() => {
        document.getElementById('file-status-card').style.display = 'none';
        document.getElementById('preview-card').style.display = 'none';
        this.hideProgress();
        this.showNotification('🗑️ All files cleared successfully', 'success');
        
        // Reset button
        if (clearBtn) {
          clearBtn.disabled = false;
          clearBtn.textContent = 'Clear All';
        }
      }, 500);
    }, 800);
  }

  // Progress bar methods
  showProgress() {
    console.log('🎯 showProgress() called');
    const container = document.getElementById('progress-container');
    console.log('🎯 Progress container found:', !!container);
    if (container) {
      container.classList.add('show');
      console.log('🎯 Added "show" class to progress container');
      console.log('🎯 Container visibility:', window.getComputedStyle(container).display);
    } else {
      console.error('❌ Progress container not found!');
    }
  }

  hideProgress() {
    console.log('🎯 hideProgress() called');
    const container = document.getElementById('progress-container');
    if (container) {
      container.classList.remove('show');
      console.log('🎯 Removed "show" class from progress container');
    }
  }

  updateProgress(percent, text, details) {
    console.log(`🎯 updateProgress(${percent}, "${text}", "${details}")`);
    const bar = document.getElementById('progress-bar');
    const textEl = document.getElementById('progress-text');
    const detailsEl = document.getElementById('progress-details');
    
    console.log('🎯 Progress elements found:', {
      bar: !!bar,
      text: !!textEl,
      details: !!detailsEl
    });
    
    if (bar) {
      bar.style.width = `${Math.min(100, Math.max(0, percent))}%`;
      console.log(`🎯 Set progress bar width to ${percent}%`);
    }
    if (textEl) {
      textEl.textContent = text;
      console.log(`🎯 Set progress text to: ${text}`);
    }
    if (detailsEl) {
      detailsEl.textContent = details;
      console.log(`🎯 Set progress details to: ${details}`);
    }
  }

  // Notification methods
  showNotification(message, type = 'success') {
    const notification = document.getElementById('notification');
    const text = document.getElementById('notification-text');
    
    if (notification && text) {
      text.textContent = message;
      notification.className = `notification ${type} show`;
      
      // Auto-hide success notifications after 5 seconds
      if (type === 'success') {
        setTimeout(() => this.hideNotification(), 5000);
      }
    }
  }

  hideNotification() {
    const notification = document.getElementById('notification');
    if (notification) {
      notification.classList.remove('show');
    }
  }

  updateStatus() {
    const lastUpdated = portfolioStore.getLastUpdated();
    if (lastUpdated) {
      document.getElementById('last-updated').textContent = 
        `Last updated: ${new Date(lastUpdated).toLocaleString()}`;
    }
  }

  // Loading overlay methods
  showLoadingOverlay(title, message) {
    console.log(`🎯 showLoadingOverlay("${title}", "${message}")`);
    const overlay = document.getElementById('loading-overlay');
    const titleEl = document.getElementById('loading-title');
    const messageEl = document.getElementById('loading-message');
    const cancelBtn = document.getElementById('loading-cancel-btn');
    
    if (overlay && titleEl && messageEl) {
      titleEl.textContent = title;
      messageEl.textContent = message;
      overlay.classList.add('show');
      
      if (cancelBtn && this.saveOperation) {
        cancelBtn.style.display = 'inline-block';
      }
      
      console.log('🎯 Loading overlay shown');
    } else {
      console.error('❌ Loading overlay elements not found!');
    }
  }

  updateLoadingOverlay(title, message) {
    console.log(`🎯 updateLoadingOverlay("${title}", "${message}")`);
    const titleEl = document.getElementById('loading-title');
    const messageEl = document.getElementById('loading-message');
    
    if (titleEl && messageEl) {
      titleEl.textContent = title;
      messageEl.textContent = message;
      console.log('🎯 Loading overlay updated');
    }
  }

  hideLoadingOverlay() {
    console.log('🎯 hideLoadingOverlay() called');
    const overlay = document.getElementById('loading-overlay');
    const cancelBtn = document.getElementById('loading-cancel-btn');
    
    if (overlay) {
      overlay.classList.remove('show');
      console.log('🎯 Loading overlay hidden');
    }
    
    if (cancelBtn) {
      cancelBtn.style.display = 'none';
    }
  }

  formatNumber(value, decimals = 2) {
    if (!value && value !== 0) return 'N/A';
    return parseFloat(value).toLocaleString('en-IN', { 
      minimumFractionDigits: decimals, 
      maximumFractionDigits: decimals 
    });
  }
}

// Export for global use
window.UploadComponent = UploadComponent;
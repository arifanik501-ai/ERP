/**
 * Factory Production Analytics - Data Parsing & State Logic
 */

const ProductionApp = {
    // Current parsed data
    data: null,

    // Constants mapping to expected Excel headers (adjusting roughly based on the earlier inspection)
    // Looking at the provided rows, the headers we care about map to index or name.
    headerMap: {
        ITEM_CODE: 'Item Code',
        ITEM_NAME: 'Production Item Name',
        TARGET: 'Production Target (Pcs)',
        ACHIEVEMENT: 'Production Acheivement (Pcs)',
        LOSS: 'Production Loss (Pcs)',
        MONTH: 'Month',
        TYPES: 'Types',
        DAY: 'Day',
        YEAR: 'Year'
    },

    /**
     * Initialize the Upload Page Interactions
     */
    initUploadPage: function () {
        const dropZone = document.getElementById('drop-zone');
        const fileInput = document.getElementById('file-input');
        const fileInfo = document.getElementById('file-info');
        const fileNameEl = document.getElementById('file-name');
        const fileSizeEl = document.getElementById('file-size');
        const removeBtn = document.getElementById('remove-file-btn');
        const processBtn = document.getElementById('process-btn');
        const pwdSection = document.getElementById('password-section');
        const pwdInput = document.getElementById('upload-password');
        const pwdError = document.getElementById('password-error');
        let currentFile = null;

        // Verify if we already have data
        if (localStorage.getItem('erp_production_data')) {
            // Optional: Show a toast/banner that data exists
            console.log("Existing data found. User can proceed to dashboard directly without re-upload.");
        }

        const handleFile = (file) => {
            if (!file || !file.name.match(/\.(xlsx|xls)$/)) {
                alert('Please upload a valid Excel file (.xlsx or .xls)');
                return;
            }

            currentFile = file;

            // UI Updates
            fileNameEl.textContent = file.name;
            fileSizeEl.textContent = (file.size / (1024 * 1024)).toFixed(2) + ' MB';
            dropZone.style.display = 'none';
            fileInfo.style.display = 'block';
            pwdSection.style.display = 'block';
            processBtn.disabled = false;
            processBtn.classList.remove('opacity-50', 'cursor-not-allowed');
        };

        // Event Listeners
        dropZone.addEventListener('click', () => fileInput.click());

        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length) {
                handleFile(e.target.files[0]);
            }
        });

        // Drag & Drop
        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.classList.add('dragover');
        });

        ['dragleave', 'dragend'].forEach(evt => {
            dropZone.addEventListener(evt, () => {
                dropZone.classList.remove('dragover');
            });
        });

        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('dragover');
            if (e.dataTransfer.files.length) {
                let fileList = new DataTransfer();
                fileList.items.add(e.dataTransfer.files[0]);
                fileInput.files = fileList.files;
                handleFile(e.dataTransfer.files[0]);
            }
        });

        removeBtn.addEventListener('click', () => {
            currentFile = null;
            fileInput.value = '';
            dropZone.style.display = 'block';
            fileInfo.style.display = 'none';
            pwdSection.style.display = 'none';
            pwdInput.value = '';
            pwdError.classList.add('hidden');
            processBtn.disabled = true;
            processBtn.classList.add('opacity-50', 'cursor-not-allowed');
        });

        processBtn.addEventListener('click', () => {
            if (currentFile) {
                if (pwdInput.value === 'mepfan2026') {
                    pwdError.classList.add('hidden');
                    this.processExcel(currentFile);
                } else {
                    pwdError.classList.remove('hidden');
                }
            }
        });

        // Allow pressing Enter to submit password
        pwdInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !processBtn.disabled) {
                processBtn.click();
            }
        });
    },

    /**
     * Read the Uploaded Excel and Parse data using SheetJS
     */
    processExcel: function (file) {
        const overlay = document.getElementById('loading-overlay');
        overlay.style.display = 'flex';

        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });

                // Primary sheet we expect to have data is 'Entry Sheet' based on earlier inspection
                const targetSheetName = workbook.SheetNames.includes('Entry Sheet')
                    ? 'Entry Sheet'
                    : workbook.SheetNames[0];

                const worksheet = workbook.Sheets[targetSheetName];

                // Parse to JSON, use row 1 as headers
                const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

                // Clean and structure the data
                const structuredData = this.cleanERPData(rawJson);

                if (structuredData && structuredData.length > 0) {
                    // Save to local storage for immediate reading
                    localStorage.setItem('erp_production_data', JSON.stringify(structuredData));
                    localStorage.setItem('erp_last_upload', new Date().toISOString());

                    // Push to Firebase Realtime Database
                    if (window.FirebaseSync) {
                        try {
                            const overlayText = document.querySelector('#loading-overlay h3');
                            if (overlayText) overlayText.textContent = "Syncing with Database...";

                            // Wait for data to sync before redirecting
                            window.FirebaseSync.pushData(structuredData).then(() => {
                                setTimeout(() => {
                                    window.location.href = 'dashboard.html';
                                }, 400);
                            }).catch(err => {
                                console.error("Sync failed:", err);
                                alert("Data parsed but failed to sync to cloud. Continuing locally.");
                                setTimeout(() => window.location.href = 'dashboard.html', 400);
                            });
                        } catch (err) {
                            setTimeout(() => window.location.href = 'dashboard.html', 800);
                        }
                    } else {
                        // Fallback if generic local only
                        setTimeout(() => {
                            window.location.href = 'dashboard.html';
                        }, 800);
                    }
                } else {
                    throw new Error("Could not extract valid records from the Excel file.");
                }

            } catch (error) {
                console.error("Error processing Excel:", error);
                alert("Error processing file: " + error.message);
                overlay.style.display = 'none';
            }
        };

        reader.onerror = () => {
            alert("Error reading file");
            overlay.style.display = 'none';
        };

        // Give UI a moment to show loading layer before freezing main thread for parsing
        setTimeout(() => reader.readAsArrayBuffer(file), 50);
    },

    /**
     * Transform raw array-of-arrays into array-of-objects
     */
    cleanERPData: function (rawJson) {
        if (!rawJson || rawJson.length < 2) return [];

        // Find the index of our key columns from the header row (typically row 0 or 1)
        const headers = rawJson[0];

        // Find indices dynamically
        const idxTarget = headers.findIndex(h => h === this.headerMap.TARGET);
        const idxAchievement = headers.findIndex(h => h === this.headerMap.ACHIEVEMENT);
        const idxLoss = headers.findIndex(h => h === this.headerMap.LOSS);
        const idxItem = headers.findIndex(h => h === this.headerMap.ITEM_NAME);
        const idxMonth = headers.findIndex(h => h === this.headerMap.MONTH);
        const idxTypes = headers.findIndex(h => h === this.headerMap.TYPES);
        const idxDay = headers.findIndex(h => h === this.headerMap.DAY);
        const idxYear = headers.findIndex(h => h === this.headerMap.YEAR);

        let parsedRecords = [];

        // Start from row 1 (past headers)
        for (let i = 1; i < rawJson.length; i++) {
            const row = rawJson[i];

            // Skip empty rows or totally null rows
            if (!row || row.length === 0) continue;

            const month = row[idxMonth];
            // We only want rows that have an actual month string, AND an item. 
            // We avoid "Total Month" summary rows which the Excel file seems to have
            if (month && month !== "Total Month" && row[idxItem]) {

                let typeName = (row[idxTypes] || '').toLowerCase();
                let itemName = (row[idxItem] || '').toLowerCase();

                // ONLY process Ceiling Fans based on user request
                if (!(typeName.includes('ceiling') || itemName.includes('ceiling'))) {
                    continue; // Skip this row if it is not a ceiling fan
                }

                // Parse Excel Date Serial
                let dateStr = row[idxDay] || '';
                if (typeof dateStr === 'number') {
                    // Excel epoch starts at 1900, JS epoch at 1970
                    const epochDays = dateStr - 25569;
                    const dateObj = new Date(epochDays * 24 * 60 * 60 * 1000);
                    dateStr = dateObj.toISOString().split('T')[0];
                }

                parsedRecords.push({
                    date: dateStr,
                    day: row[idxDay],
                    year: row[idxYear] || 2026,
                    month: month,
                    item: row[idxItem],
                    target: Number(row[idxTarget]) || 0,
                    achievement: Number(row[idxAchievement]) || 0,
                    loss: Number(row[idxLoss]) || 0,
                    factory: 'Main Facility',
                    department: 'Ceiling Fan Unit'
                });
            }
        }

        return parsedRecords;
    },

    /**
     * Accurately categorize Ceiling, Exhaust, and Rechargeable fans into different Departments/Units
     */
    inferDepartment: function (itemName, typeName) {
        if (!itemName) return 'General';
        const name = itemName.toLowerCase();
        const type = (typeName || '').toLowerCase();

        if (name.includes('ceiling') || type.includes('ceiling')) return 'Ceiling Fan Unit';
        if (name.includes('exhaust') || type.includes('exhaust')) return 'Exhaust Fan Unit';
        if (name.includes('rechargeable') || type.includes('rechargeable')) return 'Rechargeable Fan Unit';
        if (name.includes('fan') || type.includes('fan')) return 'Other Fan Unit';

        return 'Other Products';
    }
};

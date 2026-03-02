const XLSX = require('xlsx');
const fs = require('fs');

try {
  const workbook = XLSX.readFile('2026 Yearly Factory Production Report (ERP Based) new.xlsx');
  console.log('Sheet Names:', workbook.SheetNames);
  
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  
  const json = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
  console.log(`\nFirst 5 rows of sheet "${firstSheetName}":`);
  console.log(JSON.stringify(json.slice(0, 5), null, 2));
} catch (error) {
  console.error('Error reading Excel file:', error.message);
}

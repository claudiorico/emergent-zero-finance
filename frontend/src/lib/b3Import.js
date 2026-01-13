import * as XLSX from 'xlsx';

export async function parseB3File(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
        
        const transactions = [];
        
        for (let i = 1; i < jsonData.length; i++) {
          const row = jsonData[i];
          
          if (!row || row.length < 6) continue;
          
          const [dateStr, operation, ticker, quantity, price, total] = row;
          
          if (!dateStr || !operation || !ticker) continue;
          
          const date = parseB3Date(dateStr);
          const type = operation.toLowerCase().includes('compra') ? 'buy' : 'sell';
          
          if (quantity && price) {
            transactions.push({
              date: date.toISOString(),
              type,
              ticker: String(ticker).toUpperCase(),
              quantity: parseFloat(quantity),
              price: parseFloat(price),
              total: parseFloat(total) || (parseFloat(quantity) * parseFloat(price))
            });
          }
        }
        
        resolve(transactions);
      } catch (error) {
        reject(new Error('Erro ao processar arquivo: ' + error.message));
      }
    };
    
    reader.onerror = () => {
      reject(new Error('Erro ao ler arquivo'));
    };
    
    reader.readAsArrayBuffer(file);
  });
}

function parseB3Date(dateStr) {
  if (!dateStr) return new Date();
  
  const parts = String(dateStr).split('/');
  if (parts.length === 3) {
    const [day, month, year] = parts;
    return new Date(year, month - 1, day);
  }
  
  return new Date();
}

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
        
        // Detectar tipo de arquivo pela primeira linha (headers)
        const headers = jsonData[0]?.map(h => String(h).toLowerCase().trim()) || [];
        
        let result;
        
        // Novo formato: arquivo de NEGOCIAÇÃO (negociacao-*.xlsx)
        // Headers: Data do Negócio, Tipo de Movimentação, Mercado, Prazo/Vencimento, Instituição, Código de Negociação, Quantidade, Preço, Valor
        if (headers.includes('data do negócio') && headers.includes('código de negociação')) {
          result = parseNegociacaoFileV2(jsonData, headers);
        }
        // Novo formato: arquivo de MOVIMENTAÇÃO (movimentacao-*.xlsx)
        // Headers: Entrada/Saída, Data, Movimentação, Produto, Instituição, Quantidade, Preço unitário, Valor da Operação
        else if (headers.includes('entrada/saída') && headers.includes('movimentação') && headers.includes('produto')) {
          result = parseMovimentacaoFileV2(jsonData, headers);
        }
        // Formato antigo de movimentação
        else if (headers.includes('entrada/saída') || headers.includes('movimentação')) {
          result = parseMovimentacaoFile(jsonData);
        } 
        // Formato antigo de negociação
        else if (headers.includes('tipo de movimentação') || headers.includes('código de negociação')) {
          result = parseNegociacaoFile(jsonData);
        } 
        // Formato legado (fallback)
        else {
          result = parseLegacyFormat(jsonData);
        }
        
        resolve(result);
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

// Parser para arquivo de NEGOCIAÇÃO - Novo formato (negociacao-*.xlsx)
// Headers: Data do Negócio, Tipo de Movimentação, Mercado, Prazo/Vencimento, Instituição, Código de Negociação, Quantidade, Preço, Valor
function parseNegociacaoFileV2(jsonData, headers) {
  const transactions = [];
  
  // Mapear índices das colunas
  const colIndex = {
    date: headers.indexOf('data do negócio'),
    tipo: headers.indexOf('tipo de movimentação'),
    mercado: headers.indexOf('mercado'),
    instituicao: headers.indexOf('instituição'),
    ticker: headers.indexOf('código de negociação'),
    quantidade: headers.indexOf('quantidade'),
    preco: headers.indexOf('preço'),
    valor: headers.indexOf('valor')
  };
  
  for (let i = 1; i < jsonData.length; i++) {
    const row = jsonData[i];
    if (!row || row.length < 7) continue;
    
    const dateStr = row[colIndex.date];
    const tipo = row[colIndex.tipo];
    const ticker = row[colIndex.ticker];
    const quantidade = row[colIndex.quantidade];
    const preco = row[colIndex.preco];
    const valor = row[colIndex.valor];
    
    if (!dateStr || !ticker) continue;
    
    const date = parseB3Date(dateStr);
    const tipoLower = String(tipo).toLowerCase();
    const type = tipoLower.includes('compra') ? 'buy' : 'sell';
    
    // Extrair apenas o código do ticker (remove 'F' do mercado fracionário e sufixos como 'L')
    let cleanTicker = String(ticker).replace(/F$/, '').replace(/L$/, '');
    
    // Validar quantidade e preço
    const qty = parseFloat(quantidade);
    const prc = parseFloat(preco);
    
    if (!isNaN(qty) && qty > 0 && !isNaN(prc) && prc > 0) {
      transactions.push({
        id: `txn_${Date.now()}_${i}`,
        date: date.toISOString(),
        type,
        ticker: cleanTicker.toUpperCase(),
        quantity: qty,
        price: prc,
        total: parseFloat(valor) || (qty * prc)
      });
    }
  }
  
  return { transactions, dividends: [] };
}

// Parser para arquivo de NEGOCIAÇÃO - Formato antigo
function parseNegociacaoFile(jsonData) {
  const transactions = [];
  
  for (let i = 1; i < jsonData.length; i++) {
    const row = jsonData[i];
    if (!row || row.length < 7) continue;
    
    const [dateStr, tipo, mercado, prazo, instituicao, ticker, quantidade, preco, valor] = row;
    
    if (!dateStr || !ticker) continue;
    
    const date = parseB3Date(dateStr);
    const tipoLower = String(tipo).toLowerCase();
    const type = tipoLower.includes('compra') ? 'buy' : 'sell';
    
    if (quantidade && preco) {
      // Extrair apenas o código do ticker (remove 'F' do mercado fracionário)
      const cleanTicker = String(ticker).replace(/F$/, '');
      
      transactions.push({
        id: `txn_${Date.now()}_${i}`,
        date: date.toISOString(),
        type,
        ticker: cleanTicker.toUpperCase(),
        quantity: parseFloat(quantidade),
        price: parseFloat(preco),
        total: parseFloat(valor) || (parseFloat(quantidade) * parseFloat(preco))
      });
    }
  }
  
  return { transactions, dividends: [] };
}

// Parser para arquivo de MOVIMENTAÇÃO - Novo formato (movimentacao-*.xlsx)
// Headers: Entrada/Saída, Data, Movimentação, Produto, Instituição, Quantidade, Preço unitário, Valor da Operação
function parseMovimentacaoFileV2(jsonData, headers) {
  const transactions = [];
  const dividends = [];
  
  // Mapear índices das colunas
  const colIndex = {
    entradaSaida: headers.indexOf('entrada/saída'),
    date: headers.indexOf('data'),
    movimentacao: headers.indexOf('movimentação'),
    produto: headers.indexOf('produto'),
    instituicao: headers.indexOf('instituição'),
    quantidade: headers.indexOf('quantidade'),
    precoUnitario: headers.indexOf('preço unitário'),
    valorOperacao: headers.indexOf('valor da operação')
  };
  
  for (let i = 1; i < jsonData.length; i++) {
    const row = jsonData[i];
    if (!row || row.length < 5) continue;
    
    const dateStr = row[colIndex.date];
    const movimentacao = row[colIndex.movimentacao];
    const produto = row[colIndex.produto];
    const quantidade = row[colIndex.quantidade];
    const precoUnitario = row[colIndex.precoUnitario];
    const valorOperacao = row[colIndex.valorOperacao];
    
    if (!dateStr || !produto) continue;
    
    const date = parseB3Date(dateStr);
    const movimentacaoLower = String(movimentacao).toLowerCase();
    
    // Extrair ticker do produto (formato: "TICKER - Nome da empresa" ou "TICKER11L - Nome")
    const tickerMatch = String(produto).match(/^([A-Z0-9]+)/i);
    let ticker = tickerMatch ? tickerMatch[1].toUpperCase() : null;
    
    if (!ticker) continue;
    
    // Limpar sufixos do ticker (L para lote, etc.)
    ticker = ticker.replace(/L$/, '');
    
    // Identificar tipo de movimentação
    // PROVENTOS: Rendimento, Dividendo, JCP, Juros
    if (movimentacaoLower.includes('dividendo')) {
      const val = parseNumericValue(valorOperacao);
      if (val > 0) {
        dividends.push({
          id: `div_${Date.now()}_${i}`,
          date: date.toISOString(),
          ticker,
          type: 'dividend',
          amount: val,
          description: `${movimentacao} - ${produto}`
        });
      }
    } 
    else if (movimentacaoLower.includes('juros sobre capital') || movimentacaoLower === 'jcp') {
      const val = parseNumericValue(valorOperacao);
      if (val > 0) {
        dividends.push({
          id: `div_${Date.now()}_${i}`,
          date: date.toISOString(),
          ticker,
          type: 'jcp',
          amount: val,
          description: `${movimentacao} - ${produto}`
        });
      }
    }
    else if (movimentacaoLower === 'rendimento') {
      const val = parseNumericValue(valorOperacao);
      if (val > 0) {
        dividends.push({
          id: `div_${Date.now()}_${i}`,
          date: date.toISOString(),
          ticker,
          type: 'rent', // Rendimento de FIIs
          amount: val,
          description: `${movimentacao} - ${produto}`
        });
      }
    }
    else if (movimentacaoLower === 'juros') {
      // Juros de títulos (Tesouro Direto, etc.)
      const val = parseNumericValue(valorOperacao);
      if (val > 0) {
        dividends.push({
          id: `div_${Date.now()}_${i}`,
          date: date.toISOString(),
          ticker,
          type: 'interest',
          amount: val,
          description: `${movimentacao} - ${produto}`
        });
      }
    }
    else if (movimentacaoLower === 'empréstimo') {
      // Aluguel de ações - ignorar linhas com quantidade e registrar apenas o valor
      const val = parseNumericValue(valorOperacao);
      if (val > 0) {
        dividends.push({
          id: `div_${Date.now()}_${i}`,
          date: date.toISOString(),
          ticker,
          type: 'loan', // Aluguel de ações
          amount: val,
          description: `Aluguel de ações - ${produto}`
        });
      }
    }
    // TRANSAÇÕES: Compra, Venda, Transferência - Liquidação
    else if (movimentacaoLower === 'compra') {
      const qty = parseNumericValue(quantidade);
      const prc = parseNumericValue(precoUnitario);
      const val = parseNumericValue(valorOperacao);
      
      if (qty > 0 && prc > 0) {
        transactions.push({
          id: `txn_${Date.now()}_${i}`,
          date: date.toISOString(),
          type: 'buy',
          ticker,
          quantity: qty,
          price: prc,
          total: val || (qty * prc)
        });
      }
    }
    else if (movimentacaoLower.includes('transferência - liquidação')) {
      // Liquidação de compra (usado em algumas corretoras)
      const qty = parseNumericValue(quantidade);
      const prc = parseNumericValue(precoUnitario);
      const val = parseNumericValue(valorOperacao);
      
      if (qty > 0 && prc > 0) {
        transactions.push({
          id: `txn_${Date.now()}_${i}`,
          date: date.toISOString(),
          type: 'buy', // Liquidação geralmente é de compra
          ticker,
          quantity: qty,
          price: prc,
          total: val || (qty * prc)
        });
      }
    }
    // OUTROS: Bonificação, Resgate, Atualização - podem gerar transações
    else if (movimentacaoLower === 'bonificação em ativos') {
      const qty = parseNumericValue(quantidade);
      if (qty > 0) {
        transactions.push({
          id: `txn_${Date.now()}_${i}`,
          date: date.toISOString(),
          type: 'bonus', // Bonificação (custo zero)
          ticker,
          quantity: qty,
          price: 0,
          total: 0
        });
      }
    }
    else if (movimentacaoLower === 'resgate') {
      // Resgate de cotas (fundos, ETFs de renda fixa)
      const qty = parseNumericValue(quantidade);
      const prc = parseNumericValue(precoUnitario);
      const val = parseNumericValue(valorOperacao);
      
      if (qty > 0) {
        transactions.push({
          id: `txn_${Date.now()}_${i}`,
          date: date.toISOString(),
          type: 'sell', // Resgate é uma venda
          ticker,
          quantity: qty,
          price: prc || (val / qty) || 0,
          total: val || (qty * prc)
        });
      }
    }
    // Ignorar: Transferência, Atualização, Reembolso (não afetam posição ou proventos)
  }
  
  return { transactions, dividends };
}

// Helper para converter valores numéricos (trata '-' e valores inválidos)
function parseNumericValue(value) {
  if (value === null || value === undefined || value === '-' || value === '') {
    return 0;
  }
  const num = parseFloat(value);
  return isNaN(num) ? 0 : num;
}

// Parser para arquivo de MOVIMENTAÇÃO - Formato antigo
function parseMovimentacaoFile(jsonData) {
  const transactions = [];
  const dividends = [];
  
  for (let i = 1; i < jsonData.length; i++) {
    const row = jsonData[i];
    if (!row || row.length < 5) continue;
    
    const [entradaSaida, dateStr, movimentacao, produto, instituicao, quantidade, precoUnitario, valorOperacao] = row;
    
    if (!dateStr || !produto) continue;
    
    const date = parseB3Date(dateStr);
    const movimentacaoLower = String(movimentacao).toLowerCase();
    
    // Extrair ticker do produto (formato: "PETR4 - Nome da empresa")
    const tickerMatch = String(produto).match(/^([A-Z0-9]+)/);
    const ticker = tickerMatch ? tickerMatch[1] : null;
    
    if (!ticker) continue;
    
    // Identificar tipo de movimentação
    if (movimentacaoLower.includes('dividendo') || 
        movimentacaoLower.includes('jcp') || 
        movimentacaoLower.includes('juros sobre capital') ||
        movimentacaoLower.includes('rendimento')) {
      
      const type = movimentacaoLower.includes('jcp') || movimentacaoLower.includes('juros sobre capital') 
        ? 'jcp' 
        : movimentacaoLower.includes('rendimento') ? 'rent' : 'dividend';
      
      dividends.push({
        id: `div_${Date.now()}_${i}`,
        date: date.toISOString(),
        ticker: ticker.toUpperCase(),
        type,
        amount: parseFloat(valorOperacao) || 0,
        description: movimentacao
      });
      
    } else if (movimentacaoLower.includes('compra') || movimentacaoLower.includes('venda')) {
      
      const type = movimentacaoLower.includes('compra') ? 'buy' : 'sell';
      
      if (quantidade && precoUnitario) {
        transactions.push({
          id: `txn_${Date.now()}_${i}`,
          date: date.toISOString(),
          type,
          ticker: ticker.toUpperCase(),
          quantity: parseFloat(quantidade),
          price: parseFloat(precoUnitario),
          total: parseFloat(valorOperacao) || (parseFloat(quantidade) * parseFloat(precoUnitario))
        });
      }
    }
  }
  
  return { transactions, dividends };
}

// Parser para formato legado (antigo)
function parseLegacyFormat(jsonData) {
  const transactions = [];
  const dividends = [];
  
  for (let i = 1; i < jsonData.length; i++) {
    const row = jsonData[i];
    if (!row || row.length < 6) continue;
    
    const [dateStr, operation, ticker, quantity, price, total] = row;
    
    if (!dateStr || !operation || !ticker) continue;
    
    const date = parseB3Date(dateStr);
    const operationLower = String(operation).toLowerCase();
    
    if (operationLower.includes('dividendo') || operationLower.includes('jcp') || 
        operationLower.includes('rendimento') || operationLower.includes('provento')) {
      dividends.push({
        id: `div_${Date.now()}_${i}`,
        date: date.toISOString(),
        ticker: String(ticker).toUpperCase(),
        type: operationLower.includes('jcp') ? 'jcp' : 'dividend',
        amount: parseFloat(total) || parseFloat(price) || 0,
        description: operation
      });
    } else if (operationLower.includes('compra') || operationLower.includes('venda')) {
      const type = operationLower.includes('compra') ? 'buy' : 'sell';
      
      if (quantity && price) {
        transactions.push({
          id: `txn_${Date.now()}_${i}`,
          date: date.toISOString(),
          type,
          ticker: String(ticker).toUpperCase(),
          quantity: parseFloat(quantity),
          price: parseFloat(price),
          total: parseFloat(total) || (parseFloat(quantity) * parseFloat(price))
        });
      }
    }
  }
  
  return { transactions, dividends };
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

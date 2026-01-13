export function calculateAssetMetrics(asset, transactions, dividends, currentPrice) {
  let quantity = 0;
  let totalInvested = 0;
  let totalCost = 0;

  // Calcular quantidade e investimento total
  transactions
    .filter(t => t.assetId === asset.id)
    .forEach(t => {
      if (t.type === 'buy') {
        quantity += t.quantity;
        totalInvested += t.quantity * t.price;
        totalCost += t.total || (t.quantity * t.price);
      } else if (t.type === 'sell') {
        const avgPrice = totalInvested / quantity;
        quantity -= t.quantity;
        totalInvested -= t.quantity * avgPrice;
        totalCost -= t.total || (t.quantity * t.price);
      }
    });

  // Calcular proventos totais
  const totalDividends = dividends
    .filter(d => d.assetId === asset.id)
    .reduce((sum, d) => sum + (d.amount || 0), 0);

  // Calcular valor de mercado
  const marketValue = quantity * (currentPrice || 0);

  // Calcular lucro/prejuízo
  const profit = (marketValue + totalDividends) - totalInvested;
  const profitPercent = totalInvested > 0 ? (profit / totalInvested) * 100 : 0;

  // Preço médio
  const avgPrice = quantity > 0 ? totalInvested / quantity : 0;

  return {
    quantity,
    totalInvested,
    marketValue,
    totalDividends,
    profit,
    profitPercent,
    avgPrice,
    currentPrice: currentPrice || 0
  };
}

export function formatCurrency(value, currency = 'BRL') {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: currency
  }).format(value || 0);
}

export function formatPercent(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'percent',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format((value || 0) / 100);
}

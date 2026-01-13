import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { usePrice } from '@/contexts/PriceContext';
import { BlurValue, formatCurrency } from '@/components/BlurValue';
import { ArrowUp, ArrowDown } from '@phosphor-icons/react';
import { toast } from 'sonner';

export default function BalancePage() {
  const { assets, transactions, addTransaction } = usePortfolio();
  const { fetchPrice } = usePrice();
  const [balanceData, setBalanceData] = useState([]);
  const [totalToInvest, setTotalToInvest] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    calculateBalance();
  }, [assets, transactions]);

  const calculateBalance = async () => {
    setLoading(true);
    const balanceArray = [];

    for (const asset of assets) {
      const assetTransactions = transactions.filter(t => t.assetId === asset.id);
      let quantity = 0;
      let totalCost = 0;

      assetTransactions.forEach(t => {
        if (t.type === 'buy') {
          quantity += t.quantity;
          totalCost += t.quantity * t.price;
        } else if (t.type === 'sell') {
          quantity -= t.quantity;
        }
      });

      try {
        const priceData = await fetchPrice(asset.ticker, asset.category === 'crypto' ? 'crypto' : 'stock');
        const currentPrice = priceData?.price || 0;
        const currentValue = quantity * currentPrice;
        const targetValue = 10000 * (asset.targetAllocation / 100);
        const difference = targetValue - currentValue;
        const quantityNeeded = difference / currentPrice;

        balanceArray.push({
          asset,
          currentPrice,
          quantity,
          currentValue,
          targetValue,
          difference,
          quantityNeeded,
          targetAllocation: asset.targetAllocation || 0
        });
      } catch (error) {
        console.error(`Error calculating balance for ${asset.ticker}:`, error);
      }
    }

    balanceArray.sort((a, b) => b.difference - a.difference);
    setBalanceData(balanceArray);
    setLoading(false);
  };

  const handleBuy = async (assetData) => {
    if (assetData.quantityNeeded <= 0) {
      toast.error('Este ativo já está balanceado ou sobrealocado');
      return;
    }

    await addTransaction({
      assetId: assetData.asset.id,
      type: 'buy',
      quantity: Math.ceil(assetData.quantityNeeded),
      price: assetData.currentPrice
    });

    toast.success(`Compra de ${assetData.asset.ticker} registrada!`);
    calculateBalance();
  };

  return (
    <div className="space-y-8" data-testid="balance-page">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
          Balanceamento Inteligente
        </h1>
        <p className="text-slate-500 dark:text-slate-400">
          Sugestões de compra e venda para rebalancear seu portfólio
        </p>
      </div>

      {loading ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-slate-500">Calculando balanceamento...</p>
          </CardContent>
        </Card>
      ) : balanceData.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-slate-500">Nenhum ativo com alocação definida</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle style={{ fontFamily: 'Manrope, sans-serif' }}>Sugestões de Balanceamento</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {balanceData.map((data, index) => (
                <div
                  key={index}
                  data-testid={`balance-row-${data.asset.ticker}`}
                  className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-lg"
                >
                  <div className="flex-1">
                    <div className="font-bold text-lg" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                      {data.asset.ticker}
                    </div>
                    <div className="text-sm text-slate-500">
                      Preço atual: <BlurValue value={formatCurrency(data.currentPrice)} />
                    </div>
                  </div>

                  <div className="text-center px-4">
                    <div className="text-sm text-slate-500">Alvo</div>
                    <div className="font-medium">
                      <BlurValue value={`${data.targetAllocation}%`} />
                    </div>
                  </div>

                  <div className="text-center px-4">
                    <div className="text-sm text-slate-500">Diferença</div>
                    <div className={`font-medium flex items-center gap-1 ${
                      data.difference > 0 ? 'text-emerald-600' : 'text-red-600'
                    }`}>
                      {data.difference > 0 ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
                      <BlurValue value={formatCurrency(Math.abs(data.difference))} />
                    </div>
                  </div>

                  <div className="text-right px-4">
                    <div className="text-sm text-slate-500">Quantidade</div>
                    <div className="font-medium">
                      <BlurValue value={Math.abs(Math.ceil(data.quantityNeeded)).toString()} />
                    </div>
                  </div>

                  <div>
                    {data.quantityNeeded > 0 ? (
                      <Button
                        onClick={() => handleBuy(data)}
                        size="sm"
                        data-testid={`buy-button-${data.asset.ticker}`}
                      >
                        Comprar
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled
                        data-testid={`sell-button-${data.asset.ticker}`}
                      >
                        Vender
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

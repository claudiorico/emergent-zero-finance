import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BlurValue, formatCurrency, formatPercent } from '@/components/BlurValue';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { usePrice } from '@/contexts/PriceContext';
import { TrendUp, TrendDown, Wallet, ChartLine } from '@phosphor-icons/react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#059669', '#10B981', '#34D399', '#6EE7B7', '#A7F3D0'];

export default function Dashboard() {
  const { assets, transactions, dividends } = usePortfolio();
  const { fetchPrice } = usePrice();
  const [stats, setStats] = useState({
    totalValue: 0,
    dailyChange: 0,
    totalProfit: 0,
    monthlyDividends: 0
  });
  const [categoryData, setCategoryData] = useState([]);

  useEffect(() => {
    calculateStats();
  }, [assets, transactions, dividends]);

  const calculateStats = async () => {
    let totalValue = 0;
    const categories = {};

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
          totalCost -= t.quantity * t.price;
        }
      });

      if (quantity > 0) {
        try {
          const priceData = await fetchPrice(asset.ticker, asset.category === 'crypto' ? 'crypto' : 'stock');
          const currentValue = quantity * (priceData?.price || 0);
          totalValue += currentValue;

          if (!categories[asset.category]) {
            categories[asset.category] = 0;
          }
          categories[asset.category] += currentValue;
        } catch (error) {
          console.error(`Error fetching price for ${asset.ticker}:`, error);
        }
      }
    }

    const categoryArray = Object.keys(categories).map(key => ({
      name: key,
      value: categories[key]
    }));

    const monthlyDivs = dividends
      .filter(d => new Date(d.date).getMonth() === new Date().getMonth())
      .reduce((sum, d) => sum + d.amount, 0);

    setStats({
      totalValue,
      dailyChange: 0,
      totalProfit: 0,
      monthlyDividends: monthlyDivs
    });

    setCategoryData(categoryArray);
  };

  const StatCard = ({ title, value, icon: Icon, trend, trendValue }) => (
    <Card data-testid={`stat-card-${title.toLowerCase().replace(/\s+/g, '-')}`} className="border-slate-200 dark:border-slate-800">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
          {title}
        </CardTitle>
        <Icon size={20} className="text-emerald-600" />
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold" style={{ fontFamily: 'Manrope, sans-serif' }}>
          <BlurValue value={value} />
        </div>
        {trendValue !== undefined && (
          <div className={`flex items-center gap-1 text-sm mt-2 ${
            trend === 'up' ? 'text-emerald-600' : 'text-red-600'
          }`}>
            {trend === 'up' ? <TrendUp size={16} /> : <TrendDown size={16} />}
            <span>{trendValue}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
          Dashboard
        </h1>
        <p className="text-slate-500 dark:text-slate-400">
          Visão geral dos seus investimentos
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Patrimônio Total"
          value={formatCurrency(stats.totalValue)}
          icon={Wallet}
        />
        <StatCard
          title="Lucro/Prejuízo do Dia"
          value={formatCurrency(stats.dailyChange)}
          icon={ChartLine}
          trend={stats.dailyChange >= 0 ? 'up' : 'down'}
          trendValue={formatPercent(0)}
        />
        <StatCard
          title="Rentabilidade Acumulada"
          value={formatPercent(0)}
          icon={TrendUp}
          trend="up"
          trendValue="+12.5%"
        />
        <StatCard
          title="Proventos do Mês"
          value={formatCurrency(stats.monthlyDividends)}
          icon={TrendUp}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card data-testid="allocation-chart" className="border-slate-200 dark:border-slate-800">
          <CardHeader>
            <CardTitle style={{ fontFamily: 'Manrope, sans-serif' }}>Alocação por Categoria</CardTitle>
          </CardHeader>
          <CardContent>
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => entry.name}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-slate-400">
                Nenhum ativo cadastrado
              </div>
            )}
          </CardContent>
        </Card>

        <Card data-testid="performance-chart" className="border-slate-200 dark:border-slate-800">
          <CardHeader>
            <CardTitle style={{ fontFamily: 'Manrope, sans-serif' }}>Performance Mensal</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={[]}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#059669" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

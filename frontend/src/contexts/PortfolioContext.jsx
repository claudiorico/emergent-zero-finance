import { createContext, useContext, useState, useEffect } from 'react';
import { storage } from '@/lib/storage';
import { useAuth } from './AuthContext';

const PortfolioContext = createContext(null);

export const usePortfolio = () => {
  const context = useContext(PortfolioContext);
  if (!context) throw new Error('usePortfolio must be used within PortfolioProvider');
  return context;
};

export const PortfolioProvider = ({ children }) => {
  const { storageReady } = useAuth();
  const [portfolios, setPortfolios] = useState([]);
  const [assets, setAssets] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [dividends, setDividends] = useState([]);
  const [assetHistory, setAssetHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (storageReady) {
      loadData();
    }
  }, [storageReady]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [p, a, t, d, h] = await Promise.all([
        storage.db.portfolios.toArray(),
        storage.db.assets.toArray(),
        storage.db.transactions.toArray(),
        storage.db.dividends.toArray(),
        storage.db.assetHistory.toArray()
      ]);
      setPortfolios(p);
      setAssets(a);
      setTransactions(t);
      setDividends(d);
      setAssetHistory(h);
    } catch (error) {
      console.error('Error loading data:', error);
    }
    setLoading(false);
  };

  const addPortfolio = async (portfolio) => {
    const id = await storage.db.portfolios.add({
      ...portfolio,
      createdAt: new Date().toISOString()
    });
    await loadData();
    return id;
  };

  const addAsset = async (asset) => {
    const id = await storage.db.assets.add(asset);
    await loadData();
    return id;
  };

  const addTransaction = async (transaction) => {
    const id = await storage.db.transactions.add({
      ...transaction,
      // Preserva a data original se existir, senão usa a data atual
      date: transaction.date || new Date().toISOString(),
      createdAt: new Date().toISOString()
    });
    await loadData();
    return id;
  };

  const addDividend = async (dividend) => {
    const id = await storage.db.dividends.add({
      ...dividend,
      // Preserva a data original se existir, senão usa a data atual
      date: dividend.date || new Date().toISOString(),
      createdAt: new Date().toISOString()
    });
    await loadData();
    return id;
  };

  const updateAsset = async (id, updates) => {
    await storage.db.assets.update(id, updates);
    await loadData();
  };

  const deleteAsset = async (id) => {
    // Buscar ativo, transações e dividendos antes de deletar
    const asset = await storage.db.assets.get(id);
    const assetTransactions = transactions.filter(t => t.assetId === id);
    const assetDividends = dividends.filter(d => d.assetId === id);
    
    // Calcular métricas para histórico
    let totalInvested = 0;
    let quantity = 0;
    
    assetTransactions.forEach(t => {
      if (t.type === 'buy') {
        quantity += t.quantity;
        totalInvested += t.quantity * t.price;
      } else if (t.type === 'sell') {
        quantity -= t.quantity;
      }
    });
    
    const totalDividends = assetDividends.reduce((sum, d) => sum + (d.amount || 0), 0);
    
    // Salvar no histórico
    await storage.db.assetHistory.add({
      ...asset,
      deletedAt: new Date().toISOString(),
      quantity,
      totalInvested,
      totalDividends,
      transactions: assetTransactions,
      dividends: assetDividends
    });
    
    // Deletar ativo
    await storage.db.assets.delete(id);
    await loadData();
  };

  const value = {
    portfolios,
    assets,
    transactions,
    dividends,
    assetHistory,
    loading,
    addPortfolio,
    addAsset,
    addTransaction,
    addDividend,
    updateAsset,
    deleteAsset,
    loadData
  };

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
};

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
      date: new Date().toISOString()
    });
    await loadData();
    return id;
  };

  const addDividend = async (dividend) => {
    const id = await storage.db.dividends.add({
      ...dividend,
      date: new Date().toISOString()
    });
    await loadData();
    return id;
  };

  const updateAsset = async (id, updates) => {
    await storage.db.assets.update(id, updates);
    await loadData();
  };

  const deleteAsset = async (id) => {
    await storage.db.assets.delete(id);
    await loadData();
  };

  const value = {
    portfolios,
    assets,
    transactions,
    dividends,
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

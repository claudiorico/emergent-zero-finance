import { createContext, useContext, useState } from 'react';
import axios from 'axios';

const PriceContext = createContext(null);
const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export const usePrice = () => {
  const context = useContext(PriceContext);
  if (!context) throw new Error('usePrice must be used within PriceProvider');
  return context;
};

export const PriceProvider = ({ children }) => {
  const [priceCache, setPriceCache] = useState({});
  const [loading, setLoading] = useState(false);

  const fetchPrice = async (ticker, type = 'stock') => {
    if (priceCache[ticker] && Date.now() - priceCache[ticker].timestamp < 60000) {
      return priceCache[ticker].data;
    }

    setLoading(true);
    try {
      const endpoint = type === 'crypto' 
        ? `${API_URL}/prices/crypto/${ticker}`
        : `${API_URL}/prices/quote/${ticker}`;
      
      const response = await axios.get(endpoint);
      const data = response.data;
      
      setPriceCache(prev => ({
        ...prev,
        [ticker]: { data, timestamp: Date.now() }
      }));
      
      return data;
    } catch (error) {
      console.error(`Error fetching price for ${ticker}:`, error);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const fetchMultiplePrices = async (tickers) => {
    const promises = tickers.map(({ ticker, type }) => fetchPrice(ticker, type));
    return await Promise.all(promises);
  };

  const value = {
    priceCache,
    loading,
    fetchPrice,
    fetchMultiplePrices
  };

  return <PriceContext.Provider value={value}>{children}</PriceContext.Provider>;
};

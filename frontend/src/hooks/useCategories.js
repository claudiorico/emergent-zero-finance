import { useState, useEffect } from 'react';
import { storage } from '@/lib/storage';

const DEFAULT_CATEGORIES = [
  { value: 'variable_income', label: 'Renda Variável', isDefault: true },
  { value: 'fiis', label: 'Fundos Imobiliários', isDefault: true },
  { value: 'funds', label: 'Fundos de Investimento', isDefault: true },
  { value: 'fixed_income', label: 'Renda Fixa', isDefault: true },
  { value: 'etfs', label: 'ETFs', isDefault: true },
  { value: 'crypto', label: 'Criptoativos', isDefault: true },
  { value: 'international', label: 'Internacional', isDefault: true },
];

export function useCategories() {
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const customCats = await storage.db.settings.get('customCategories');
      if (customCats && customCats.value) {
        setCategories([...DEFAULT_CATEGORIES, ...customCats.value]);
      }
    } catch (error) {
      console.error('Error loading categories:', error);
    }
    setLoading(false);
  };

  const refreshCategories = () => {
    loadCategories();
  };

  return { categories, loading, refreshCategories };
}

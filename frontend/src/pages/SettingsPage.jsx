import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTheme } from '@/contexts/ThemeContext';
import { storage } from '@/lib/storage';
import { Plus, Trash, Tag } from '@phosphor-icons/react';
import { toast } from 'sonner';

const DEFAULT_CATEGORIES = [
  { value: 'variable_income', label: 'Renda Variável', isDefault: true },
  { value: 'fiis', label: 'Fundos Imobiliários', isDefault: true },
  { value: 'funds', label: 'Fundos de Investimento', isDefault: true },
  { value: 'fixed_income', label: 'Renda Fixa', isDefault: true },
  { value: 'etfs', label: 'ETFs', isDefault: true },
  { value: 'crypto', label: 'Criptoativos', isDefault: true },
  { value: 'international', label: 'Internacional', isDefault: true },
];

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [customCategories, setCustomCategories] = useState([]);
  const [newCategory, setNewCategory] = useState({ label: '', value: '' });

  useEffect(() => {
    loadCustomCategories();
  }, []);

  const loadCustomCategories = async () => {
    try {
      const categories = await storage.db.settings.get('customCategories');
      if (categories && categories.value) {
        setCustomCategories(categories.value);
      }
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  };

  const handleAddCategory = async () => {
    if (!newCategory.label.trim()) {
      toast.error('Digite o nome da categoria');
      return;
    }

    const categoryValue = newCategory.label
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_');

    const category = {
      value: categoryValue,
      label: newCategory.label,
      isDefault: false
    };

    const updated = [...customCategories, category];
    setCustomCategories(updated);
    
    await storage.db.settings.put({
      key: 'customCategories',
      value: updated
    });

    setNewCategory({ label: '', value: '' });
    toast.success('Categoria criada com sucesso!');
  };

  const handleDeleteCategory = async (categoryValue) => {
    const updated = customCategories.filter(c => c.value !== categoryValue);
    setCustomCategories(updated);
    
    await storage.db.settings.put({
      key: 'customCategories',
      value: updated
    });

    toast.success('Categoria removida!');
  };

  const allCategories = [...DEFAULT_CATEGORIES, ...customCategories];

  return (
    <div className="space-y-8" data-testid="settings-page">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
          Configurações
        </h1>
        <p className="text-slate-500 dark:text-slate-400">
          Personalize sua experiência
        </p>
      </div>

      <Card className="border-slate-200 dark:border-slate-800">
        <CardHeader>
          <CardTitle>Aparência</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Tema</label>
            <div className="flex gap-3">
              <Button
                variant={theme === 'light' ? 'default' : 'outline'}
                onClick={() => setTheme('light')}
                data-testid="theme-light-button"
              >
                Claro
              </Button>
              <Button
                variant={theme === 'dark' ? 'default' : 'outline'}
                onClick={() => setTheme('dark')}
                data-testid="theme-dark-button"
              >
                Escuro
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-slate-200 dark:border-slate-800">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Tag size={24} className="text-emerald-600" />
            <CardTitle>Gerenciar Categorias</CardTitle>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            Crie categorias personalizadas para organizar suas carteiras
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Categorias Padrão */}
          <div>
            <h3 className="text-sm font-semibold mb-3 text-slate-700 dark:text-slate-300">
              Categorias Padrão
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {DEFAULT_CATEGORIES.map(category => (
                <div
                  key={category.value}
                  className="flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-lg"
                  data-testid={`default-category-${category.value}`}
                >
                  <Tag size={16} className="text-emerald-600" />
                  <span className="text-sm font-medium">{category.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Categorias Customizadas */}
          <div>
            <h3 className="text-sm font-semibold mb-3 text-slate-700 dark:text-slate-300">
              Categorias Personalizadas
            </h3>
            
            {customCategories.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                Nenhuma categoria personalizada criada
              </p>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
                {customCategories.map(category => (
                  <div
                    key={category.value}
                    className="flex items-center justify-between gap-2 px-3 py-2 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg"
                    data-testid={`custom-category-${category.value}`}
                  >
                    <div className="flex items-center gap-2">
                      <Tag size={16} className="text-emerald-600" />
                      <span className="text-sm font-medium">{category.label}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteCategory(category.value)}
                      data-testid={`delete-category-${category.value}`}
                      className="h-6 w-6 p-0"
                    >
                      <Trash size={14} className="text-red-500" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {/* Adicionar Nova Categoria */}
            <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Nome da nova categoria"
                  value={newCategory.label}
                  onChange={(e) => setNewCategory({ ...newCategory, label: e.target.value })}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddCategory()}
                  data-testid="new-category-input"
                  className="flex-1"
                />
                <Button
                  onClick={handleAddCategory}
                  data-testid="add-category-button"
                >
                  <Plus size={20} className="mr-2" />
                  Adicionar
                </Button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                Exemplo: Previdência Privada, Tesouro Direto, Ações Growth, etc.
              </p>
            </div>
          </div>

          {/* Resumo */}
          <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-400">Total de categorias disponíveis:</span>
              <span className="font-semibold text-emerald-600">{allCategories.length}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

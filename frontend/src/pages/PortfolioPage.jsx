import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { usePrice } from '@/contexts/PriceContext';
import { useCategories } from '@/hooks/useCategories';
import { storage } from '@/lib/storage';
import { BlurValue, formatCurrency, formatPercent } from '@/components/BlurValue';
import { Plus, Trash, Pencil } from '@phosphor-icons/react';
import { toast } from 'sonner';

export default function PortfolioPage() {
  const { portfolios, assets, addPortfolio, addAsset, deleteAsset, updateAsset, loadData, loading } = usePortfolio();
  const { fetchPrice } = usePrice();
  const { categories } = useCategories();
  const [showNewPortfolio, setShowNewPortfolio] = useState(false);
  const [showNewAsset, setShowNewAsset] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [editingAssetId, setEditingAssetId] = useState(null);
  const [editAllocation, setEditAllocation] = useState(0);
  const [editingPortfolio, setEditingPortfolio] = useState(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showEditPortfolioDialog, setShowEditPortfolioDialog] = useState(false);
  const [newPortfolio, setNewPortfolio] = useState({ name: '', category: '', targetAllocation: 0 });
  const [newAsset, setNewAsset] = useState({
    portfolioId: '',
    ticker: '',
    name: '',
    targetAllocation: 0,
    entryPrice: 0,
    ceilingPrice: 0,
    rentalStartDate: '',
    rentalEndDate: ''
  });
  const [searchingTicker, setSearchingTicker] = useState(false);
  const [assetMetrics, setAssetMetrics] = useState({});

  const handleAddPortfolio = async () => {
    if (!newPortfolio.name.trim() || !newPortfolio.category) {
      toast.error('Preencha nome e categoria da carteira');
      return;
    }
    
    // Validar alocação total
    const currentTotal = portfolios.reduce((sum, p) => sum + (p.targetAllocation || 0), 0);
    const newTotal = currentTotal + (newPortfolio.targetAllocation || 0);
    
    if (newTotal > 100) {
      toast.error(`Alocação total ficaria em ${newTotal.toFixed(1)}%. Máximo permitido: 100%`);
      return;
    }
    
    await addPortfolio(newPortfolio);
    setNewPortfolio({ name: '', category: '', targetAllocation: 0 });
    setShowNewPortfolio(false);
    toast.success('Carteira criada com sucesso!');
  };

  const handleEditPortfolio = (portfolio) => {
    setEditingPortfolio(portfolio);
    setShowEditPortfolioDialog(true);
  };

  const handleSavePortfolioEdit = async () => {
    // Validar alocação (excluindo a carteira atual)
    const otherPortfoliosTotal = portfolios
      .filter(p => p.id !== editingPortfolio.id)
      .reduce((sum, p) => sum + (p.targetAllocation || 0), 0);
    
    const newTotal = otherPortfoliosTotal + (editingPortfolio.targetAllocation || 0);
    
    if (newTotal > 100) {
      toast.error(`Alocação total ficaria em ${newTotal.toFixed(1)}%. Máximo permitido: 100%`);
      return;
    }
    
    await storage.db.portfolios.update(editingPortfolio.id, editingPortfolio);
    await loadData();
    setShowEditPortfolioDialog(false);
    setEditingPortfolio(null);
    toast.success('Carteira atualizada!');
  };

  const searchTickerInfo = async (ticker) => {
    if (!ticker || ticker.length < 4) return;
    
    setSearchingTicker(true);
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/assets/info/${ticker}`);
      if (response.ok) {
        const data = await response.json();
        setNewAsset(prev => ({ ...prev, name: data.name }));
        toast.success(`Ativo encontrado: ${data.name}`);
      } else {
        toast.error('Ativo não encontrado. Digite o nome manualmente.');
      }
    } catch (error) {
      console.error('Error searching ticker:', error);
      toast.error('Erro ao buscar ativo. Digite o nome manualmente.');
    }
    setSearchingTicker(false);
  };

  const handleAddAsset = async () => {
    if (!newAsset.ticker || !newAsset.portfolioId) {
      toast.error('Preencha ticker e selecione uma carteira');
      return;
    }
    
    try {
      await addAsset(newAsset);
      setNewAsset({ 
        portfolioId: '', 
        ticker: '', 
        name: '', 
        targetAllocation: 0,
        entryPrice: 0,
        ceilingPrice: 0,
        rentalStartDate: '',
        rentalEndDate: ''
      });
      setShowNewAsset(false);
      toast.success('Ativo adicionado com sucesso!');
    } catch (error) {
      console.error('Error adding asset:', error);
      toast.error('Erro ao adicionar ativo: ' + error.message);
    }
  };

  const handleEditAsset = (asset) => {
    setEditingAsset(asset);
    setShowEditDialog(true);
  };

  const handleSaveEdit = async () => {
    await updateAsset(editingAsset.id, editingAsset);
    setShowEditDialog(false);
    setEditingAsset(null);
    toast.success('Ativo atualizado!');
  };

  const handleUpdateAllocation = async (assetId, newAllocation) => {
    await updateAsset(assetId, { targetAllocation: newAllocation });
    toast.success('Alocação atualizada!');
  };

  const handleDeleteAsset = async (id) => {
    if (confirm('Deseja realmente excluir este ativo?')) {
      await deleteAsset(id);
      toast.success('Ativo excluído com sucesso!');
    }
  };

  const totalPortfolioAllocation = (portfolios || []).reduce((sum, p) => sum + (p.targetAllocation || 0), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-slate-500">Carregando portfólio...</div>
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="portfolio-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Portfólio
          </h1>
          <p className="text-slate-500 dark:text-slate-400">
            Gerencie suas carteiras e ativos
          </p>
        </div>
        <div className="flex gap-3">
          <div className="flex flex-col items-end mr-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">Total Alocado</span>
            <span className={`text-2xl font-bold ${
              totalPortfolioAllocation > 100 ? 'text-red-600' : 
              totalPortfolioAllocation === 100 ? 'text-emerald-600' : 
              'text-amber-600'
            }`}>
              <BlurValue value={formatPercent(totalPortfolioAllocation)} />
            </span>
            {totalPortfolioAllocation > 100 && (
              <span className="text-xs text-red-600">Excede 100%!</span>
            )}
            {totalPortfolioAllocation < 100 && totalPortfolioAllocation > 0 && (
              <span className="text-xs text-amber-600">Falta alocar {(100 - totalPortfolioAllocation).toFixed(1)}%</span>
            )}
          </div>
          <Dialog open={showNewPortfolio} onOpenChange={setShowNewPortfolio}>
            <DialogTrigger asChild>
              <Button data-testid="add-portfolio-button">
                <Plus size={20} className="mr-2" />
                Nova Carteira
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nova Carteira</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Nome da Carteira</label>
                  <Input
                    value={newPortfolio.name}
                    onChange={(e) => setNewPortfolio({ ...newPortfolio, name: e.target.value })}
                    placeholder="Ex: Ações Brasil"
                    data-testid="portfolio-name-input"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Categoria</label>
                  <Select value={newPortfolio.category} onValueChange={(v) => setNewPortfolio({ ...newPortfolio, category: v })}>
                    <SelectTrigger data-testid="portfolio-category-select">
                      <SelectValue placeholder="Selecione uma categoria" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(c => (
                        <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium">Alocação no Portfólio Total (%)</label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={newPortfolio.targetAllocation}
                    onChange={(e) => setNewPortfolio({ ...newPortfolio, targetAllocation: parseFloat(e.target.value) || 0 })}
                    placeholder="Ex: 30"
                    data-testid="portfolio-allocation-input"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Quanto do seu portfólio total será alocado nesta carteira
                  </p>
                </div>
                <Button onClick={handleAddPortfolio} className="w-full" data-testid="create-portfolio-button">
                  Criar Carteira
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={showNewAsset} onOpenChange={setShowNewAsset}>
            <DialogTrigger asChild>
              <Button variant="outline" data-testid="add-asset-button">
                <Plus size={20} className="mr-2" />
                Novo Ativo
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Novo Ativo</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Carteira</label>
                  <Select value={newAsset.portfolioId} onValueChange={(v) => setNewAsset({ ...newAsset, portfolioId: v })}>
                    <SelectTrigger data-testid="asset-portfolio-select">
                      <SelectValue placeholder="Selecione uma carteira" />
                    </SelectTrigger>
                    <SelectContent>
                      {portfolios.map(p => (
                        <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium">Ticker</label>
                  <div className="flex gap-2">
                    <Input
                      value={newAsset.ticker}
                      onChange={(e) => setNewAsset({ ...newAsset, ticker: e.target.value.toUpperCase() })}
                      onBlur={(e) => searchTickerInfo(e.target.value)}
                      placeholder="Ex: PETR4"
                      data-testid="asset-ticker-input"
                      className="flex-1"
                    />
                    {searchingTicker && <div className="text-sm text-slate-500">Buscando...</div>}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Digite o ticker e aguarde a busca automática</p>
                </div>
                <div>
                  <label className="text-sm font-medium">Nome</label>
                  <Input
                    value={newAsset.name}
                    onChange={(e) => setNewAsset({ ...newAsset, name: e.target.value })}
                    placeholder="Será preenchido automaticamente"
                    data-testid="asset-name-input"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Alocação Alvo (%)</label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={newAsset.targetAllocation}
                    onChange={(e) => setNewAsset({ ...newAsset, targetAllocation: parseFloat(e.target.value) || 0 })}
                    data-testid="asset-allocation-input"
                  />
                </div>
                
                <div className="border-t pt-4">
                  <h4 className="text-sm font-semibold mb-3 text-slate-700 dark:text-slate-300">Informações Adicionais (opcional)</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Preço de Entrada</label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="R$ 0,00"
                        value={newAsset.entryPrice}
                        onChange={(e) => setNewAsset({ ...newAsset, entryPrice: parseFloat(e.target.value) || 0 })}
                        data-testid="asset-entry-price-input"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Preço Teto</label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="R$ 0,00"
                        value={newAsset.ceilingPrice}
                        onChange={(e) => setNewAsset({ ...newAsset, ceilingPrice: parseFloat(e.target.value) || 0 })}
                        data-testid="asset-ceiling-price-input"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Data Início Locação</label>
                      <Input
                        type="date"
                        value={newAsset.rentalStartDate}
                        onChange={(e) => setNewAsset({ ...newAsset, rentalStartDate: e.target.value })}
                        data-testid="asset-rental-start-input"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Data Fim Locação</label>
                      <Input
                        type="date"
                        value={newAsset.rentalEndDate}
                        onChange={(e) => setNewAsset({ ...newAsset, rentalEndDate: e.target.value })}
                        data-testid="asset-rental-end-input"
                      />
                    </div>
                  </div>
                </div>
                
                <Button onClick={handleAddAsset} className="w-full" data-testid="create-asset-button">
                  Adicionar Ativo
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Dialog de Edição de Ativo */}
          <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Editar Ativo</DialogTitle>
              </DialogHeader>
              {editingAsset && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium">Ticker</label>
                      <Input value={editingAsset.ticker} disabled className="bg-slate-100" />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Nome</label>
                      <Input
                        value={editingAsset.name}
                        onChange={(e) => setEditingAsset({ ...editingAsset, name: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium">Alocação Alvo (%)</label>
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={editingAsset.targetAllocation}
                      onChange={(e) => setEditingAsset({ ...editingAsset, targetAllocation: parseFloat(e.target.value) || 0 })}
                    />
                  </div>

                  <div className="border-t pt-4">
                    <h4 className="text-sm font-semibold mb-3">Informações Adicionais</h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium">Preço de Entrada</label>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={editingAsset.entryPrice || 0}
                          onChange={(e) => setEditingAsset({ ...editingAsset, entryPrice: parseFloat(e.target.value) || 0 })}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium">Preço Teto</label>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={editingAsset.ceilingPrice || 0}
                          onChange={(e) => setEditingAsset({ ...editingAsset, ceilingPrice: parseFloat(e.target.value) || 0 })}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium">Data Início Locação</label>
                        <Input
                          type="date"
                          value={editingAsset.rentalStartDate || ''}
                          onChange={(e) => setEditingAsset({ ...editingAsset, rentalStartDate: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium">Data Fim Locação</label>
                        <Input
                          type="date"
                          value={editingAsset.rentalEndDate || ''}
                          onChange={(e) => setEditingAsset({ ...editingAsset, rentalEndDate: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button onClick={handleSaveEdit} className="flex-1">
                      Salvar Alterações
                    </Button>
                    <Button variant="outline" onClick={() => setShowEditDialog(false)} className="flex-1">
                      Cancelar
                    </Button>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>

          {/* Dialog de Edição de Carteira */}
          <Dialog open={showEditPortfolioDialog} onOpenChange={setShowEditPortfolioDialog}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Editar Carteira</DialogTitle>
              </DialogHeader>
              {editingPortfolio && (
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Nome da Carteira</label>
                    <Input
                      value={editingPortfolio.name}
                      onChange={(e) => setEditingPortfolio({ ...editingPortfolio, name: e.target.value })}
                      data-testid="edit-portfolio-name-input"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Categoria</label>
                    <Select 
                      value={editingPortfolio.category} 
                      onValueChange={(v) => setEditingPortfolio({ ...editingPortfolio, category: v })}
                    >
                      <SelectTrigger data-testid="edit-portfolio-category-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map(c => (
                          <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Alocação no Portfólio Total (%)</label>
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={editingPortfolio.targetAllocation || 0}
                      onChange={(e) => setEditingPortfolio({ ...editingPortfolio, targetAllocation: parseFloat(e.target.value) || 0 })}
                      data-testid="edit-portfolio-allocation-input"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Total atual alocado (sem esta carteira): {((portfolios || []).find(p => p.id === editingPortfolio.id)?.targetAllocation || 0) > 0 ? (totalPortfolioAllocation - ((portfolios || []).find(p => p.id === editingPortfolio.id)?.targetAllocation || 0)).toFixed(1) : totalPortfolioAllocation.toFixed(1)}%
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={handleSavePortfolioEdit} className="flex-1">
                      Salvar Alterações
                    </Button>
                    <Button variant="outline" onClick={() => setShowEditPortfolioDialog(false)} className="flex-1">
                      Cancelar
                    </Button>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>


        </div>
      </div>

      {portfolios.length === 0 ? (
        <Card className="border-slate-200 dark:border-slate-800">
          <CardContent className="py-12 text-center">
            <p className="text-slate-500 dark:text-slate-400">
              Nenhuma carteira cadastrada. Crie sua primeira carteira para começar!
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {portfolios.map(portfolio => {
            const portfolioAssets = assets.filter(a => String(a.portfolioId) === String(portfolio.id));
            const totalAllocation = portfolioAssets.reduce((sum, a) => sum + (a.targetAllocation || 0), 0);

            return (
              <Card key={portfolio.id} data-testid={`portfolio-card-${portfolio.id}`} className="border-slate-200 dark:border-slate-800">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <CardTitle style={{ fontFamily: 'Manrope, sans-serif' }}>{portfolio.name}</CardTitle>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditPortfolio(portfolio)}
                          data-testid={`edit-portfolio-${portfolio.id}`}
                          className="h-6 w-6 p-0"
                        >
                          <Pencil size={14} className="text-slate-500" />
                        </Button>
                      </div>
                      <p className="text-sm text-slate-500 mt-1">
                        Categoria: {categories.find(c => c.value === portfolio.category)?.label || 'Não definida'}
                      </p>
                      <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-full">
                        <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                          Alocação no Portfólio:
                        </span>
                        <span className="text-sm font-bold text-emerald-600">
                          <BlurValue value={formatPercent(portfolio.targetAllocation || 0)} />
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500">Ativos na carteira</p>
                      <p className="text-2xl font-bold text-slate-700 dark:text-slate-300">
                        <BlurValue value={formatPercent(totalAllocation)} />
                      </p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {portfolioAssets.length === 0 ? (
                    <p className="text-sm text-slate-500">Nenhum ativo nesta carteira</p>
                  ) : (
                    <div className="space-y-3">
                      {portfolioAssets.map(asset => (
                        <div
                          key={asset.id}
                          data-testid={`asset-row-${asset.ticker}`}
                          className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-lg"
                        >
                          <div className="flex-1">
                            <div className="font-medium" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                              {asset.ticker}
                            </div>
                            <div className="text-sm text-slate-500">
                              {asset.name || 'Nome não disponível'}
                            </div>
                          </div>
                          <div className="text-right mr-4">
                            {editingAssetId === asset.id ? (
                              <div className="flex items-center gap-2">
                                <Input
                                  type="number"
                                  min="0"
                                  max="100"
                                  step="0.1"
                                  value={editAllocation}
                                  onChange={(e) => setEditAllocation(parseFloat(e.target.value) || 0)}
                                  className="w-20"
                                  data-testid={`edit-allocation-${asset.ticker}`}
                                />
                                <Button
                                  size="sm"
                                  onClick={() => handleUpdateAllocation(asset.id, editAllocation)}
                                  data-testid={`save-allocation-${asset.ticker}`}
                                >
                                  Salvar
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setEditingAssetId(null)}
                                >
                                  Cancelar
                                </Button>
                              </div>
                            ) : (
                              <div
                                className="cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 p-2 rounded"
                                onClick={() => {
                                  setEditingAssetId(asset.id);
                                  setEditAllocation(asset.targetAllocation || 0);
                                }}
                                data-testid={`allocation-${asset.ticker}`}
                              >
                                <div className="font-medium">
                                  <BlurValue value={formatPercent(asset.targetAllocation || 0)} />
                                </div>
                                <div className="text-xs text-slate-400">Clique para editar</div>
                              </div>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteAsset(asset.id)}
                            data-testid={`delete-asset-${asset.ticker}`}
                          >
                            <Trash size={16} className="text-red-500" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

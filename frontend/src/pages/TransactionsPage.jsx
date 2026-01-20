import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UploadSimple, FileXls, Trash, Warning, CheckCircle, Plus } from '@phosphor-icons/react';
import { parseB3File } from '@/lib/b3Import';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { toast } from 'sonner';

export default function TransactionsPage() {
  const { 
    addTransaction, 
    addDividend, 
    addAsset,
    addPortfolio,
    transactions, 
    dividends, 
    assets, 
    portfolios 
  } = usePortfolio();
  
  const [importing, setImporting] = useState(false);
  const [previewTransactions, setPreviewTransactions] = useState([]);
  const [previewDividends, setPreviewDividends] = useState([]);
  const [selectedPortfolioId, setSelectedPortfolioId] = useState('');
  const [newPortfolioName, setNewPortfolioName] = useState('');
  const [showNewPortfolioInput, setShowNewPortfolioInput] = useState(false);

  // Mapear tickers existentes para seus assetIds
  const tickerToAssetMap = useMemo(() => {
    const map = {};
    assets.forEach(asset => {
      map[asset.ticker?.toUpperCase()] = asset;
    });
    return map;
  }, [assets]);

  // Analisar quais tickers são novos e quais já existem
  const tickerAnalysis = useMemo(() => {
    const allTickers = new Set();
    previewTransactions.forEach(t => allTickers.add(t.ticker?.toUpperCase()));
    previewDividends.forEach(d => allTickers.add(d.ticker?.toUpperCase()));
    
    const existing = [];
    const newTickers = [];
    
    allTickers.forEach(ticker => {
      if (ticker) {
        if (tickerToAssetMap[ticker]) {
          existing.push({ ticker, asset: tickerToAssetMap[ticker] });
        } else {
          newTickers.push(ticker);
        }
      }
    });
    
    return { existing, newTickers };
  }, [previewTransactions, previewDividends, tickerToAssetMap]);

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      const { transactions: txns, dividends: divs } = await parseB3File(file);
      setPreviewTransactions(txns);
      setPreviewDividends(divs);
      setSelectedPortfolioId('');
      setNewPortfolioName('');
      setShowNewPortfolioInput(false);
      toast.success(`${txns.length} transações e ${divs.length} proventos encontrados`);
    } catch (error) {
      toast.error('Erro ao processar arquivo: ' + error.message);
    }
    setImporting(false);
    // Reset file input
    event.target.value = '';
  };

  const handleRemoveTransaction = (id) => {
    setPreviewTransactions(prev => prev.filter(t => t.id !== id));
  };

  const handleRemoveDividend = (id) => {
    setPreviewDividends(prev => prev.filter(d => d.id !== id));
  };

  const handleCreatePortfolio = async () => {
    if (!newPortfolioName.trim()) {
      toast.error('Digite um nome para a carteira');
      return;
    }
    try {
      const id = await addPortfolio({ name: newPortfolioName.trim() });
      setSelectedPortfolioId(String(id));
      setNewPortfolioName('');
      setShowNewPortfolioInput(false);
      toast.success('Carteira criada!');
    } catch (error) {
      toast.error('Erro ao criar carteira: ' + error.message);
    }
  };

  const handleImportAll = async () => {
    // Verificar se há tickers novos e se uma carteira foi selecionada
    if (tickerAnalysis.newTickers.length > 0 && !selectedPortfolioId) {
      toast.error('Selecione uma carteira para os novos ativos');
      return;
    }

    try {
      // 1. Criar ativos para tickers novos
      const newAssetMap = {};
      for (const ticker of tickerAnalysis.newTickers) {
        const assetId = await addAsset({
          portfolioId: parseInt(selectedPortfolioId),
          ticker: ticker,
          name: ticker, // Nome será atualizado depois via API
          category: detectCategory(ticker)
        });
        newAssetMap[ticker] = assetId;
      }

      // 2. Combinar mapa de ativos existentes + novos
      const fullAssetMap = { ...newAssetMap };
      tickerAnalysis.existing.forEach(({ ticker, asset }) => {
        fullAssetMap[ticker] = asset.id;
      });

      // 3. Importar transações com assetId
      let importedTxns = 0;
      for (const transaction of previewTransactions) {
        const ticker = transaction.ticker?.toUpperCase();
        const assetId = fullAssetMap[ticker];
        if (assetId) {
          await addTransaction({
            ...transaction,
            assetId
          });
          importedTxns++;
        }
      }

      // 4. Importar proventos com assetId
      let importedDivs = 0;
      for (const dividend of previewDividends) {
        const ticker = dividend.ticker?.toUpperCase();
        const assetId = fullAssetMap[ticker];
        if (assetId) {
          await addDividend({
            ...dividend,
            assetId
          });
          importedDivs++;
        }
      }

      toast.success(`${importedTxns} transações e ${importedDivs} proventos importados!`);
      
      // Limpar preview
      setPreviewTransactions([]);
      setPreviewDividends([]);
      setSelectedPortfolioId('');
      
    } catch (error) {
      toast.error('Erro ao importar: ' + error.message);
    }
  };

  // Detectar categoria pelo ticker
  const detectCategory = (ticker) => {
    if (!ticker) return 'Outros';
    const t = ticker.toUpperCase();
    if (t.endsWith('11') || t.endsWith('11L')) return 'FIIs';
    if (t.startsWith('TESOURO') || t.includes('PREFIXADO') || t.includes('SELIC') || t.includes('IPCA')) return 'Renda Fixa';
    if (['BTC', 'ETH', 'USDT', 'BNB', 'SOL', 'ADA', 'XRP', 'DOT'].includes(t)) return 'Cripto';
    return 'Ações';
  };

  const hasPreviewData = previewTransactions.length > 0 || previewDividends.length > 0;

  return (
    <div className="space-y-8" data-testid="transactions-page">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
          Movimentações
        </h1>
        <p className="text-slate-500 dark:text-slate-400">
          Histórico de compras, vendas e importação B3
        </p>
      </div>

      <Card className="border-slate-200 dark:border-slate-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileXls size={24} className="text-emerald-600" />
            Importar Extrato B3
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg p-8 text-center">
              <UploadSimple size={48} className="mx-auto mb-4 text-slate-400" />
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                Arraste um arquivo .xlsx do extrato B3 ou clique para selecionar
              </p>
              <label htmlFor="file-upload" className="cursor-pointer">
                <Button asChild data-testid="upload-b3-button">
                  <span>Selecionar Arquivo</span>
                </Button>
              </label>
              <Input
                id="file-upload"
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileUpload}
                className="hidden"
                data-testid="file-input"
              />
            </div>

            {importing && (
              <div className="text-center text-slate-500">
                Processando arquivo...
              </div>
            )}

            {/* Análise de tickers */}
            {hasPreviewData && (
              <div className="space-y-4 p-4 bg-slate-50 dark:bg-slate-900 rounded-lg">
                <h3 className="font-semibold text-sm">Análise dos Ativos</h3>
                
                {/* Tickers já cadastrados */}
                {tickerAnalysis.existing.length > 0 && (
                  <div className="flex items-start gap-2">
                    <CheckCircle size={20} className="text-emerald-600 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                        {tickerAnalysis.existing.length} ativo(s) já cadastrado(s)
                      </p>
                      <p className="text-xs text-slate-500">
                        {tickerAnalysis.existing.map(e => e.ticker).join(', ')}
                      </p>
                    </div>
                  </div>
                )}

                {/* Tickers novos - precisam de carteira */}
                {tickerAnalysis.newTickers.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-start gap-2">
                      <Warning size={20} className="text-amber-600 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
                          {tickerAnalysis.newTickers.length} ativo(s) novo(s) - selecione uma carteira
                        </p>
                        <p className="text-xs text-slate-500">
                          {tickerAnalysis.newTickers.join(', ')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {!showNewPortfolioInput ? (
                        <>
                          <Select 
                            value={selectedPortfolioId} 
                            onValueChange={setSelectedPortfolioId}
                          >
                            <SelectTrigger className="w-64" data-testid="portfolio-select">
                              <SelectValue placeholder="Selecione uma carteira" />
                            </SelectTrigger>
                            <SelectContent>
                              {portfolios.map(p => (
                                <SelectItem key={p.id} value={String(p.id)}>
                                  {p.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => setShowNewPortfolioInput(true)}
                            data-testid="new-portfolio-button"
                          >
                            <Plus size={16} className="mr-1" />
                            Nova
                          </Button>
                        </>
                      ) : (
                        <>
                          <Input
                            value={newPortfolioName}
                            onChange={(e) => setNewPortfolioName(e.target.value)}
                            placeholder="Nome da nova carteira"
                            className="w-64"
                            data-testid="new-portfolio-input"
                          />
                          <Button 
                            size="sm"
                            onClick={handleCreatePortfolio}
                            data-testid="create-portfolio-button"
                          >
                            Criar
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => {
                              setShowNewPortfolioInput(false);
                              setNewPortfolioName('');
                            }}
                          >
                            Cancelar
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Preview de Transações */}
            {previewTransactions.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Transações ({previewTransactions.length})</h3>
                  <Button 
                    onClick={handleImportAll} 
                    disabled={tickerAnalysis.newTickers.length > 0 && !selectedPortfolioId}
                    data-testid="confirm-import-button"
                  >
                    Confirmar Importação
                  </Button>
                </div>
                <div className="max-h-64 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                  <table className="w-full">
                    <thead className="bg-slate-50 dark:bg-slate-800 sticky top-0">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">Data</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">Tipo</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">Ticker</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">Status</th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-slate-600 dark:text-slate-400">Qtd</th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-slate-600 dark:text-slate-400">Preço</th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-slate-600 dark:text-slate-400">Total</th>
                        <th className="px-4 py-2 text-center text-xs font-medium text-slate-600 dark:text-slate-400">Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewTransactions.map((t) => {
                        const isExisting = tickerToAssetMap[t.ticker?.toUpperCase()];
                        return (
                          <tr key={t.id} className="border-t border-slate-200 dark:border-slate-800">
                            <td className="px-4 py-2 text-sm">{new Date(t.date).toLocaleDateString('pt-BR')}</td>
                            <td className="px-4 py-2 text-sm">
                              <span className={`px-2 py-1 rounded text-xs ${
                                t.type === 'buy' ? 'bg-emerald-100 text-emerald-700' : 
                                t.type === 'bonus' ? 'bg-purple-100 text-purple-700' :
                                'bg-red-100 text-red-700'
                              }`}>
                                {t.type === 'buy' ? 'Compra' : t.type === 'bonus' ? 'Bonificação' : 'Venda'}
                              </span>
                            </td>
                            <td className="px-4 py-2 text-sm font-mono">{t.ticker}</td>
                            <td className="px-4 py-2 text-sm">
                              {isExisting ? (
                                <span className="text-xs text-emerald-600">✓ Cadastrado</span>
                              ) : (
                                <span className="text-xs text-amber-600">● Novo</span>
                              )}
                            </td>
                            <td className="px-4 py-2 text-sm text-right">{t.quantity}</td>
                            <td className="px-4 py-2 text-sm text-right">R$ {t.price.toFixed(2)}</td>
                            <td className="px-4 py-2 text-sm text-right">R$ {t.total.toFixed(2)}</td>
                            <td className="px-4 py-2 text-center">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRemoveTransaction(t.id)}
                                data-testid={`remove-transaction-${t.id}`}
                              >
                                <Trash size={16} className="text-red-500" />
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Preview de Proventos */}
            {previewDividends.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-semibold">Proventos ({previewDividends.length})</h3>
                <div className="max-h-64 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                  <table className="w-full">
                    <thead className="bg-slate-50 dark:bg-slate-800 sticky top-0">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">Data</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">Ticker</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">Tipo</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">Status</th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-slate-600 dark:text-slate-400">Valor</th>
                        <th className="px-4 py-2 text-center text-xs font-medium text-slate-600 dark:text-slate-400">Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewDividends.map((d) => {
                        const isExisting = tickerToAssetMap[d.ticker?.toUpperCase()];
                        return (
                          <tr key={d.id} className="border-t border-slate-200 dark:border-slate-800">
                            <td className="px-4 py-2 text-sm">{new Date(d.date).toLocaleDateString('pt-BR')}</td>
                            <td className="px-4 py-2 text-sm font-mono">{d.ticker}</td>
                            <td className="px-4 py-2 text-sm">
                              <span className={`px-2 py-1 rounded text-xs ${
                                d.type === 'dividend' ? 'bg-blue-100 text-blue-700' :
                                d.type === 'jcp' ? 'bg-indigo-100 text-indigo-700' :
                                d.type === 'rent' ? 'bg-emerald-100 text-emerald-700' :
                                d.type === 'interest' ? 'bg-amber-100 text-amber-700' :
                                d.type === 'loan' ? 'bg-purple-100 text-purple-700' :
                                'bg-slate-100 text-slate-700'
                              }`}>
                                {d.type === 'dividend' ? 'Dividendo' : 
                                 d.type === 'jcp' ? 'JCP' : 
                                 d.type === 'rent' ? 'Rendimento' : 
                                 d.type === 'interest' ? 'Juros' : 
                                 d.type === 'loan' ? 'Aluguel' : 
                                 d.type}
                              </span>
                            </td>
                            <td className="px-4 py-2 text-sm">
                              {isExisting ? (
                                <span className="text-xs text-emerald-600">✓ Cadastrado</span>
                              ) : (
                                <span className="text-xs text-amber-600">● Novo</span>
                              )}
                            </td>
                            <td className="px-4 py-2 text-sm text-right">R$ {d.amount.toFixed(2)}</td>
                            <td className="px-4 py-2 text-center">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRemoveDividend(d.id)}
                                data-testid={`remove-dividend-${d.id}`}
                              >
                                <Trash size={16} className="text-red-500" />
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Histórico de Transações */}
      <Card className="border-slate-200 dark:border-slate-800">
        <CardHeader>
          <CardTitle>Histórico de Transações</CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 && dividends.length === 0 ? (
            <p className="text-slate-500 text-center py-8">
              Nenhuma movimentação registrada
            </p>
          ) : (
            <div className="space-y-6">
              {transactions.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3">Transações ({transactions.length})</h3>
                  <div className="max-h-64 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                    <table className="w-full">
                      <thead className="bg-slate-50 dark:bg-slate-800 sticky top-0">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">Data</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">Tipo</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">Ticker</th>
                          <th className="px-4 py-2 text-right text-xs font-medium text-slate-600 dark:text-slate-400">Qtd</th>
                          <th className="px-4 py-2 text-right text-xs font-medium text-slate-600 dark:text-slate-400">Preço</th>
                          <th className="px-4 py-2 text-right text-xs font-medium text-slate-600 dark:text-slate-400">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {transactions.map((t) => (
                          <tr key={t.id} className="border-t border-slate-200 dark:border-slate-800">
                            <td className="px-4 py-2 text-sm">{new Date(t.date).toLocaleDateString('pt-BR')}</td>
                            <td className="px-4 py-2 text-sm">
                              <span className={`px-2 py-1 rounded text-xs ${
                                t.type === 'buy' ? 'bg-emerald-100 text-emerald-700' : 
                                t.type === 'bonus' ? 'bg-purple-100 text-purple-700' :
                                'bg-red-100 text-red-700'
                              }`}>
                                {t.type === 'buy' ? 'Compra' : t.type === 'bonus' ? 'Bonificação' : 'Venda'}
                              </span>
                            </td>
                            <td className="px-4 py-2 text-sm font-mono">{t.ticker}</td>
                            <td className="px-4 py-2 text-sm text-right">{t.quantity}</td>
                            <td className="px-4 py-2 text-sm text-right">R$ {t.price?.toFixed(2) || '0.00'}</td>
                            <td className="px-4 py-2 text-sm text-right">R$ {t.total?.toFixed(2) || '0.00'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {dividends.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3">Proventos ({dividends.length})</h3>
                  <div className="max-h-64 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                    <table className="w-full">
                      <thead className="bg-slate-50 dark:bg-slate-800 sticky top-0">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">Data</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">Ticker</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">Tipo</th>
                          <th className="px-4 py-2 text-right text-xs font-medium text-slate-600 dark:text-slate-400">Valor</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dividends.map((d) => (
                          <tr key={d.id} className="border-t border-slate-200 dark:border-slate-800">
                            <td className="px-4 py-2 text-sm">{new Date(d.date).toLocaleDateString('pt-BR')}</td>
                            <td className="px-4 py-2 text-sm font-mono">{d.ticker}</td>
                            <td className="px-4 py-2 text-sm">
                              <span className={`px-2 py-1 rounded text-xs ${
                                d.type === 'dividend' ? 'bg-blue-100 text-blue-700' :
                                d.type === 'jcp' ? 'bg-indigo-100 text-indigo-700' :
                                d.type === 'rent' ? 'bg-emerald-100 text-emerald-700' :
                                d.type === 'interest' ? 'bg-amber-100 text-amber-700' :
                                d.type === 'loan' ? 'bg-purple-100 text-purple-700' :
                                'bg-slate-100 text-slate-700'
                              }`}>
                                {d.type === 'dividend' ? 'Dividendo' : 
                                 d.type === 'jcp' ? 'JCP' : 
                                 d.type === 'rent' ? 'Rendimento' : 
                                 d.type === 'interest' ? 'Juros' : 
                                 d.type === 'loan' ? 'Aluguel' : 
                                 d.type}
                              </span>
                            </td>
                            <td className="px-4 py-2 text-sm text-right">R$ {d.amount?.toFixed(2) || '0.00'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

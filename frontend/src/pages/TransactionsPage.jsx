import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { UploadSimple, FileXls, Trash } from '@phosphor-icons/react';
import { parseB3File } from '@/lib/b3Import';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { toast } from 'sonner';

export default function TransactionsPage() {
  const { addTransaction, addDividend, transactions, dividends } = usePortfolio();
  const [importing, setImporting] = useState(false);
  const [previewTransactions, setPreviewTransactions] = useState([]);
  const [previewDividends, setPreviewDividends] = useState([]);

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      const { transactions, dividends } = await parseB3File(file);
      setPreviewTransactions(transactions);
      setPreviewDividends(dividends);
      toast.success(`${transactions.length} transações e ${dividends.length} proventos encontrados`);
    } catch (error) {
      toast.error('Erro ao processar arquivo: ' + error.message);
    }
    setImporting(false);
  };

  const handleRemoveTransaction = (id) => {
    setPreviewTransactions(prev => prev.filter(t => t.id !== id));
  };

  const handleRemoveDividend = (id) => {
    setPreviewDividends(prev => prev.filter(d => d.id !== id));
  };

  const handleImportAll = async () => {
    try {
      for (const transaction of previewTransactions) {
        await addTransaction(transaction);
      }
      for (const dividend of previewDividends) {
        await addDividend(dividend);
      }
      toast.success(`${previewTransactions.length} transações e ${previewDividends.length} proventos importados!`);
      setPreviewTransactions([]);
      setPreviewDividends([]);
    } catch (error) {
      toast.error('Erro ao importar: ' + error.message);
    }
  };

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
                  <span>
                    Selecionar Arquivo
                  </span>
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

            {previewTransactions.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Transações ({previewTransactions.length})</h3>
                  <Button onClick={handleImportAll} data-testid="confirm-import-button">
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
                        <th className="px-4 py-2 text-right text-xs font-medium text-slate-600 dark:text-slate-400">Qtd</th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-slate-600 dark:text-slate-400">Preço</th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-slate-600 dark:text-slate-400">Total</th>
                        <th className="px-4 py-2 text-center text-xs font-medium text-slate-600 dark:text-slate-400">Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewTransactions.map((t) => (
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
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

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
                        <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">Descrição</th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-slate-600 dark:text-slate-400">Valor</th>
                        <th className="px-4 py-2 text-center text-xs font-medium text-slate-600 dark:text-slate-400">Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewDividends.map((d) => (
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
                          <td className="px-4 py-2 text-sm">{d.description}</td>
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
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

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

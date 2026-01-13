import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function TransactionsPage() {
  return (
    <div className="space-y-8" data-testid="transactions-page">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
          Movimentações
        </h1>
        <p className="text-slate-500 dark:text-slate-400">
          Histórico de compras, vendas e transferências
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Histórico de Transações</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-slate-500 text-center py-8">
            Nenhuma movimentação registrada
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function DividendsPage() {
  return (
    <div className="space-y-8" data-testid="dividends-page">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
          Proventos
        </h1>
        <p className="text-slate-500 dark:text-slate-400">
          Acompanhe dividendos, JCP e outros rendimentos
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Histórico de Proventos</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-slate-500 text-center py-8">
            Nenhum provento registrado
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

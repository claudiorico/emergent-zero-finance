import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function TaxPage() {
  return (
    <div className="space-y-8" data-testid="tax-page">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
          Imposto de Renda
        </h1>
        <p className="text-slate-500 dark:text-slate-400">
          Cálculos para IRPF e DARF
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Cálculo de Impostos</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-slate-500 text-center py-8">
            Funcionalidade em desenvolvimento
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

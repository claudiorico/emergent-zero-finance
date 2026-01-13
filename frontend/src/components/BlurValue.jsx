import { cn } from '@/lib/utils';
import { useTheme } from '@/contexts/ThemeContext';

export function BlurValue({ value, className, ...props }) {
  const { blurMode } = useTheme();
  
  return (
    <span
      className={cn(
        'font-mono tabular-nums',
        blurMode && 'blur-sm select-none',
        className
      )}
      style={{ fontFamily: 'JetBrains Mono, monospace' }}
      {...props}
    >
      {value}
    </span>
  );
}

export function formatCurrency(value, currency = 'BRL') {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: currency
  }).format(value);
}

export function formatPercent(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'percent',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value / 100);
}

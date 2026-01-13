import { Link, useLocation } from 'react-router-dom';
import {
  House,
  ChartPieSlice,
  Scales,
  ListDashes,
  TrendUp,
  FileText,
  ChartBar,
  Gear,
  SignOut,
  Shield
} from '@phosphor-icons/react';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: House },
  { name: 'Portfólio', href: '/portfolio', icon: ChartPieSlice },
  { name: 'Balanceamento', href: '/balance', icon: Scales },
  { name: 'Movimentações', href: '/transactions', icon: ListDashes },
  { name: 'Proventos', href: '/dividends', icon: TrendUp },
  { name: 'Imposto de Renda', href: '/tax', icon: FileText },
  { name: 'Analytics', href: '/analytics', icon: ChartBar },
  { name: 'Configurações', href: '/settings', icon: Gear },
];

export default function Sidebar() {
  const location = useLocation();
  const { logout } = useAuth();

  return (
    <div className="flex h-screen w-64 flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="flex h-16 items-center px-6 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Shield size={32} weight="duotone" className="text-emerald-600" />
          <span className="text-xl font-bold text-slate-900 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
            ZeroShare
          </span>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {navigation.map((item) => {
          const isActive = location.pathname === item.href;
          return (
            <Link
              key={item.name}
              to={item.href}
              data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all',
                isActive
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400'
                  : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'
              )}
            >
              <item.icon size={20} weight={isActive ? 'duotone' : 'regular'} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 dark:border-slate-800 p-4">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-3 px-3">
          <Shield size={14} />
          <span>Criptografado Localmente</span>
        </div>
        <button
          onClick={logout}
          data-testid="logout-button"
          className="flex w-full items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800 transition-all"
        >
          <SignOut size={20} />
          Sair
        </button>
      </div>
    </div>
  );
}

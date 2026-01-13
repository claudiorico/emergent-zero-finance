import { Moon, Sun, Eye, EyeSlash } from '@phosphor-icons/react';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';

export default function Header() {
  const { theme, toggleTheme, blurMode, toggleBlurMode } = useTheme();
  const { user } = useAuth();

  return (
    <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div className="flex h-full items-center justify-between px-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Bem-vindo de volta
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {user?.email}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={toggleBlurMode}
            data-testid="blur-mode-toggle"
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
            title={blurMode ? 'Mostrar valores' : 'Ocultar valores'}
          >
            {blurMode ? <Eye size={20} /> : <EyeSlash size={20} />}
          </button>

          <button
            onClick={toggleTheme}
            data-testid="theme-toggle"
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
          >
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
      </div>
    </header>
  );
}

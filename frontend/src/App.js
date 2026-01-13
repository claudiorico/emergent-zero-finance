import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { PortfolioProvider } from '@/contexts/PortfolioContext';
import { PriceProvider } from '@/contexts/PriceContext';
import { Toaster } from '@/components/ui/sonner';
import Layout from '@/components/Layout';
import AuthPage from '@/pages/AuthPage';
import Dashboard from '@/pages/Dashboard';
import PortfolioPage from '@/pages/PortfolioPage';
import BalancePage from '@/pages/BalancePage';
import TransactionsPage from '@/pages/TransactionsPage';
import DividendsPage from '@/pages/DividendsPage';
import TaxPage from '@/pages/TaxPage';
import AnalyticsPage from '@/pages/AnalyticsPage';
import SettingsPage from '@/pages/SettingsPage';
import '@/App.css';

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-500">Carregando...</div>
      </div>
    );
  }
  
  return user ? children : <Navigate to="/auth" />;
}

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/" element={
          <PrivateRoute>
            <PortfolioProvider>
              <PriceProvider>
                <Layout />
              </PriceProvider>
            </PortfolioProvider>
          </PrivateRoute>
        }>
          <Route index element={<Navigate to="/dashboard" />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="portfolio" element={<PortfolioPage />} />
          <Route path="balance" element={<BalancePage />} />
          <Route path="transactions" element={<TransactionsPage />} />
          <Route path="dividends" element={<DividendsPage />} />
          <Route path="tax" element={<TaxPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppRoutes />
        <Toaster position="top-right" />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;

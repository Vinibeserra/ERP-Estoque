import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthLayout } from './layouts/AuthLayout';
import { MainLayout } from './layouts/MainLayout';
import { ProtectedRoute } from './layouts/ProtectedRoute';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Users } from './pages/Users';
import { Products } from './pages/Products';
import { Stock } from './pages/Stock';
import { Sales } from './pages/Sales';
import { NewSale } from './pages/NewSale';
import { SaleDetail } from './pages/SaleDetail';
import { Clients } from './pages/Clients';
import { Financial } from './pages/Financial';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Auth routes */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
        </Route>

        {/* Protected routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            {/* Admin & Gerente */}
            <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'GERENTE']} />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/estoque" element={<Stock />} />
              <Route path="/financeiro" element={<Financial />} />
              <Route path="/relatorios" element={<Reports />} />
            </Route>

            {/* Admin only */}
            <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
              <Route path="/usuarios" element={<Users />} />
              <Route path="/configuracoes" element={<Settings />} />
            </Route>

            {/* All authenticated */}
            <Route path="/produtos" element={<Products />} />
            <Route path="/vendas" element={<Sales />} />
            <Route path="/vendas/nova" element={<NewSale />} />
            <Route path="/vendas/:id" element={<SaleDetail />} />
            <Route path="/clientes" element={<Clients />} />

            {/* Vendedor redirect */}
            <Route path="*" element={<Navigate to="/vendas" replace />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

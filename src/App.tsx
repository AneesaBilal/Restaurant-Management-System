import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './stores/AppContext';
import { ToastProvider } from './components/common/Toast';
import Layout from './components/layout/Layout';
import { Role } from './types';
import { homeFor, LoginPage, ForgotPage, UnauthorizedPage, ProfilePage } from './pages/AuthPages';
import DashboardPage from './pages/DashboardPage';
import PosPage from './pages/PosPage';
import OrdersPage from './pages/OrdersPage';
import KitchenPage from './pages/KitchenPage';
import TablesPage from './pages/TablesPage';
import ReservationsPage from './pages/ReservationsPage';
import { MenuCategoriesPage, MenuItemsPage, MenuModifiersPage, MenuRecipesPage } from './pages/MenuPages';
import { IngredientsPage, StockMovementsPage, SuppliersPage, PurchaseOrdersPage } from './pages/InventoryPages';
import { CustomersPage, CustomerDetailPage } from './pages/CustomersPage';
import { EmployeesPage, ShiftsPage } from './pages/EmployeesPages';
import ExpensesPage from './pages/ExpensesPage';
import ReportsPage from './pages/ReportsPage';
import AnalyticsPage from './pages/AnalyticsPage';
import NotificationsPage from './pages/NotificationsPage';
import SettingsPage from './pages/SettingsPage';

const ADMINS: Role[] = ['super_admin', 'owner'];
const MGMT: Role[] = ['super_admin', 'owner', 'manager'];
const POSROLES: Role[] = ['super_admin', 'owner', 'manager', 'cashier'];
const FOH: Role[] = ['super_admin', 'owner', 'manager', 'cashier', 'waiter'];
const INV: Role[] = ['super_admin', 'owner', 'manager', 'inventory'];
const ALL: Role[] = ['super_admin', 'owner', 'manager', 'cashier', 'waiter', 'kitchen', 'inventory'];

function Guard({ roles, children }: { roles?: Role[]; children: React.ReactNode }) {
  const { user } = useApp();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && roles.indexOf(user.role) < 0) return <Navigate to="/unauthorized" replace />;
  return <>{children}</>;
}

function HomeRedirect() {
  const { user } = useApp();
  return <Navigate to={homeFor(user?.role)} replace />;
}

function Router() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPage />} />
      <Route path="/unauthorized" element={<Guard><UnauthorizedPage /></Guard>} />
      <Route path="/" element={<Guard><Layout /></Guard>}>
        <Route index element={<HomeRedirect />} />
        <Route path="dashboard" element={<Guard roles={MGMT}><DashboardPage /></Guard>} />
        <Route path="pos" element={<Guard roles={POSROLES}><PosPage /></Guard>} />
        <Route path="orders" element={<Guard roles={ALL}><OrdersPage /></Guard>} />
        <Route path="kitchen" element={<Guard roles={ALL}><KitchenPage /></Guard>} />
        <Route path="tables" element={<Guard roles={FOH}><TablesPage /></Guard>} />
        <Route path="reservations" element={<Guard roles={FOH}><ReservationsPage /></Guard>} />
        <Route path="menu/categories" element={<Guard roles={MGMT}><MenuCategoriesPage /></Guard>} />
        <Route path="menu/items" element={<Guard roles={MGMT}><MenuItemsPage /></Guard>} />
        <Route path="menu/modifiers" element={<Guard roles={MGMT}><MenuModifiersPage /></Guard>} />
        <Route path="menu/recipes" element={<Guard roles={MGMT}><MenuRecipesPage /></Guard>} />
        <Route path="inventory/ingredients" element={<Guard roles={INV}><IngredientsPage /></Guard>} />
        <Route path="inventory/stock" element={<Guard roles={INV}><StockMovementsPage /></Guard>} />
        <Route path="inventory/suppliers" element={<Guard roles={INV}><SuppliersPage /></Guard>} />
        <Route path="inventory/purchase-orders" element={<Guard roles={INV}><PurchaseOrdersPage /></Guard>} />
        <Route path="customers" element={<Guard roles={FOH}><CustomersPage /></Guard>} />
        <Route path="customers/:id" element={<Guard roles={FOH}><CustomerDetailPage /></Guard>} />
        <Route path="employees" element={<Guard roles={MGMT}><EmployeesPage /></Guard>} />
        <Route path="shifts" element={<Guard roles={MGMT}><ShiftsPage /></Guard>} />
        <Route path="expenses" element={<Guard roles={MGMT}><ExpensesPage /></Guard>} />
        <Route path="reports" element={<Guard roles={MGMT}><ReportsPage /></Guard>} />
        <Route path="analytics" element={<Guard roles={ADMINS}><AnalyticsPage /></Guard>} />
        <Route path="notifications" element={<Guard roles={ALL}><NotificationsPage /></Guard>} />
        <Route path="settings" element={<Guard roles={MGMT}><SettingsPage /></Guard>} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AppProvider>
      <ToastProvider>
        <Router />
      </ToastProvider>
    </AppProvider>
  );
}

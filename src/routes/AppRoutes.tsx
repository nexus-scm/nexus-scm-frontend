import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { ExecutiveDashboardPage } from '../features/dashboard/ExecutiveDashboardPage';
import { OrdersPage } from '../features/orders/OrdersPage';
import { InventoryPage } from '../features/inventory/InventoryPage';
import {
  WarehouseLocationsPage,
  WmsControlTowerPage,
  WmsInboundGrnPage,
  WmsWavePickingPage,
} from '../features/warehouses/WarehousesPages';
import { LogisticsPage } from '../features/logistics/LogisticsPage';
import { ProcurementPage } from '../features/procurement/ProcurementPage';
import { SuppliersPage } from '../features/suppliers/SuppliersPage';
import { CatalogPage, ProductEditorPage } from '../features/catalog/CatalogPages';
import { CustomersDashboardPage, StoreOpsPage } from '../features/customers/CustomersPages';
import { ReturnsPage } from '../features/returns/ReturnsPage';
import { BillingReconciliationPage, ThreePlBillingPage } from '../features/billing/BillingPages';
import { AnalyticsForecastPage, DashboardBuilderPage } from '../features/analytics/AnalyticsPages';
import { CopilotPage } from '../features/copilot/CopilotPage';
import { WorkflowsPage } from '../features/workflows/WorkflowsPage';
import { IntegrationCredentialsPage, IntegrationsPage } from '../features/integrations/IntegrationsPages';
import { AdministrationRbacPage, UserInvitePage } from '../features/administration/AdministrationPages';
import {
  ModuleFeatureManagementPage,
  PlatformSuperAdminPage,
  SubscriptionAdminPage,
  TenantBrandingPage,
  TenantCreationWizardPage,
  TenantManagementPage,
} from '../features/tenants/PlatformPages';
import {
  ForgotPasswordPage,
  LoginPage,
  NotificationsCenterPage,
  UserProfilePage,
  WorkspaceSelectionPage,
} from '../features/identity/IdentityPages';
import { useApp } from '../app/AppContext';

const ProtectedShell: React.FC = () => {
  const { isAuthenticated } = useApp();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <AppShell />;
};

export const AppRoutes: React.FC = () => (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    <Route path="/" element={<ProtectedShell />}>
      <Route index element={<ExecutiveDashboardPage />} />
      <Route path="orders" element={<OrdersPage />} />
      <Route path="inventory" element={<InventoryPage />} />
      <Route path="warehouses" element={<WmsControlTowerPage />} />
      <Route path="warehouses/receiving" element={<WmsInboundGrnPage />} />
      <Route path="warehouses/waves" element={<WmsWavePickingPage />} />
      <Route path="warehouses/locations" element={<WarehouseLocationsPage />} />
      <Route path="logistics" element={<LogisticsPage />} />
      <Route path="procurement" element={<ProcurementPage />} />
      <Route path="suppliers" element={<SuppliersPage />} />
      <Route path="suppliers/new" element={<SuppliersPage />} />
      <Route path="catalog" element={<CatalogPage />} />
      <Route path="catalog/new" element={<ProductEditorPage />} />
      <Route path="catalog/:id/edit" element={<ProductEditorPage />} />
      <Route path="customers" element={<CustomersDashboardPage />} />
      <Route path="customers/store-ops" element={<StoreOpsPage />} />
      <Route path="returns" element={<ReturnsPage />} />
      <Route path="billing" element={<BillingReconciliationPage />} />
      <Route path="billing/3pl" element={<ThreePlBillingPage />} />
      <Route path="analytics" element={<AnalyticsForecastPage />} />
      <Route path="analytics/builder" element={<DashboardBuilderPage />} />
      <Route path="copilot" element={<CopilotPage />} />
      <Route path="workflows" element={<WorkflowsPage />} />
      <Route path="integrations" element={<IntegrationsPage />} />
      <Route path="integrations/credentials" element={<IntegrationCredentialsPage />} />
      <Route path="administration" element={<AdministrationRbacPage />} />
      <Route path="administration/users/invite" element={<UserInvitePage />} />
      <Route path="platform" element={<PlatformSuperAdminPage />} />
      <Route path="platform/tenants" element={<TenantManagementPage />} />
      <Route path="platform/tenants/new" element={<TenantCreationWizardPage />} />
      <Route path="platform/branding" element={<TenantBrandingPage />} />
      <Route path="platform/modules" element={<ModuleFeatureManagementPage />} />
      <Route path="platform/subscriptions" element={<SubscriptionAdminPage />} />
      <Route path="workspaces" element={<WorkspaceSelectionPage />} />
      <Route path="profile" element={<UserProfilePage />} />
      <Route path="notifications" element={<NotificationsCenterPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Route>
  </Routes>
);

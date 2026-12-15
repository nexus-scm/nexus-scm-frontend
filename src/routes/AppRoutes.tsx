import React from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Lock, ShieldAlert } from 'lucide-react';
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
import { RfStationPage } from '../features/warehouses/RfStationPage';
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
  ClientManagementPage,
  GlobalUsersPage,
  OnboardingRequestsPage,
  PlatformAuditLogsPage,
  PlatformBillingPage,
  PlatformIntegrationsPage,
  PlatformSettingsPage,
  ProductCataloguePage,
  SystemHealthPage,
  UsageConsumptionPage,
} from '../features/tenants/SuperAdminControlPlanePages';
import {
  AcceptInvitePage,
  ContactSalesPage,
  PublicLandingPage,
  RegisterCompanyPage,
  RequestDemoPage,
} from '../features/public/PublicPages';
import { ClientOnboardingWizardPage } from '../features/onboarding/ClientOnboardingWizardPage';
import {
  ForgotPasswordPage,
  LoginPage,
  NotificationsCenterPage,
  UserProfilePage,
  WorkspaceSelectionPage,
} from '../features/identity/IdentityPages';
import { useApp } from '../app/AppContext';
import type { TenantModuleKey } from '../types/domain';

const ProtectedShell: React.FC = () => {
  const { isAuthenticated, authLoading } = useApp();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-brand-primary text-white flex items-center justify-center font-headline font-bold text-sm">
            NX
          </div>
          <div className="text-xs text-light-on-surface-variant">Hydrating Nexus SCM session...</div>
        </div>
      </div>
    );
  }
  if (!isAuthenticated) {
    if (location.pathname === '/') {
      return <Navigate to="/welcome" replace />;
    }
    const nextTarget = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?next=${encodeURIComponent(nextTarget)}`} replace />;
  }
  return <AppShell />;
};

const RootWorkspaceIndex: React.FC = () => {
  const { isSuperAdmin, impersonatingTenantId } = useApp();
  if (isSuperAdmin && !impersonatingTenantId) {
    return <Navigate to="/platform" replace />;
  }
  return <ExecutiveDashboardPage />;
};

const SuperAdminGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { activeRole, isSuperAdmin, stopImpersonation, impersonatingTenantId } = useApp();
  const navigate = useNavigate();

  if (isSuperAdmin) {
    return <>{children}</>;
  }

  return (
    <div className="max-w-lg mx-auto mt-12 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-[#FCE8E6] dark:bg-rose-950/50 text-[#C5221F] dark:text-rose-300 flex items-center justify-center shrink-0">
          <ShieldAlert className="w-5 h-5" />
        </div>
        <div>
          <h2 className="font-headline text-base font-semibold">Platform Super Admin Access Required</h2>
          <p className="text-xs text-light-on-surface-variant">
            Your current role ({activeRole}) is scoped to a client tenant workspace and cannot access the multi-tenant Platform Control Plane.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-3.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium"
        >
          Return to Control Tower
        </button>
        {impersonatingTenantId && (
          <button
            type="button"
            onClick={async () => {
              const ok = await stopImpersonation();
              if (ok) navigate('/platform');
            }}
            className="px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary"
          >
            Exit Impersonation to Super Admin
          </button>
        )}
      </div>
    </div>
  );
};

const ModuleGuard: React.FC<{ moduleKey: TenantModuleKey; children: React.ReactNode }> = ({
  moduleKey,
  children,
}) => {
  const { activeTenant, isModuleEnabled, isSuperAdmin } = useApp();
  if (isModuleEnabled(moduleKey)) {
    return <>{children}</>;
  }

  return (
    <div className="max-w-lg mx-auto mt-12 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant flex items-center justify-center shrink-0">
          <Lock className="w-5 h-5" />
        </div>
        <div>
          <h2 className="font-headline text-base font-semibold">Module Not Enabled ({moduleKey})</h2>
          <p className="text-xs text-light-on-surface-variant">
            <strong>{activeTenant.name}</strong> ({activeTenant.plan} plan) does not currently have the{' '}
            <span className="font-mono">{moduleKey}</span> module enabled.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        <Link
          to="/"
          className="px-3.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium"
        >
          Back to Dashboard
        </Link>
        {isSuperAdmin ? (
          <Link
            to="/platform/modules"
            className="px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium"
          >
            Enable in Feature Entitlements
          </Link>
        ) : (
          <Link
            to="/administration"
            className="px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium"
          >
            View Plan &amp; Entitlements
          </Link>
        )}
      </div>
    </div>
  );
};

export const AppRoutes: React.FC = () => (
  <Routes>
    {/* Public Website, Customer Signup & Auth Routes */}
    <Route path="/welcome" element={<PublicLandingPage />} />
    <Route path="/register" element={<RegisterCompanyPage />} />
    <Route path="/request-demo" element={<RequestDemoPage />} />
    <Route path="/contact-sales" element={<ContactSalesPage />} />
    <Route path="/accept-invite" element={<AcceptInvitePage />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />

    {/* Authenticated Application Shell */}
    <Route path="/" element={<ProtectedShell />}>
      <Route index element={<RootWorkspaceIndex />} />
      <Route path="onboarding" element={<ClientOnboardingWizardPage />} />
      <Route path="orders" element={<ModuleGuard moduleKey="OMS"><OrdersPage /></ModuleGuard>} />
      <Route path="inventory" element={<ModuleGuard moduleKey="IMS"><InventoryPage /></ModuleGuard>} />
      <Route path="warehouses" element={<ModuleGuard moduleKey="WMS"><WmsControlTowerPage /></ModuleGuard>} />
      <Route path="warehouses/rf-station" element={<ModuleGuard moduleKey="WMS"><RfStationPage /></ModuleGuard>} />
      <Route path="warehouses/receiving" element={<ModuleGuard moduleKey="WMS"><WmsInboundGrnPage /></ModuleGuard>} />
      <Route path="warehouses/waves" element={<ModuleGuard moduleKey="WMS"><WmsWavePickingPage /></ModuleGuard>} />
      <Route path="warehouses/locations" element={<ModuleGuard moduleKey="WMS"><WarehouseLocationsPage /></ModuleGuard>} />
      <Route path="logistics" element={<ModuleGuard moduleKey="TMS"><LogisticsPage /></ModuleGuard>} />
      <Route path="procurement" element={<ModuleGuard moduleKey="PROCUREMENT"><ProcurementPage /></ModuleGuard>} />
      <Route path="suppliers" element={<ModuleGuard moduleKey="PROCUREMENT"><SuppliersPage /></ModuleGuard>} />
      <Route path="suppliers/new" element={<ModuleGuard moduleKey="PROCUREMENT"><SuppliersPage /></ModuleGuard>} />
      <Route path="catalog" element={<ModuleGuard moduleKey="PIM"><CatalogPage /></ModuleGuard>} />
      <Route path="catalog/new" element={<ModuleGuard moduleKey="PIM"><ProductEditorPage /></ModuleGuard>} />
      <Route path="catalog/:id/edit" element={<ModuleGuard moduleKey="PIM"><ProductEditorPage /></ModuleGuard>} />
      <Route path="customers" element={<ModuleGuard moduleKey="OMS"><CustomersDashboardPage /></ModuleGuard>} />
      <Route path="customers/store-ops" element={<ModuleGuard moduleKey="OMS"><StoreOpsPage /></ModuleGuard>} />
      <Route path="returns" element={<ModuleGuard moduleKey="RETURNS"><ReturnsPage /></ModuleGuard>} />
      <Route path="billing" element={<ModuleGuard moduleKey="BILLING_3PL"><BillingReconciliationPage /></ModuleGuard>} />
      <Route path="billing/3pl" element={<ModuleGuard moduleKey="BILLING_3PL"><ThreePlBillingPage /></ModuleGuard>} />
      <Route path="analytics" element={<ModuleGuard moduleKey="ANALYTICS"><AnalyticsForecastPage /></ModuleGuard>} />
      <Route path="analytics/builder" element={<ModuleGuard moduleKey="ANALYTICS"><DashboardBuilderPage /></ModuleGuard>} />
      <Route path="copilot" element={<ModuleGuard moduleKey="AI_COPILOT"><CopilotPage /></ModuleGuard>} />
      <Route path="workflows" element={<ModuleGuard moduleKey="WORKFLOWS"><WorkflowsPage /></ModuleGuard>} />
      <Route path="integrations" element={<IntegrationsPage />} />
      <Route path="integrations/credentials" element={<IntegrationCredentialsPage />} />
      <Route path="administration" element={<AdministrationRbacPage />} />
      <Route path="administration/users/invite" element={<UserInvitePage />} />

      {/* Dedicated Platform Super Admin Control Plane Routes (All 15 Modules) */}
      <Route path="platform" element={<SuperAdminGuard><PlatformSuperAdminPage /></SuperAdminGuard>} />
      <Route path="platform/clients" element={<SuperAdminGuard><ClientManagementPage /></SuperAdminGuard>} />
      <Route path="platform/onboarding" element={<SuperAdminGuard><OnboardingRequestsPage /></SuperAdminGuard>} />
      <Route path="platform/tenants" element={<SuperAdminGuard><TenantManagementPage /></SuperAdminGuard>} />
      <Route path="platform/tenants/new" element={<SuperAdminGuard><TenantCreationWizardPage /></SuperAdminGuard>} />
      <Route path="platform/subscriptions" element={<SuperAdminGuard><SubscriptionAdminPage /></SuperAdminGuard>} />
      <Route path="platform/catalogue" element={<SuperAdminGuard><ProductCataloguePage /></SuperAdminGuard>} />
      <Route path="platform/modules" element={<SuperAdminGuard><ModuleFeatureManagementPage /></SuperAdminGuard>} />
      <Route path="platform/branding" element={<SuperAdminGuard><TenantBrandingPage /></SuperAdminGuard>} />
      <Route path="platform/users" element={<SuperAdminGuard><GlobalUsersPage /></SuperAdminGuard>} />
      <Route path="platform/billing" element={<SuperAdminGuard><PlatformBillingPage /></SuperAdminGuard>} />
      <Route path="platform/usage" element={<SuperAdminGuard><UsageConsumptionPage /></SuperAdminGuard>} />
      <Route path="platform/integrations" element={<SuperAdminGuard><PlatformIntegrationsPage /></SuperAdminGuard>} />
      <Route path="platform/audit-logs" element={<SuperAdminGuard><PlatformAuditLogsPage /></SuperAdminGuard>} />
      <Route path="platform/health" element={<SuperAdminGuard><SystemHealthPage /></SuperAdminGuard>} />
      <Route path="platform/settings" element={<SuperAdminGuard><PlatformSettingsPage /></SuperAdminGuard>} />

      <Route path="workspaces" element={<WorkspaceSelectionPage />} />
      <Route path="profile" element={<UserProfilePage />} />
      <Route path="notifications" element={<NotificationsCenterPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Route>
  </Routes>
);

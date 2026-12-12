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
import {
  OmsSourcingRulesPage,
  OrganizationHierarchyPage,
  SupplierAsnPortalPage,
} from '../features/operations/EnterpriseOpsPages';
import {
  TmsFreightAuditClaimsPage,
  WmsReplenishmentSlottingPage,
  YardDockLaborPage,
} from '../features/operations/WarehouseLogisticsExtPages';
import {
  ScanCycleCountingPage,
  ScanDeviceManagementPage,
  ScanInboundReceivingPage,
  ScanPickingPackingPage,
  ScanPutawayPage,
  ScanWorkstationPage,
} from '../features/scanning/UnifiedScanningPages';
import {
  ImsLotRecallQuarantinePage,
  WmsCartonizationLoadPage,
  WmsCrossDockKittingPage,
  WmsLaborStandardsPage,
} from '../features/operations/ManhattanWmsExtPages';
import {
  LogisticsNdrRtoPage,
  OmsAtpSimulatorPage,
  OmsCsrExceptionsPage,
  StoreEndlessAisleBorisPage,
} from '../features/operations/VinculumOmniExtPages';
import {
  MarketplaceCatalogHealthPage,
  ThreePlRateCardsPage,
  TradeComplianceDocsPage,
} from '../features/operations/MarketplaceComplianceExtPages';

export const AppRoutes: React.FC = () => (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    <Route path="/" element={<AppShell />}>
      <Route index element={<ExecutiveDashboardPage />} />
      <Route path="orders" element={<OrdersPage />} />
      <Route path="orders/sourcing-rules" element={<OmsSourcingRulesPage />} />
      <Route path="orders/atp-simulator" element={<OmsAtpSimulatorPage />} />
      <Route path="orders/exceptions" element={<OmsCsrExceptionsPage />} />
      <Route path="organization" element={<OrganizationHierarchyPage />} />
      <Route path="inventory" element={<InventoryPage />} />
      <Route path="inventory/lot-recall" element={<ImsLotRecallQuarantinePage />} />
      <Route path="warehouses" element={<WmsControlTowerPage />} />
      <Route path="warehouses/receiving" element={<WmsInboundGrnPage />} />
      <Route path="warehouses/waves" element={<WmsWavePickingPage />} />
      <Route path="warehouses/locations" element={<WarehouseLocationsPage />} />
      <Route path="warehouses/yard-dock" element={<YardDockLaborPage />} />
      <Route path="warehouses/replenishment" element={<WmsReplenishmentSlottingPage />} />
      <Route path="warehouses/cross-dock" element={<WmsCrossDockKittingPage />} />
      <Route path="warehouses/cartonization" element={<WmsCartonizationLoadPage />} />
      <Route path="warehouses/labor" element={<WmsLaborStandardsPage />} />
      <Route path="scanning" element={<ScanWorkstationPage />} />
      <Route path="scanning/receiving" element={<ScanInboundReceivingPage />} />
      <Route path="scanning/put-away" element={<ScanPutawayPage />} />
      <Route path="scanning/pick-pack" element={<ScanPickingPackingPage />} />
      <Route path="scanning/cycle-count" element={<ScanCycleCountingPage />} />
      <Route path="scanning/devices" element={<ScanDeviceManagementPage />} />
      <Route path="logistics" element={<LogisticsPage />} />
      <Route path="logistics/freight-audit" element={<TmsFreightAuditClaimsPage />} />
      <Route path="logistics/ndr-rto" element={<LogisticsNdrRtoPage />} />
      <Route path="logistics/trade-compliance" element={<TradeComplianceDocsPage />} />
      <Route path="procurement" element={<ProcurementPage />} />
      <Route path="suppliers" element={<SuppliersPage />} />
      <Route path="suppliers/asn" element={<SupplierAsnPortalPage />} />
      <Route path="suppliers/new" element={<SuppliersPage />} />
      <Route path="catalog" element={<CatalogPage />} />
      <Route path="catalog/channel-health" element={<MarketplaceCatalogHealthPage />} />
      <Route path="catalog/new" element={<ProductEditorPage />} />
      <Route path="catalog/:id/edit" element={<ProductEditorPage />} />
      <Route path="customers" element={<CustomersDashboardPage />} />
      <Route path="customers/store-ops" element={<StoreOpsPage />} />
      <Route path="customers/endless-aisle" element={<StoreEndlessAisleBorisPage />} />
      <Route path="returns" element={<ReturnsPage />} />
      <Route path="billing" element={<BillingReconciliationPage />} />
      <Route path="billing/3pl" element={<ThreePlBillingPage />} />
      <Route path="billing/3pl-rates" element={<ThreePlRateCardsPage />} />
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

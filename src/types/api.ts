import type { PermissionKey, TenantModuleKey, TenantRecord } from './domain';

export interface ApiError {
  code: string;
  message: string;
  details?: string[];
  fieldErrors?: Record<string, string>;
  traceId?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error: ApiError | null;
  timestamp: string;
  requestId?: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface AuthenticatedUser {
  id: string;
  tenantId: string | null;
  email: string;
  fullName: string;
  role: string;
  roles?: string[];
  superAdmin: boolean;
  warehouseScope?: string;
  permissions: PermissionKey[];
  status?: string;
  impersonatedBy?: string | null;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType?: string;
  expiresIn?: number;
  user: AuthenticatedUser;
  tenant?: TenantRecord | null;
  impersonatedBy?: string | null;
}

export interface AuthMeResponse {
  user: AuthenticatedUser;
  tenant: TenantRecord | null;
  impersonatedBy?: string | null;
  workspaces?: Array<{
    id: string;
    code: string;
    name: string;
    plan: string;
    accentColor: string;
    status?: string;
  }>;
}

export interface DashboardSummaryResponse {
  range?: string;
  activeOrdersCount?: number;
  exceptionCount?: number;
  lowStockCount?: number;
  ndrCount?: number;
  totalGmv?: number;
  perfectSla?: number;
  kpis?: {
    totalGmv?: number;
    gmv?: number;
    activeOrders?: number;
    totalOrders?: number;
    exceptionCount?: number;
    blockedExceptionsCount?: number;
    slaCompliancePct?: number;
    perfectSla?: number;
    lowStockCount?: number;
    lowStockSkuCount?: number;
    ndrCount?: number;
    activeShipments?: number;
    inventoryValuation?: number;
  };
  revenueTrend?: Array<{ month: string; revenue: number; forecast: number; slaPct?: number }>;
  revenueVsForecastSeries?: Array<{ month: string; revenue: number; forecast: number; slaPct?: number }>;
  regionalFulfillment?: Array<{ region: string; orders: number; sla?: number }>;
  regionalFulfillmentBreakdown?: Array<{ region: string; orders: number; sla?: number }>;
}

export interface ForecastPoint {
  week: string;
  actual: number | null;
  predicted: number;
  lower?: number;
  upper?: number;
}

export interface ForecastResponse {
  horizon?: string;
  upliftPct?: number;
  mapePct?: number;
  accuracyPct?: number;
  series?: ForecastPoint[];
  points?: ForecastPoint[];
  atRiskSkus?: Array<{
    id?: string;
    sku: string;
    name?: string;
    warehouse: string;
    available: number;
    reorderPoint: number;
    recommendedQty?: number;
    status?: string;
  }>;
}

export interface DashboardWidgetConfig {
  id: 'sla' | 'pick' | 'gmv' | 'carrier';
  title: string;
  wide: boolean;
  enabled: boolean;
  order?: number;
}

export interface CopilotRecommendedAction {
  id?: string;
  type: 'REBALANCE' | 'DRAFT_PO' | 'REATTEMPT_NDR';
  actionType?: 'REBALANCE' | 'DRAFT_PO' | 'REATTEMPT_NDR';
  label: string;
  summary?: string;
  targetIds?: string[];
  targetId?: string;
}

export interface CopilotQueryResponse {
  reply?: string;
  answer?: string;
  message?: string;
  text?: string;
  actions?: CopilotRecommendedAction[];
  action?: CopilotRecommendedAction;
}

export interface CarrierQuote {
  carrier: string;
  service: string;
  transitDays: number;
  cost: number;
  rate?: number;
  totalCost?: number;
  eta?: string;
  slaPct?: number;
}

export interface RfSession {
  id: string;
  sessionId?: string;
  mode: 'PACK_SHIP' | 'PICK_RF' | 'RECEIVE_GRN';
  referenceId: string;
  scannedCounts?: Record<string, number>;
  recommendedBox?: string;
  status?: string;
}

export interface GlobalSearchResult {
  items?: Array<{ type: string; id: string; title: string; subtitle?: string; route?: string }>;
  orders?: Array<{ id: string; orderNumber: string; customer: string; warehouse: string; totalAmount: number; status: string }>;
  inventory?: Array<{ id: string; sku: string; name: string; warehouse: string; available: number }>;
  shipments?: Array<{ id: string; awb: string; carrier: string; orderNumber: string; status: string }>;
  purchaseOrders?: Array<{ id: string; poNumber: string; supplier: string; totalAmount: number; status: string }>;
  products?: Array<{ id: string; sku: string; name: string }>;
  suppliers?: Array<{ id: string; code: string; name: string }>;
  customers?: Array<{ id: string; code: string; name: string }>;
}

export interface PlatformOverviewResponse {
  totalTenants?: number;
  activeTenants?: number;
  suspendedTenants?: number;
  totalMrr?: number;
  totalMonthlyOrders?: number;
  tenants?: TenantRecord[];
  recentAuditLogs?: Array<{
    id: string;
    timestamp: string;
    tenantId: string;
    actorEmail: string;
    actorRole: string;
    action: string;
    target: string;
    severity: 'INFO' | 'SECURITY' | 'GOVERNANCE';
  }>;
}

export interface TenantEntitlementsResponse {
  plan: TenantRecord['plan'];
  mrr: number;
  activeUsers: number;
  seatLimit: number;
  monthlyOrders: number;
  orderQuota: number;
  enabledModules: TenantModuleKey[];
  region?: string;
  customDomain?: string;
}

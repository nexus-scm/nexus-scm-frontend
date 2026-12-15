import { apiClient, downloadAuthenticatedCsv } from './client';
import type {
  ApiResponse,
  AuthMeResponse,
  AuthResponse,
  CarrierQuote,
  CopilotQueryResponse,
  DashboardSummaryResponse,
  DashboardWidgetConfig,
  ForecastResponse,
  GlobalSearchResult,
  PageResponse,
  PlatformOverviewResponse,
  RfSession,
  TenantEntitlementsResponse,
} from '../types/api';
import type {
  AdminAuditEntry,
  ApiCredential,
  BinLocation,
  ChannelBuffers,
  CustomerRecord,
  CycleCountTask,
  DomainEvent,
  InboundGrn,
  InventoryRecord,
  LotBatchRecord,
  PermissionKey,
  PickingWave,
  ProductBundle,
  ProductRecord,
  PurchaseOrderRecord,
  ReturnRecord,
  SalesOrder,
  SettlementRecord,
  ShipmentRecord,
  StockMovement,
  StoreOpsTask,
  SupplierRecord,
  TenantModuleKey,
  TenantRecord,
  TenantUserRecord,
  ThreePlClientBill,
  WarehouseNode,
  WebhookEndpoint,
  WorkflowGraph,
  WorkflowRule,
  YardAppointment,
} from '../types/domain';

type ListOrPage<T> = T[] | PageResponse<T>;

const unwrap = <T,>(promise: Promise<{ data: ApiResponse<T> }>): Promise<T> =>
  promise.then((res) => res.data.data);

export function unwrapList<T>(data: ListOrPage<T> | null | undefined): T[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.content)) return data.content;
  return [];
}

const getList = <T,>(url: string, params?: Record<string, unknown>): Promise<T[]> =>
  unwrap<ListOrPage<T>>(apiClient.get(url, { params })).then(unwrapList);

// 1. Identity, Profile, Workspaces, Notifications & Global Search
export const authApi = {
  login: (email: string, password: string) =>
    unwrap(apiClient.post<ApiResponse<AuthResponse>>('/auth/login', { email, password })),
  refresh: (refreshToken: string) =>
    unwrap(apiClient.post<ApiResponse<AuthResponse>>('/auth/refresh', { refreshToken })),
  logout: (refreshToken: string | null) =>
    unwrap(apiClient.post<ApiResponse<unknown>>('/auth/logout', { refreshToken })),
  forgotPassword: (email: string) =>
    unwrap(apiClient.post<ApiResponse<{ message?: string }>>('/auth/forgot-password', { email })),
  me: () => unwrap(apiClient.get<ApiResponse<AuthMeResponse>>('/auth/me')),
  updateProfile: (payload: { fullName: string; warehouseScope?: string }) =>
    unwrap(apiClient.patch<ApiResponse<unknown>>('/users/me/profile', payload)),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    unwrap(apiClient.post<ApiResponse<unknown>>('/users/me/change-password', payload)),
  listWorkspaces: () =>
    getList<{ id: string; code: string; name: string; plan: string; accentColor: string; status?: string }>('/workspaces'),
  listNotifications: () =>
    getList<{ id: string; title: string; category: string; refId?: string; status: 'PENDING' | 'APPROVED' }>('/notifications'),
  approveNotification: (id: string) =>
    unwrap(apiClient.post<ApiResponse<unknown>>(`/notifications/${id}/approve`)),
  search: (q: string) =>
    unwrap(apiClient.get<ApiResponse<GlobalSearchResult>>('/search', { params: { q } })),
};

// 2. Executive Dashboard
export const dashboardApi = {
  getSummary: (range: '7d' | '30d' | '90d' = '30d') =>
    unwrap(apiClient.get<ApiResponse<DashboardSummaryResponse>>('/dashboard/summary', { params: { range } })),
  rebalanceExceptions: () =>
    unwrap(apiClient.post<ApiResponse<{ rebalancedCount?: number; message?: string }>>('/dashboard/rebalance-exceptions')),
  exportCsv: (range: '7d' | '30d' | '90d' = '30d') =>
    downloadAuthenticatedCsv('/dashboard/export', `nexus-control-tower-${range}.csv`, { range }),
};

// 3. Orders & DOM (OMS)
export const ordersApi = {
  list: (params?: { status?: string; search?: string; page?: number; size?: number }) =>
    getList<SalesOrder>('/orders', { size: 100, ...params }),
  create: (payload: {
    customer: string;
    channel: SalesOrder['channel'];
    warehouse: string;
    priority: SalesOrder['priority'];
    sku?: string;
    productName?: string;
    qty?: number;
    price?: number;
    lines: Array<{ sku: string; name: string; qty: number; price: number }>;
  }) => unwrap(apiClient.post<ApiResponse<SalesOrder>>('/orders', payload)),
  importCsv: (payload: { csv?: string; rows?: Array<Record<string, unknown>> }) =>
    unwrap(
      apiClient.post<ApiResponse<{ importedCount?: number; imported?: number; orders?: SalesOrder[]; failedRows?: Array<{ row: number; reason: string }> }>>(
        '/orders/import-csv',
        payload
      )
    ),
  exportCsv: () => downloadAuthenticatedCsv('/orders/export-csv', 'nexus-oms-orders.csv'),
  allocate: (id: string) => unwrap(apiClient.post<ApiResponse<SalesOrder>>(`/orders/${id}/allocate`)),
  bulkAllocate: (orderIds: string[]) =>
    unwrap(apiClient.post<ApiResponse<{ allocatedCount?: number; processed?: number; orders?: SalesOrder[] }>>('/orders/bulk-allocate', { orderIds })),
  split: (id: string, payload: { targetWarehouse: string; secondaryWarehouse?: string }) =>
    unwrap(apiClient.post<ApiResponse<{ parent?: SalesOrder; child?: SalesOrder; splitOrder?: SalesOrder } | SalesOrder>>(`/orders/${id}/split`, payload)),
  reroute: (id: string, targetWarehouse: string) =>
    unwrap(apiClient.post<ApiResponse<SalesOrder>>(`/orders/${id}/reroute`, { targetWarehouse })),
  ship: (id: string, payload: { carrier: string; service?: string; destination?: string; weightKg?: number; cost?: number; boxType?: string }) =>
    unwrap(apiClient.post<ApiResponse<{ order?: SalesOrder; shipment?: ShipmentRecord }>>(`/orders/${id}/ship`, payload)),
  cancel: (id: string, reason?: string) =>
    unwrap(apiClient.post<ApiResponse<SalesOrder>>(`/orders/${id}/cancel`, { reason: reason || 'Cancelled via OMS Console' })),
  getInvoiceDocument: (id: string) =>
    unwrap(apiClient.get<ApiResponse<{ order?: SalesOrder; [k: string]: unknown }>>(`/orders/${id}/documents/invoice`)),
};

// 4. Unified Inventory & FEFO (IMS)
export const inventoryApi = {
  list: (params?: { tab?: string; warehouse?: string; search?: string; size?: number }) =>
    getList<InventoryRecord>('/inventory', { size: 100, ...params }),
  importCsv: (payload: { csv?: string; rows?: Array<Record<string, unknown>> }) =>
    unwrap(
      apiClient.post<ApiResponse<{ importedCount?: number; imported?: number; failedRows?: Array<{ row: number; reason: string }> }>>(
        '/inventory/import-csv',
        payload
      )
    ),
  adjust: (id: string, payload: { delta: number; reason: string }) =>
    unwrap(apiClient.post<ApiResponse<InventoryRecord>>(`/inventory/${id}/adjust`, payload)),
  transfer: (payload: { sku: string; fromWarehouse: string; toWarehouse: string; qty: number }) =>
    unwrap(apiClient.post<ApiResponse<unknown>>('/inventory/transfer', payload)),
  updateChannelBuffers: (id: string, buffers: ChannelBuffers) =>
    unwrap(apiClient.patch<ApiResponse<InventoryRecord>>(`/inventory/${id}/channel-buffers`, buffers)),
  listLots: () => getList<LotBatchRecord>('/inventory/lots', { size: 100 }),
  createLot: (payload: Omit<LotBatchRecord, 'id'>) =>
    unwrap(apiClient.post<ApiResponse<LotBatchRecord>>('/inventory/lots', payload)),
  quarantineLot: (id: string, reason = 'Manual QA Hold') =>
    unwrap(apiClient.post<ApiResponse<LotBatchRecord>>(`/inventory/lots/${id}/quarantine`, { reason })),
  releaseLot: (id: string) =>
    unwrap(apiClient.post<ApiResponse<LotBatchRecord>>(`/inventory/lots/${id}/release`)),
  listBundles: () => getList<ProductBundle>('/inventory/bundles', { size: 100 }),
  createBundle: (payload: Omit<ProductBundle, 'id'>) =>
    unwrap(apiClient.post<ApiResponse<ProductBundle>>('/inventory/bundles', payload)),
  listCycleCounts: () => getList<CycleCountTask>('/inventory/cycle-counts', { size: 100 }),
  createCycleCount: (payload: {
    warehouse: string;
    binLocation: string;
    sku: string;
    productName?: string;
    assignedTo: string;
  }) => unwrap(apiClient.post<ApiResponse<CycleCountTask>>('/inventory/cycle-counts', payload)),
  submitCycleCount: (id: string, countedQty: number) =>
    unwrap(apiClient.post<ApiResponse<CycleCountTask>>(`/inventory/cycle-counts/${id}/submit`, { countedQty })),
  approveCycleCount: (id: string) =>
    unwrap(apiClient.post<ApiResponse<CycleCountTask>>(`/inventory/cycle-counts/${id}/approve`)),
  recountCycleCount: (id: string) =>
    unwrap(apiClient.post<ApiResponse<CycleCountTask>>(`/inventory/cycle-counts/${id}/recount`)),
  listMovements: () => getList<StockMovement>('/inventory/movements', { size: 100 }),
  draftReorderPo: (id: string) =>
    unwrap(apiClient.post<ApiResponse<PurchaseOrderRecord>>(`/inventory/${id}/draft-reorder-po`)),
};

// 5. WMS Control Tower, Yard, GRN, Waves & Bins
export const wmsApi = {
  listWarehouses: () => getList<WarehouseNode>('/warehouses', { size: 100 }),
  createWarehouse: (payload: Partial<WarehouseNode>) =>
    unwrap(apiClient.post<ApiResponse<WarehouseNode>>('/warehouses', payload)),
  updateWarehouse: (id: string, payload: Partial<WarehouseNode>) =>
    unwrap(apiClient.patch<ApiResponse<WarehouseNode>>(`/warehouses/${id}`, payload)),
  listYardAppointments: () => getList<YardAppointment>('/wms/yard-appointments', { size: 100 }),
  createYardAppointment: (payload: Omit<YardAppointment, 'id' | 'appointmentNumber' | 'status'>) =>
    unwrap(apiClient.post<ApiResponse<YardAppointment>>('/wms/yard-appointments', payload)),
  advanceYardAppointment: (id: string) =>
    unwrap(apiClient.patch<ApiResponse<YardAppointment>>(`/wms/yard-appointments/${id}/advance`)),
  listGrns: () => getList<InboundGrn>('/wms/grns', { size: 100 }),
  createGrn: (payload: { poId: string; dock: string }) =>
    unwrap(apiClient.post<ApiResponse<InboundGrn>>('/wms/grns', payload)),
  putawayGrn: (id: string, payload: { putawayBin: string; receivedQty?: number }) =>
    unwrap(apiClient.post<ApiResponse<InboundGrn>>(`/wms/grns/${id}/putaway`, payload)),
  listWaves: () => getList<PickingWave>('/wms/waves', { size: 100 }),
  createWave: (payload: {
    warehouse: string;
    zone: string;
    pickerTeam: string;
    strategy: PickingWave['strategy'];
    orderIds: string[];
  }) => unwrap(apiClient.post<ApiResponse<PickingWave>>('/wms/waves', payload)),
  advanceWave: (id: string) => unwrap(apiClient.patch<ApiResponse<PickingWave>>(`/wms/waves/${id}/advance`)),
  getPickList: (id: string) =>
    unwrap(apiClient.get<ApiResponse<{ wave?: PickingWave; orders?: SalesOrder[] }>>(`/wms/waves/${id}/pick-list`)),
  listBins: () => getList<BinLocation>('/wms/bins', { size: 100 }),
  createBin: (payload: Omit<BinLocation, 'id'>) =>
    unwrap(apiClient.post<ApiResponse<BinLocation>>('/wms/bins', payload)),
  updateBin: (id: string, payload: Partial<BinLocation>) =>
    unwrap(apiClient.patch<ApiResponse<BinLocation>>(`/wms/bins/${id}`, payload)),
};

// 6. RF Pack-Ship Station
export const rfApi = {
  getQueue: (mode: 'PACK_SHIP' | 'PICK_RF' | 'RECEIVE_GRN' = 'PACK_SHIP') =>
    unwrap(apiClient.get<ApiResponse<{ orders?: SalesOrder[]; grns?: InboundGrn[]; waves?: PickingWave[] } | SalesOrder[]>>('/wms/rf/queue', { params: { mode } })),
  createSession: (payload: { mode: 'PACK_SHIP' | 'PICK_RF' | 'RECEIVE_GRN'; referenceId: string; orderId?: string }) =>
    unwrap(apiClient.post<ApiResponse<RfSession>>('/wms/rf/sessions', payload)),
  scan: (sessionId: string, payload: { barcode: string; qty?: number }) =>
    unwrap(
      apiClient.post<ApiResponse<{ sku?: string; scannedQty?: number; requiredQty?: number; scannedCounts?: Record<string, number>; message?: string }>>(
        `/wms/rf/sessions/${sessionId}/scan`,
        payload
      )
    ),
  quoteRates: (payload: { weightKg: number; originWarehouse?: string; destination?: string }) =>
    unwrap(apiClient.post<ApiResponse<CarrierQuote[] | { quotes?: CarrierQuote[]; rates?: CarrierQuote[] }>>('/wms/rf/quote-rates', payload)),
  sealShip: (
    sessionId: string,
    payload: { boxType: string; weightKg: number; carrier: string; service: string; destination?: string; cost?: number }
  ) =>
    unwrap(
      apiClient.post<ApiResponse<{ shipment?: ShipmentRecord; order?: SalesOrder } | ShipmentRecord>>(
        `/wms/rf/sessions/${sessionId}/seal-ship`,
        payload
      )
    ),
};

// 7. Logistics & TMS
export const logisticsApi = {
  listShipments: (params?: { status?: string; search?: string; size?: number }) =>
    getList<ShipmentRecord>('/logistics/shipments', { size: 100, ...params }),
  createShipment: (payload: {
    orderId?: string;
    orderNumber: string;
    carrier: string;
    service: string;
    destination: string;
    weightKg: number;
    cost: number;
  }) => unwrap(apiClient.post<ApiResponse<ShipmentRecord>>('/logistics/shipments', payload)),
  rateShop: (payload: { originWarehouse?: string; destination: string; weightKg: number }) =>
    unwrap(apiClient.post<ApiResponse<CarrierQuote[] | { quotes?: CarrierQuote[]; rates?: CarrierQuote[] }>>('/logistics/rate-shop', payload)),
  closeManifest: (manifestCode: string) =>
    unwrap(apiClient.post<ApiResponse<{ manifestCode?: string; shipments?: ShipmentRecord[] }>>(`/logistics/manifests/${encodeURIComponent(manifestCode)}/close`)),
  getLabel: (id: string) =>
    unwrap(apiClient.get<ApiResponse<{ shipment?: ShipmentRecord; order?: SalesOrder }>>(`/logistics/shipments/${id}/label`)),
  resolveNdr: (id: string, payload: { action: 'REATTEMPT' | 'DELIVERED' | 'CONVERT_RTO'; notes?: string }) =>
    unwrap(apiClient.post<ApiResponse<{ shipment?: ShipmentRecord; rma?: ReturnRecord } | ShipmentRecord>>(`/logistics/shipments/${id}/ndr-resolve`, payload)),
};

// 8. Procurement & Suppliers
export const procurementApi = {
  listPos: () => getList<PurchaseOrderRecord>('/procurement/purchase-orders', { size: 100 }),
  createPo: (payload: { supplier: string; warehouse: string; sku: string; qty: number; totalAmount: number }) =>
    unwrap(apiClient.post<ApiResponse<PurchaseOrderRecord>>('/procurement/purchase-orders', payload)),
  approvePo: (id: string) =>
    unwrap(apiClient.post<ApiResponse<PurchaseOrderRecord>>(`/procurement/purchase-orders/${id}/approve`)),
  sendAsn: (id: string, dock: string) =>
    unwrap(apiClient.post<ApiResponse<InboundGrn>>(`/procurement/purchase-orders/${id}/send-asn`, { dock })),
  threeWayMatch: (id: string, payload: { invoiceNumber: string; invoiceAmount: number; invoiceQty: number }) =>
    unwrap(apiClient.post<ApiResponse<PurchaseOrderRecord>>(`/procurement/purchase-orders/${id}/three-way-match`, payload)),
  exportPosCsv: () =>
    downloadAuthenticatedCsv('/procurement/purchase-orders/export-csv', 'nexus-purchase-orders.csv'),
  listSuppliers: () => getList<SupplierRecord>('/suppliers', { size: 100 }),
  createSupplier: (payload: Omit<SupplierRecord, 'id' | 'onTimePct' | 'qualityScore' | 'activePos' | 'status'>) =>
    unwrap(apiClient.post<ApiResponse<SupplierRecord>>('/suppliers', payload)),
  updateSupplier: (id: string, payload: Partial<SupplierRecord>) =>
    unwrap(apiClient.patch<ApiResponse<SupplierRecord>>(`/suppliers/${id}`, payload)),
};

// 9. PIM Catalog
export const catalogApi = {
  listProducts: () => getList<ProductRecord>('/catalog/products', { size: 100 }),
  getProduct: (id: string) => unwrap(apiClient.get<ApiResponse<ProductRecord>>(`/catalog/products/${id}`)),
  createProduct: (payload: Omit<ProductRecord, 'id' | 'lastSynced'>) =>
    unwrap(apiClient.post<ApiResponse<ProductRecord>>('/catalog/products', payload)),
  updateProduct: (id: string, payload: Partial<ProductRecord>) =>
    unwrap(apiClient.put<ApiResponse<ProductRecord>>(`/catalog/products/${id}`, payload)),
  syndicateProduct: (id: string) =>
    unwrap(apiClient.post<ApiResponse<ProductRecord>>(`/catalog/products/${id}/syndicate`)),
  exportCsv: () => downloadAuthenticatedCsv('/catalog/products/export-csv', 'nexus-pim-catalog.csv'),
};

// 10. Customers & Store Ops
export const customersApi = {
  listCustomers: () => getList<CustomerRecord>('/customers', { size: 100 }),
  createCustomer: (payload: Omit<CustomerRecord, 'id' | 'ordersYtd' | 'creditUsed' | 'status'>) =>
    unwrap(apiClient.post<ApiResponse<CustomerRecord>>('/customers', payload)),
  updateCustomer: (id: string, payload: Partial<CustomerRecord>) =>
    unwrap(apiClient.patch<ApiResponse<CustomerRecord>>(`/customers/${id}`, payload)),
  listStoreTasks: () => getList<StoreOpsTask>('/store-ops/tasks', { size: 100 }),
  createStoreTask: (payload: Omit<StoreOpsTask, 'id' | 'ticket' | 'status'>) =>
    unwrap(apiClient.post<ApiResponse<StoreOpsTask>>('/store-ops/tasks', payload)),
  advanceStoreTask: (id: string) =>
    unwrap(apiClient.patch<ApiResponse<StoreOpsTask>>(`/store-ops/tasks/${id}/advance`)),
};

// 11. Returns & RMA
export const returnsApi = {
  list: () => getList<ReturnRecord>('/returns', { size: 100 }),
  create: (payload: { orderNumber: string; sku: string; warehouse: string; reason: string; qty: number; refundAmount: number }) =>
    unwrap(apiClient.post<ApiResponse<ReturnRecord>>('/returns', payload)),
  submitQc: (id: string, qcStatus: 'PASSED' | 'FAILED') =>
    unwrap(apiClient.post<ApiResponse<ReturnRecord>>(`/returns/${id}/qc`, { qcStatus, decision: qcStatus })),
};

// 12. Billing, Settlements & 3PL
export const billingApi = {
  listSettlements: () => getList<SettlementRecord>('/billing/settlements', { size: 100 }),
  reconcileSettlement: (id: string) =>
    unwrap(apiClient.post<ApiResponse<SettlementRecord>>(`/billing/settlements/${id}/reconcile`)),
  disputeSettlement: (id: string, disputeNote: string) =>
    unwrap(apiClient.post<ApiResponse<SettlementRecord>>(`/billing/settlements/${id}/dispute`, { disputeNote })),
  listThreePl: () => getList<ThreePlClientBill>('/billing/3pl', { size: 100 }),
  advanceThreePl: (id: string) =>
    unwrap(apiClient.post<ApiResponse<ThreePlClientBill>>(`/billing/3pl/${id}/advance`)),
};

// 13. Analytics, Forecast & Dashboard Builder
export const analyticsApi = {
  getForecast: (horizon: '4w' | '6w' | '12w' = '6w', upliftPct = 0) =>
    unwrap(apiClient.get<ApiResponse<ForecastResponse>>('/analytics/forecast', { params: { horizon, upliftPct } })),
  autoDraftPos: () =>
    unwrap(apiClient.post<ApiResponse<{ draftedCount?: number; purchaseOrders?: PurchaseOrderRecord[] }>>('/analytics/forecast/auto-draft-pos')),
  getDashboardLayout: () =>
    unwrap(apiClient.get<ApiResponse<{ widgets?: DashboardWidgetConfig[] } | DashboardWidgetConfig[]>>('/analytics/dashboard-layout')),
  saveDashboardLayout: (widgets: DashboardWidgetConfig[]) =>
    unwrap(apiClient.put<ApiResponse<{ widgets?: DashboardWidgetConfig[] } | DashboardWidgetConfig[]>>('/analytics/dashboard-layout', { widgets })),
};

// 14. AI Copilot
export const copilotApi = {
  query: (prompt: string) =>
    unwrap(apiClient.post<ApiResponse<CopilotQueryResponse>>('/copilot/query', { prompt })),
  execute: (payload: { actionType: 'REBALANCE' | 'DRAFT_PO' | 'REATTEMPT_NDR'; targetIds?: string[] }) =>
    unwrap(apiClient.post<ApiResponse<{ message?: string; summary?: string }>>('/copilot/execute', payload)),
};

// 15. Visual Workflows
export const workflowApi = {
  getGraph: () => unwrap(apiClient.get<ApiResponse<WorkflowGraph & { version?: string }>>('/workflows/graph')),
  saveGraph: (payload: WorkflowGraph & { version?: string }) =>
    unwrap(apiClient.put<ApiResponse<WorkflowGraph & { version?: string }>>('/workflows/graph', payload)),
  simulateGraph: (sampleEvent?: Record<string, unknown>) =>
    unwrap(apiClient.post<ApiResponse<{ trace?: Array<{ nodeId: string; title?: string; status?: string }>; traversedNodeIds?: string[] }>>('/workflows/graph/simulate', sampleEvent ? { sampleEvent } : {})),
  listRules: () => getList<WorkflowRule>('/workflows/rules', { size: 100 }),
  toggleRule: (id: string) =>
    unwrap(apiClient.patch<ApiResponse<WorkflowRule>>(`/workflows/rules/${id}/toggle`)),
};

// 16. Integration Hub
export const integrationApi = {
  listEvents: () => getList<DomainEvent>('/integrations/events', { size: 100 }),
  replayEvent: (id: string) =>
    unwrap(apiClient.post<ApiResponse<DomainEvent>>(`/integrations/events/${id}/replay`)),
  listWebhooks: () => getList<WebhookEndpoint>('/integrations/webhooks', { size: 100 }),
  createWebhook: (payload: { name: string; event: string; url: string }) =>
    unwrap(apiClient.post<ApiResponse<WebhookEndpoint>>('/integrations/webhooks', payload)),
  retryWebhook: (id: string) =>
    unwrap(apiClient.post<ApiResponse<WebhookEndpoint>>(`/integrations/webhooks/${id}/retry`)),
  listCredentials: () => getList<ApiCredential>('/integrations/credentials', { size: 100 }),
  createCredential: (payload: { label: string; scopes: string }) =>
    unwrap(
      apiClient.post<ApiResponse<ApiCredential & { secret?: string; rawKey?: string; apiKey?: string }>>(
        '/integrations/credentials',
        payload
      )
    ),
  revokeCredential: (id: string) =>
    unwrap(apiClient.post<ApiResponse<ApiCredential>>(`/integrations/credentials/${id}/revoke`)),
};

// 17. Client Tenant Admin
export const adminApi = {
  listUsers: () => getList<TenantUserRecord>('/admin/users', { size: 100 }),
  inviteUser: (payload: { fullName: string; email: string; role: string; warehouseScope: string }) =>
    unwrap(apiClient.post<ApiResponse<TenantUserRecord>>('/admin/users/invite', payload)),
  updateUser: (id: string, payload: { role?: string; warehouseScope?: string; status?: TenantUserRecord['status'] }) =>
    unwrap(apiClient.patch<ApiResponse<TenantUserRecord>>(`/admin/users/${id}`, payload)),
  revokeUserSessions: (id: string) =>
    unwrap(apiClient.post<ApiResponse<unknown>>(`/admin/users/${id}/revoke-sessions`)),
  getRbac: () =>
    unwrap(apiClient.get<ApiResponse<Record<string, Record<PermissionKey, boolean>>>>('/admin/rbac')),
  updateRbac: (payload: { role: string; permission: PermissionKey; enabled: boolean }) =>
    unwrap(apiClient.put<ApiResponse<Record<string, Record<PermissionKey, boolean>>>>('/admin/rbac', payload)),
  updateBranding: (payload: {
    portalName?: string;
    customDomain?: string;
    accentColor?: string;
    ssoEnabled?: boolean;
    mfaRequired?: boolean;
  }) => unwrap(apiClient.put<ApiResponse<TenantRecord>>('/admin/branding', payload)),
  getEntitlements: () =>
    unwrap(apiClient.get<ApiResponse<TenantEntitlementsResponse>>('/admin/entitlements')),
  listAuditLogs: () => getList<AdminAuditEntry>('/admin/audit-logs', { size: 100 }),
  exportAuditLogsCsv: () => downloadAuthenticatedCsv('/admin/audit-logs/export-csv', 'nexus-security-audit.csv'),
};

// 18. Platform Super Admin
export const platformApi = {
  getOverview: () => unwrap(apiClient.get<ApiResponse<PlatformOverviewResponse>>('/platform/overview')),
  listTenants: () => getList<TenantRecord>('/platform/tenants', { size: 100 }),
  createTenant: (payload: {
    code: string;
    name: string;
    portalName: string;
    accentColor: string;
    plan: TenantRecord['plan'];
    region: string;
    seatLimit: number;
    orderQuota: number;
    mrr: number;
    customDomain: string;
    ssoEnabled: boolean;
    mfaRequired: boolean;
    enabledModules: TenantModuleKey[];
    initialAdminEmail?: string;
    initialAdminName?: string;
  }) => unwrap(apiClient.post<ApiResponse<TenantRecord>>('/platform/tenants', payload)),
  updateTenantStatus: (id: string, status: TenantRecord['status']) =>
    unwrap(apiClient.patch<ApiResponse<TenantRecord>>(`/platform/tenants/${id}/status`, { status })),
  updateTenantBranding: (
    id: string,
    payload: { portalName?: string; customDomain?: string; accentColor?: string; ssoEnabled?: boolean; mfaRequired?: boolean }
  ) => unwrap(apiClient.patch<ApiResponse<TenantRecord>>(`/platform/tenants/${id}/branding`, payload)),
  updateTenantModules: (id: string, enabledModules: TenantModuleKey[]) =>
    unwrap(apiClient.patch<ApiResponse<TenantRecord>>(`/platform/tenants/${id}/modules`, { enabledModules })),
  updateTenantSubscription: (
    id: string,
    payload: { plan: TenantRecord['plan']; mrr: number; orderQuota: number; seatLimit: number }
  ) => unwrap(apiClient.patch<ApiResponse<TenantRecord>>(`/platform/tenants/${id}/subscription`, payload)),
  impersonateTenant: (id: string) =>
    unwrap(apiClient.post<ApiResponse<AuthResponse>>(`/platform/tenants/${id}/impersonate`)),
  exitImpersonation: () =>
    unwrap(apiClient.post<ApiResponse<unknown>>('/platform/impersonation/exit')),
  listAuditLogs: () => getList<AdminAuditEntry>('/platform/audit-logs', { size: 100 }),
};

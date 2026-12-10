import { apiClient } from './client';
import type {
  ApiResponse,
  AuditEventDto,
  AuthResponse,
  CarrierDto,
  CustomerDto,
  DashboardKpis,
  InventoryDto,
  OrderDto,
  PageResponse,
  ProductDto,
  PurchaseOrderDto,
  ReturnDto,
  SettlementDto,
  ShipmentDto,
  SupplierDto,
  TenantDto,
  UserProfile,
  WarehouseDto,
  WaveDto,
  WebhookDto,
  WorkflowDto,
} from '../types/api';

const unwrap = <T,>(promise: Promise<{ data: ApiResponse<T> }>) => promise.then((r) => r.data.data);

export const authApi = {
  login: (email: string, password: string) =>
    unwrap(apiClient.post<ApiResponse<AuthResponse>>('/auth/login', { email, password })),
  logout: (refreshToken: string | null) =>
    unwrap(apiClient.post<ApiResponse<void>>('/auth/logout', { refreshToken })),
  me: () => unwrap(apiClient.get<ApiResponse<UserProfile>>('/auth/me')),
};

export const platformApi = {
  listTenants: (page = 0, size = 25) =>
    unwrap(apiClient.get<ApiResponse<PageResponse<TenantDto>>>('/platform/tenants', { params: { page, size } })),
  createTenant: (payload: { code: string; name: string; planTier?: string; timezone?: string; currency?: string; enabledModules?: string[] }) =>
    unwrap(apiClient.post<ApiResponse<TenantDto>>('/platform/tenants', payload)),
  updateTenantStatus: (id: string, status: string) =>
    unwrap(apiClient.patch<ApiResponse<TenantDto>>(`/platform/tenants/${id}/status`, { status })),
};

export const tenantApi = {
  getSettings: () => unwrap(apiClient.get<ApiResponse<TenantDto>>('/tenant/settings')),
  updateSettings: (payload: Partial<TenantDto>) => unwrap(apiClient.put<ApiResponse<TenantDto>>('/tenant/settings', payload)),
  listUsers: (page = 0, size = 25) =>
    unwrap(apiClient.get<ApiResponse<PageResponse<UserProfile>>>('/users', { params: { page, size } })),
  createUser: (payload: { email: string; fullName: string; password: string; roles: string[] }) =>
    unwrap(apiClient.post<ApiResponse<UserProfile>>('/users', payload)),
};

export const analyticsApi = {
  getDashboard: () => unwrap(apiClient.get<ApiResponse<DashboardKpis>>('/analytics/dashboard')),
  exportOrdersCsvUrl: () => `${apiClient.defaults.baseURL}/analytics/reports/orders.csv`,
};

export const ordersApi = {
  list: (status?: string, page = 0, size = 25) =>
    unwrap(apiClient.get<ApiResponse<PageResponse<OrderDto>>>('/orders', { params: { status: status || undefined, page, size } })),
  create: (payload: { channel: string; customerName: string; warehouseId?: string; currency?: string; items: Array<{ sku: string; productName: string; quantity: number; unitPrice: number }> }) =>
    unwrap(apiClient.post<ApiResponse<OrderDto>>('/orders', payload)),
  allocate: (id: string, warehouseId?: string) =>
    unwrap(apiClient.post<ApiResponse<OrderDto>>(`/orders/${id}/allocate`, warehouseId ? { warehouseId } : {})),
  updateStatus: (id: string, status: string, reason?: string) =>
    unwrap(apiClient.patch<ApiResponse<OrderDto>>(`/orders/${id}/status`, { status, reason })),
};

export const inventoryApi = {
  list: (sku?: string, page = 0, size = 25) =>
    unwrap(apiClient.get<ApiResponse<PageResponse<InventoryDto>>>('/inventory', { params: { sku: sku || undefined, page, size } })),
  adjust: (payload: { warehouseId: string; sku: string; quantityDelta: number; batchNumber?: string; reason: string }) =>
    unwrap(apiClient.post<ApiResponse<InventoryDto>>('/inventory/adjustments', payload)),
  lowStock: () => unwrap(apiClient.get<ApiResponse<InventoryDto[]>>('/inventory/replenishment')),
};

export const warehouseApi = {
  list: (page = 0, size = 25) =>
    unwrap(apiClient.get<ApiResponse<PageResponse<WarehouseDto>>>('/warehouses', { params: { page, size } })),
  create: (payload: { code: string; name: string; zonesCount: number; pickStrategy: string }) =>
    unwrap(apiClient.post<ApiResponse<WarehouseDto>>('/warehouses', payload)),
  listWaves: (warehouseId: string, page = 0, size = 25) =>
    unwrap(apiClient.get<ApiResponse<PageResponse<WaveDto>>>(`/warehouses/${warehouseId}/waves`, { params: { page, size } })),
  createWave: (warehouseId: string, payload: { waveNumber?: string; orderCount: number }) =>
    unwrap(apiClient.post<ApiResponse<WaveDto>>(`/warehouses/${warehouseId}/waves`, payload)),
  releaseWave: (warehouseId: string, waveId: string) =>
    unwrap(apiClient.post<ApiResponse<WaveDto>>(`/warehouses/${warehouseId}/waves/${waveId}/release`)),
};

export const logisticsApi = {
  listCarriers: () => unwrap(apiClient.get<ApiResponse<CarrierDto[]>>('/logistics/carriers')),
  createCarrier: (payload: { code: string; name: string; serviceLevel: string }) =>
    unwrap(apiClient.post<ApiResponse<CarrierDto>>('/logistics/carriers', payload)),
  listShipments: (status?: string, page = 0, size = 25) =>
    unwrap(apiClient.get<ApiResponse<PageResponse<ShipmentDto>>>('/logistics/shipments', { params: { status: status || undefined, page, size } })),
  createShipment: (payload: { orderId: string; carrierId: string; awbNumber?: string; manifestNumber?: string; reversePickup?: boolean }) =>
    unwrap(apiClient.post<ApiResponse<ShipmentDto>>('/logistics/shipments', payload)),
  updateShipmentStatus: (id: string, status: string, ndrReason?: string) =>
    unwrap(apiClient.patch<ApiResponse<ShipmentDto>>(`/logistics/shipments/${id}/status`, { status, ndrReason })),
};

export const procurementApi = {
  list: (page = 0, size = 25) =>
    unwrap(apiClient.get<ApiResponse<PageResponse<PurchaseOrderDto>>>('/procurement/purchase-orders', { params: { page, size } })),
  create: (payload: { supplierId: string; supplierName: string; warehouseId: string; items: Array<{ sku: string; productName: string; orderedQty: number; unitCost: number }> }) =>
    unwrap(apiClient.post<ApiResponse<PurchaseOrderDto>>('/procurement/purchase-orders', payload)),
  approve: (id: string) =>
    unwrap(apiClient.post<ApiResponse<PurchaseOrderDto>>(`/procurement/purchase-orders/${id}/approve`)),
};

export const supplierApi = {
  list: (page = 0, size = 25) =>
    unwrap(apiClient.get<ApiResponse<PageResponse<SupplierDto>>>('/suppliers', { params: { page, size } })),
  create: (payload: { code: string; name: string; email?: string; phone?: string; leadTimeDays: number }) =>
    unwrap(apiClient.post<ApiResponse<SupplierDto>>('/suppliers', payload)),
};

export const productApi = {
  list: (page = 0, size = 25) =>
    unwrap(apiClient.get<ApiResponse<PageResponse<ProductDto>>>('/products', { params: { page, size } })),
  create: (payload: { sku: string; name: string; category?: string; brand?: string; uom?: string; unitPrice: number; costPrice: number; channels?: string }) =>
    unwrap(apiClient.post<ApiResponse<ProductDto>>('/products', payload)),
};

export const customerApi = {
  list: (page = 0, size = 25) =>
    unwrap(apiClient.get<ApiResponse<PageResponse<CustomerDto>>>('/customers', { params: { page, size } })),
  create: (payload: { code: string; name: string; customerType: string; email?: string; tier?: string; creditLimit?: number }) =>
    unwrap(apiClient.post<ApiResponse<CustomerDto>>('/customers', payload)),
};

export const returnsApi = {
  list: (page = 0, size = 25) =>
    unwrap(apiClient.get<ApiResponse<PageResponse<ReturnDto>>>('/returns', { params: { page, size } })),
  create: (payload: { orderId: string; warehouseId: string; sku: string; quantity: number; reason?: string; refundAmount?: number }) =>
    unwrap(apiClient.post<ApiResponse<ReturnDto>>('/returns', payload)),
  inspectQc: (id: string, passed: boolean) =>
    unwrap(apiClient.patch<ApiResponse<ReturnDto>>(`/returns/${id}/qc`, { passed })),
  restock: (id: string) =>
    unwrap(apiClient.post<ApiResponse<ReturnDto>>(`/returns/${id}/restock`)),
};

export const billingApi = {
  list: (page = 0, size = 25) =>
    unwrap(apiClient.get<ApiResponse<PageResponse<SettlementDto>>>('/billing/settlements', { params: { page, size } })),
  create: (payload: { settlementType: string; partnerName: string; grossAmount: number; feeAmount: number }) =>
    unwrap(apiClient.post<ApiResponse<SettlementDto>>('/billing/settlements', payload)),
  approve: (id: string) =>
    unwrap(apiClient.post<ApiResponse<SettlementDto>>(`/billing/settlements/${id}/approve`)),
};

export const workflowApi = {
  list: () => unwrap(apiClient.get<ApiResponse<WorkflowDto[]>>('/workflows')),
  create: (payload: { name: string; triggerEvent: string; conditionExpr?: string; actionType: string; approvalStage?: string }) =>
    unwrap(apiClient.post<ApiResponse<WorkflowDto>>('/workflows', payload)),
  execute: (id: string) => unwrap(apiClient.post<ApiResponse<WorkflowDto>>(`/workflows/${id}/execute`)),
};

export const integrationApi = {
  listWebhooks: () => unwrap(apiClient.get<ApiResponse<WebhookDto[]>>('/integrations/webhooks')),
  registerWebhook: (payload: { name: string; eventType: string; targetUrl: string }) =>
    unwrap(apiClient.post<ApiResponse<WebhookDto>>('/integrations/webhooks', payload)),
  retryWebhook: (id: string) => unwrap(apiClient.post<ApiResponse<WebhookDto>>(`/integrations/webhooks/${id}/retry`)),
};

export const auditApi = {
  list: (category?: string, page = 0, size = 25) =>
    unwrap(apiClient.get<ApiResponse<PageResponse<AuditEventDto>>>('/audit/logs', { params: { category: category || undefined, page, size } })),
};

export interface ApiError {
  code: string;
  message: string;
  details?: string[];
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: ApiError;
  timestamp: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface UserProfile {
  id: string;
  tenantId: string | null;
  email: string;
  fullName: string;
  superAdmin: boolean;
  status: string;
  roles: string[];
  permissions: string[];
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: UserProfile;
}

export interface TenantDto {
  id: string;
  code: string;
  name: string;
  status: string;
  planTier: string;
  primaryColor: string;
  logoUrl?: string;
  timezone: string;
  currency: string;
  enabledModules: string[];
  createdAt: string;
}

export interface DashboardKpis {
  totalOrders: number;
  pendingOrders: number;
  exceptionOrders: number;
  totalRevenue: number;
  totalSkusInStock: number;
  lowStockSkus: number;
  activeShipments: number;
  openPurchaseOrders: number;
}

export interface OrderItemDto {
  id: string;
  sku: string;
  productName: string;
  quantity: number;
  allocatedQty: number;
  unitPrice: number;
}

export interface OrderDto {
  id: string;
  orderNumber: string;
  channel: string;
  customerId?: string;
  customerName: string;
  warehouseId?: string;
  status: string;
  totalAmount: number;
  currency: string;
  exceptionReason?: string;
  items: OrderItemDto[];
  createdAt: string;
}

export interface InventoryDto {
  id: string;
  warehouseId: string;
  sku: string;
  batchNumber?: string;
  serialNumber?: string;
  expiryDate?: string;
  onHandQty: number;
  reservedQty: number;
  availableQty: number;
  reorderPoint: number;
}

export interface WarehouseDto {
  id: string;
  facilityId?: string;
  code: string;
  name: string;
  zonesCount: number;
  pickStrategy: string;
  active: boolean;
}

export interface WaveDto {
  id: string;
  warehouseId: string;
  waveNumber: string;
  status: string;
  orderCount: number;
  releasedAt?: string;
}

export interface CarrierDto {
  id: string;
  code: string;
  name: string;
  serviceLevel: string;
  active: boolean;
}

export interface ShipmentDto {
  id: string;
  orderId: string;
  carrierId: string;
  awbNumber: string;
  manifestNumber?: string;
  status: string;
  ndrReason?: string;
  reversePickup: boolean;
  createdAt: string;
}

export interface PurchaseOrderDto {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  warehouseId: string;
  status: string;
  totalAmount: number;
  currency: string;
  expectedDelivery?: string;
  invoiceNumber?: string;
  invoiceAmount?: number;
  createdAt: string;
}

export interface SupplierDto {
  id: string;
  code: string;
  name: string;
  email?: string;
  phone?: string;
  leadTimeDays: number;
  onTimeRate: number;
  qualityScore: number;
  status: string;
}

export interface ProductDto {
  id: string;
  sku: string;
  name: string;
  category?: string;
  brand?: string;
  uom: string;
  unitPrice: number;
  costPrice: number;
  channels: string;
  status: string;
}

export interface CustomerDto {
  id: string;
  code: string;
  name: string;
  customerType: string;
  email?: string;
  phone?: string;
  tier: string;
  creditLimit: number;
  active: boolean;
}

export interface ReturnDto {
  id: string;
  rmaNumber: string;
  orderId: string;
  warehouseId: string;
  sku: string;
  quantity: number;
  reason?: string;
  refundAmount: number;
  status: string;
  createdAt: string;
}

export interface SettlementDto {
  id: string;
  settlementRef: string;
  settlementType: string;
  partnerName: string;
  grossAmount: number;
  feeAmount: number;
  netAmount: number;
  currency: string;
  status: string;
  approvedAt?: string;
  createdAt: string;
}

export interface WorkflowDto {
  id: string;
  name: string;
  triggerEvent: string;
  conditionExpr?: string;
  actionType: string;
  approvalStage?: string;
  active: boolean;
  executionCount: number;
}

export interface WebhookDto {
  id: string;
  name: string;
  eventType: string;
  targetUrl: string;
  status: string;
  retryCount: number;
}

export interface AuditEventDto {
  id: string;
  tenantId?: string;
  actorUsername: string;
  category: string;
  action: string;
  resourceType?: string;
  resourceId?: string;
  details?: string;
  createdAt: string;
}

export interface SalesOrder {
  id: string;
  orderNumber: string;
  channel: 'Shopify' | 'Amazon' | 'B2B EDI' | 'Direct';
  customer: string;
  warehouse: string;
  itemsCount: number;
  totalAmount: number;
  slaDeadline: string;
  status: 'NEW' | 'ALLOCATED' | 'PARTIALLY_ALLOCATED' | 'PICKING' | 'SHIPPED' | 'DELIVERED' | 'EXCEPTION';
  exceptionReason?: string;
  lines: Array<{ sku: string; name: string; qty: number; allocated: number; price: number }>;
}

export interface InventoryRecord {
  id: string;
  sku: string;
  name: string;
  warehouse: string;
  batch: string;
  abcClass: 'A' | 'B' | 'C';
  onHand: number;
  reserved: number;
  available: number;
  reorderPoint: number;
  expiryDate?: string;
  status: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
}

export interface WarehouseNode {
  id: string;
  code: string;
  name: string;
  region: string;
  utilizationPct: number;
  activeWaves: number;
  openGrns: number;
  pickRatePerHr: number;
  status: 'HEALTHY' | 'PENDING' | 'DELAYED';
}

export interface InboundGrn {
  id: string;
  grnNumber: string;
  poNumber: string;
  supplier: string;
  warehouse: string;
  receivedQty: number;
  expectedQty: number;
  dock: string;
  putawayBin: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED';
}

export interface PickingWave {
  id: string;
  waveNumber: string;
  warehouse: string;
  zone: string;
  orders: number;
  units: number;
  pickerTeam: string;
  progressPct: number;
  status: 'NEW' | 'PICKING' | 'COMPLETED';
}

export interface ShipmentRecord {
  id: string;
  awb: string;
  orderNumber: string;
  carrier: string;
  service: string;
  manifest: string;
  destination: string;
  eta: string;
  status: 'IN_TRANSIT' | 'DELIVERED' | 'NDR' | 'EXCEPTION';
}

export interface PurchaseOrderRecord {
  id: string;
  poNumber: string;
  supplier: string;
  warehouse: string;
  itemsCount: number;
  totalAmount: number;
  expectedDate: string;
  matchStatus: 'MATCHED' | 'PENDING' | 'DISPUTED';
  status: 'DRAFT' | 'APPROVED' | 'IN_TRANSIT' | 'COMPLETED';
}

export interface SupplierRecord {
  id: string;
  code: string;
  name: string;
  category: string;
  leadTimeDays: number;
  onTimePct: number;
  qualityScore: number;
  activePos: number;
  status: 'ACTIVE' | 'PENDING';
}

export interface ProductRecord {
  id: string;
  sku: string;
  name: string;
  category: string;
  brand: string;
  unitPrice: number;
  completenessPct: number;
  channels: string[];
  status: 'PUBLISHED' | 'DRAFT';
}

export interface CustomerRecord {
  id: string;
  code: string;
  name: string;
  segment: 'B2B Enterprise' | 'B2C VIP' | 'Wholesale';
  tier: string;
  ordersYtd: number;
  creditLimit: number;
  status: 'ACTIVE' | 'PENDING';
}

export interface ReturnRecord {
  id: string;
  rmaNumber: string;
  orderNumber: string;
  sku: string;
  reason: string;
  qty: number;
  refundAmount: number;
  qcStatus: 'PENDING' | 'PASSED' | 'FAILED';
  status: 'REQUESTED' | 'RESTOCKED' | 'EXCEPTION';
}

export interface SettlementRecord {
  id: string;
  ref: string;
  channel: string;
  period: string;
  grossAmount: number;
  fees: number;
  netPayout: number;
  variance: number;
  status: 'RECONCILED' | 'PENDING' | 'DISPUTED';
}

export interface TenantRecord {
  id: string;
  code: string;
  name: string;
  plan: 'Enterprise' | 'Growth' | 'Starter';
  region: string;
  activeUsers: number;
  monthlyOrders: number;
  mrr: number;
  customDomain: string;
  status: 'ACTIVE' | 'SUSPENDED';
}

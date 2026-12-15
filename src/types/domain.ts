export interface OrderTimelineEntry {
  ts: string;
  actor: string;
  event: string;
}

export interface SalesOrderLine {
  sku: string;
  name: string;
  qty: number;
  allocated: number;
  price: number;
}

export interface SalesOrder {
  id: string;
  orderNumber: string;
  channel: 'Shopify' | 'Amazon' | 'B2B EDI' | 'Direct' | 'Flipkart' | 'Store POS';
  customer: string;
  warehouse: string;
  itemsCount: number;
  totalAmount: number;
  slaDeadline: string;
  slaDueAt?: number;
  priority: 'STANDARD' | 'EXPRESS' | 'SAME_DAY';
  status: 'NEW' | 'ALLOCATED' | 'PARTIALLY_ALLOCATED' | 'PICKING' | 'SHIPPED' | 'DELIVERED' | 'EXCEPTION' | 'CANCELLED';
  exceptionReason?: string;
  parentOrderNumber?: string;
  splitLabel?: string;
  waveNumber?: string;
  awb?: string;
  carrier?: string;
  packedWeightKg?: number;
  boxType?: string;
  lines: SalesOrderLine[];
  timeline: OrderTimelineEntry[];
}

export interface ChannelBuffers {
  shopify: number;
  amazon: number;
  edi: number;
}

export interface InventoryRecord {
  id: string;
  sku: string;
  name: string;
  warehouse: string;
  batch: string;
  binLocation: string;
  abcClass: 'A' | 'B' | 'C';
  onHand: number;
  reserved: number;
  available: number;
  reorderPoint: number;
  unitCost: number;
  expiryDate?: string;
  lastCycleCount: string;
  channelBuffers: ChannelBuffers;
  status: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
}

export interface LotBatchRecord {
  id: string;
  lotNumber: string;
  sku: string;
  productName: string;
  warehouse: string;
  binLocation: string;
  mfgDate: string;
  expiryDate: string;
  qtyOnHand: number;
  serialTracking: boolean;
  serials: string[];
  status: 'ACTIVE' | 'EXPIRING_SOON' | 'QUARANTINED';
}

export interface BundleComponent {
  sku: string;
  name: string;
  qtyPerKit: number;
}

export interface ProductBundle {
  id: string;
  kitSku: string;
  name: string;
  channelPrice: number;
  warehouse: string;
  components: BundleComponent[];
  status: 'ACTIVE' | 'DRAFT';
}

export interface CycleCountTask {
  id: string;
  taskNumber: string;
  warehouse: string;
  binLocation: string;
  sku: string;
  productName: string;
  systemQty: number | null;
  countedQty?: number | null;
  assignedTo: string;
  createdAt: string;
  status: 'PENDING' | 'VARIANCE' | 'APPROVED';
}

export interface StockMovement {
  id: string;
  timestamp: string;
  sku: string;
  warehouse: string;
  delta: number;
  type: 'GRN_PUTAWAY' | 'ORDER_ALLOC' | 'TRANSFER_OUT' | 'TRANSFER_IN' | 'CYCLE_ADJUST' | 'RMA_RESTOCK' | 'RF_PACK_SHIP';
  reference: string;
  actor: string;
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
  dockDoorsTotal: number;
  dockDoorsActive: number;
  status: 'HEALTHY' | 'PENDING' | 'DELAYED';
}

export interface InboundGrn {
  id: string;
  grnNumber: string;
  poNumber: string;
  supplier: string;
  warehouse: string;
  sku: string;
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
  orderIds: string[];
  units: number;
  pickerTeam: string;
  progressPct: number;
  strategy: 'Batch Pick' | 'Zone Pick' | 'Waveless Continuous' | 'Single-Line Express';
  status: 'NEW' | 'PICKING' | 'COMPLETED';
}

export interface YardAppointment {
  id: string;
  appointmentNumber: string;
  carrier: string;
  trailerId: string;
  warehouse: string;
  dock: string;
  type: 'INBOUND' | 'OUTBOUND';
  scheduledTime: string;
  poOrManifest: string;
  status: 'SCHEDULED' | 'CHECKED_IN' | 'AT_DOCK' | 'DEPARTED';
}

export interface BinLocation {
  id: string;
  warehouse: string;
  zone: string;
  aisle: string;
  bin: string;
  type: 'Pickable' | 'Cold Storage' | 'Bulk Reserve' | 'Staging';
  capacityPct: number;
  skuAssigned?: string;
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
  cost: number;
  weightKg: number;
  attempts: number;
  ndrReason?: string;
  manifestClosed?: boolean;
  status: 'IN_TRANSIT' | 'DELIVERED' | 'NDR' | 'EXCEPTION' | 'RTO';
}

export interface PurchaseOrderRecord {
  id: string;
  poNumber: string;
  supplier: string;
  warehouse: string;
  sku: string;
  qty: number;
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
  paymentTerms: string;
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
  lastSynced: string;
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
  creditUsed: number;
  status: 'ACTIVE' | 'PENDING';
}

export interface StoreOpsTask {
  id: string;
  ticket: string;
  orderNumber: string;
  store: string;
  customer: string;
  type: 'BOPIS' | 'Ship-from-Store' | 'BORIS Return';
  items: number;
  slaRemaining: string;
  status: 'PENDING' | 'PICKING' | 'READY' | 'COMPLETED';
}

export interface ReturnRecord {
  id: string;
  rmaNumber: string;
  orderNumber: string;
  sku: string;
  warehouse: string;
  reason: string;
  qty: number;
  refundAmount: number;
  qcStatus: 'PENDING' | 'PASSED' | 'FAILED';
  status: 'REQUESTED' | 'RESTOCKED' | 'QUARANTINED' | 'EXCEPTION';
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
  disputeNote?: string;
  status: 'RECONCILED' | 'PENDING' | 'DISPUTED';
}

export interface ThreePlClientBill {
  id: string;
  client: string;
  warehouse: string;
  pallets: number;
  ordersPicked: number;
  storageFee: number;
  pickPackFee: number;
  vasFee: number;
  total: number;
  invoiceNo?: string;
  status: 'PENDING' | 'INVOICED' | 'RECONCILED';
}

export interface WorkflowRule {
  id: string;
  name: string;
  trigger: string;
  condition: string;
  action: string;
  executions: number;
  status: 'PUBLISHED' | 'DRAFT' | 'PAUSED';
}

export interface WorkflowCanvasNode {
  id: string;
  type: 'TRIGGER' | 'CONDITION' | 'ACTION' | 'APPROVAL';
  title: string;
  subtitle: string;
  config: string;
  x: number;
  y: number;
}

export interface WorkflowCanvasEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
}

export interface WorkflowGraph {
  nodes: WorkflowCanvasNode[];
  edges: WorkflowCanvasEdge[];
}

export interface WebhookEndpoint {
  id: string;
  name: string;
  event: string;
  url: string;
  latencyMs: number;
  lastDelivery: string;
  status: 'HEALTHY' | 'FAILED';
}

export interface ApiCredential {
  id: string;
  label: string;
  prefix: string;
  scopes: string;
  created: string;
  status: 'ACTIVE' | 'REVOKED';
}

export interface DomainEvent {
  id: string;
  topic: string;
  partitionKey: string;
  eventType: string;
  timestamp: string;
  sourceModule: 'OMS' | 'IMS' | 'WMS' | 'TMS' | 'PROCUREMENT' | 'PIM' | 'RMA' | 'BILLING' | 'WORKFLOW';
  summary: string;
  payload: Record<string, unknown>;
  status: 'PUBLISHED' | 'REPLAYED';
}

export type TenantModuleKey =
  | 'OMS'
  | 'IMS'
  | 'WMS'
  | 'TMS'
  | 'PROCUREMENT'
  | 'PIM'
  | 'RETURNS'
  | 'BILLING_3PL'
  | 'ANALYTICS'
  | 'AI_COPILOT'
  | 'WORKFLOWS';

export interface TenantRecord {
  id: string;
  code: string;
  name: string;
  portalName: string;
  accentColor: string;
  plan: 'Enterprise' | 'Growth' | 'Starter';
  region: string;
  activeUsers: number;
  seatLimit: number;
  monthlyOrders: number;
  orderQuota: number;
  mrr: number;
  customDomain: string;
  ssoEnabled: boolean;
  mfaRequired: boolean;
  enabledModules: TenantModuleKey[];
  status: 'ACTIVE' | 'SUSPENDED';
}

export interface TenantUserRecord {
  id: string;
  tenantId: string;
  fullName: string;
  email: string;
  role: string;
  warehouseScope: string;
  mfaEnabled: boolean;
  lastActive: string;
  status: 'ACTIVE' | 'INVITED' | 'SUSPENDED';
}

export interface AdminAuditEntry {
  id: string;
  timestamp: string;
  tenantId: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  target: string;
  severity: 'INFO' | 'SECURITY' | 'GOVERNANCE';
}

export type PermissionKey =
  | 'OMS.ORDER.READ'
  | 'OMS.ORDER.CREATE'
  | 'OMS.ORDER.SPLIT'
  | 'IMS.INVENTORY.ADJUST'
  | 'WMS.WAVE.RELEASE'
  | 'WMS.RF.EXECUTE'
  | 'TMS.DISPATCH'
  | 'BILLING.SETTLEMENT.APPROVE'
  | 'WORKFLOW.MANAGE'
  | 'TENANT.USER.MANAGE'
  | 'TENANT.SETTINGS.MANAGE';

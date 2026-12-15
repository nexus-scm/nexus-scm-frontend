import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  API_BASE_URL,
  extractApiErrorInfo,
  onAuthForcedLogout,
  tokenStorage,
} from '../api/client';
import {
  adminApi,
  authApi,
  billingApi,
  catalogApi,
  customersApi,
  integrationApi,
  inventoryApi,
  logisticsApi,
  ordersApi,
  platformApi,
  procurementApi,
  returnsApi,
  rfApi,
  wmsApi,
  workflowApi,
} from '../api/services';
import type { AuthenticatedUser } from '../types/api';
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

export interface ToastItem {
  id: string;
  title: string;
  message: string;
  kind: 'info' | 'success' | 'warning' | 'error';
}

export interface WorkspaceOption {
  id: string;
  code: string;
  name: string;
  plan: string;
  accentColor: string;
}

export interface ApprovalNotification {
  id: string;
  title: string;
  category: string;
  refId?: string;
  status: 'PENDING' | 'APPROVED';
}

export type UserRole =
  | 'Platform Super Admin'
  | 'Client Tenant Admin'
  | 'VP Supply Chain'
  | 'Warehouse Manager'
  | 'Inventory Controller'
  | 'Finance & Reconciliation';

export type RbacMatrix = Record<string, Record<PermissionKey, boolean>>;

export const ALL_PERMISSIONS: PermissionKey[] = [
  'OMS.ORDER.READ',
  'OMS.ORDER.CREATE',
  'OMS.ORDER.SPLIT',
  'IMS.INVENTORY.ADJUST',
  'WMS.WAVE.RELEASE',
  'WMS.RF.EXECUTE',
  'TMS.DISPATCH',
  'BILLING.SETTLEMENT.APPROVE',
  'WORKFLOW.MANAGE',
  'TENANT.USER.MANAGE',
  'TENANT.SETTINGS.MANAGE',
];

export const DEFAULT_RBAC_MATRIX: RbacMatrix = {
  'Platform Super Admin': Object.fromEntries(ALL_PERMISSIONS.map((p) => [p, true])) as Record<PermissionKey, boolean>,
  'Client Tenant Admin': Object.fromEntries(ALL_PERMISSIONS.map((p) => [p, true])) as Record<PermissionKey, boolean>,
  'VP Supply Chain': Object.fromEntries(
    ALL_PERMISSIONS.map((p) => [p, p !== 'TENANT.USER.MANAGE' && p !== 'TENANT.SETTINGS.MANAGE'])
  ) as Record<PermissionKey, boolean>,
  'Warehouse Manager': Object.fromEntries(
    ALL_PERMISSIONS.map((p) => [
      p,
      ['OMS.ORDER.READ', 'OMS.ORDER.SPLIT', 'WMS.WAVE.RELEASE', 'WMS.RF.EXECUTE', 'TMS.DISPATCH'].includes(p),
    ])
  ) as Record<PermissionKey, boolean>,
  'Inventory Controller': Object.fromEntries(
    ALL_PERMISSIONS.map((p) => [p, ['OMS.ORDER.READ', 'IMS.INVENTORY.ADJUST', 'WMS.RF.EXECUTE'].includes(p)])
  ) as Record<PermissionKey, boolean>,
  'Finance & Reconciliation': Object.fromEntries(
    ALL_PERMISSIONS.map((p) => [p, ['OMS.ORDER.READ', 'BILLING.SETTLEMENT.APPROVE'].includes(p)])
  ) as Record<PermissionKey, boolean>,
};

const EMPTY_TENANT: TenantRecord = {
  id: '',
  code: 'nexus',
  name: 'Nexus SCM Cloud',
  portalName: 'Nexus SCM Cloud',
  accentColor: '#1A73E8',
  plan: 'Enterprise',
  region: 'us-east-1',
  activeUsers: 0,
  seatLimit: 100,
  monthlyOrders: 0,
  orderQuota: 100000,
  mrr: 0,
  customDomain: 'app.nexus-scm.io',
  ssoEnabled: false,
  mfaRequired: false,
  enabledModules: [],
  status: 'ACTIVE',
};

const EMPTY_WORKFLOW_GRAPH: WorkflowGraph = { nodes: [], edges: [] };

export interface CreateOrderInput {
  customer: string;
  channel: SalesOrder['channel'];
  warehouse: string;
  priority: SalesOrder['priority'];
  sku: string;
  productName: string;
  qty: number;
  price: number;
}

interface ScmLiveState {
  orders: SalesOrder[];
  inventory: InventoryRecord[];
  lotBatches: LotBatchRecord[];
  bundles: ProductBundle[];
  cycleCounts: CycleCountTask[];
  stockMovements: StockMovement[];
  warehouses: WarehouseNode[];
  grns: InboundGrn[];
  waves: PickingWave[];
  yardAppointments: YardAppointment[];
  binLocations: BinLocation[];
  shipments: ShipmentRecord[];
  purchaseOrders: PurchaseOrderRecord[];
  suppliers: SupplierRecord[];
  products: ProductRecord[];
  customers: CustomerRecord[];
  storeTasks: StoreOpsTask[];
  returns: ReturnRecord[];
  settlements: SettlementRecord[];
  threePlBills: ThreePlClientBill[];
  workflows: WorkflowRule[];
  workflowGraph: WorkflowGraph;
  workflowVersion: string;
  webhooks: WebhookEndpoint[];
  apiKeys: ApiCredential[];
  domainEvents: DomainEvent[];
  tenants: TenantRecord[];
  tenantUsers: TenantUserRecord[];
  auditLogs: AdminAuditEntry[];
  notifications: ApprovalNotification[];
  rbacMatrix: RbacMatrix;
}

function createEmptyState(): ScmLiveState {
  return {
    orders: [],
    inventory: [],
    lotBatches: [],
    bundles: [],
    cycleCounts: [],
    stockMovements: [],
    warehouses: [],
    grns: [],
    waves: [],
    yardAppointments: [],
    binLocations: [],
    shipments: [],
    purchaseOrders: [],
    suppliers: [],
    products: [],
    customers: [],
    storeTasks: [],
    returns: [],
    settlements: [],
    threePlBills: [],
    workflows: [],
    workflowGraph: EMPTY_WORKFLOW_GRAPH,
    workflowVersion: 'v2.5',
    webhooks: [],
    apiKeys: [],
    domainEvents: [],
    tenants: [],
    tenantUsers: [],
    auditLogs: [],
    notifications: [],
    rbacMatrix: DEFAULT_RBAC_MATRIX,
  };
}

function normalizeUserRole(user: AuthenticatedUser | null): UserRole {
  if (!user) return 'Client Tenant Admin';
  if (user.superAdmin && !user.impersonatedBy) return 'Platform Super Admin';
  const raw = user.role || user.roles?.[0] || 'Client Tenant Admin';
  const known: UserRole[] = [
    'Platform Super Admin',
    'Client Tenant Admin',
    'VP Supply Chain',
    'Warehouse Manager',
    'Inventory Controller',
    'Finance & Reconciliation',
  ];
  const matched = known.find((r) => r.toLowerCase() === raw.toLowerCase());
  if (matched) return matched;
  const upper = raw.toUpperCase();
  if (upper.includes('SUPER')) return 'Platform Super Admin';
  if (upper.includes('ADMIN')) return 'Client Tenant Admin';
  if (upper.includes('VP') || upper.includes('OPS')) return 'VP Supply Chain';
  if (upper.includes('WAREHOUSE') || upper.includes('WMS')) return 'Warehouse Manager';
  if (upper.includes('INVENTORY') || upper.includes('IMS')) return 'Inventory Controller';
  if (upper.includes('FINANCE') || upper.includes('BILLING')) return 'Finance & Reconciliation';
  return 'Client Tenant Admin';
}

function normalizeEvent(raw: Record<string, unknown>): DomainEvent {
  const id = String(raw.id || raw.eventId || `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const topic = String(raw.topic || 'nexus.events.v1');
  const eventType = String(raw.eventType || raw.type || 'DOMAIN_EVENT');
  const partitionKey = String(raw.partitionKey || raw.key || raw.aggregateId || 'default');
  const rawTs = raw.timestamp || raw.occurredAt || raw.createdAt;
  const timestamp =
    typeof rawTs === 'string' && rawTs.length > 0
      ? rawTs.includes('T')
        ? new Date(rawTs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        : rawTs
      : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const sourceModule = (raw.sourceModule || 'OMS') as DomainEvent['sourceModule'];
  const summary = String(raw.summary || `${eventType} (${partitionKey})`);
  const payload =
    raw.payload && typeof raw.payload === 'object'
      ? (raw.payload as Record<string, unknown>)
      : typeof raw.payload === 'string'
        ? (() => {
            try {
              return JSON.parse(raw.payload) as Record<string, unknown>;
            } catch {
              return { raw: raw.payload };
            }
          })()
        : {};
  const status = raw.status === 'REPLAYED' ? 'REPLAYED' : 'PUBLISHED';
  return { id, topic, partitionKey, eventType, timestamp, sourceModule, summary, payload, status };
}

interface AppContextValue extends ScmLiveState {
  currentUser: AuthenticatedUser | null;
  authLoading: boolean;
  dataLoading: boolean;
  workspaces: WorkspaceOption[];
  activeWorkspace: WorkspaceOption;
  activeTenant: TenantRecord;
  setActiveWorkspace: (ws: WorkspaceOption) => void;
  setActiveTenantById: (tenantId: string) => void;
  activeRole: UserRole;
  isSuperAdmin: boolean;
  impersonatingTenantId: string | null;
  impersonatedBy: string | null;
  startImpersonation: (tenantId: string) => Promise<boolean>;
  stopImpersonation: () => Promise<boolean>;
  isModuleEnabled: (mod: TenantModuleKey) => boolean;
  hasPermission: (perm: PermissionKey) => boolean;
  toggleRbacPermission: (role: UserRole, perm: PermissionKey) => Promise<void>;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; isSuperAdmin: boolean; error?: string }>;
  signOut: () => Promise<void>;
  refreshWorkspaceData: () => Promise<void>;
  userEmail: string;
  userFullName: string;
  warehouseScope: string;
  inspectorOpen: boolean;
  setInspectorOpen: (open: boolean) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  liveStreamEnabled: boolean;
  setLiveStreamEnabled: (enabled: boolean) => void;
  sseConnected: boolean;
  toasts: ToastItem[];
  notify: (title: string, message: string, kind?: ToastItem['kind']) => void;
  notifyApiError: (err: unknown, fallbackTitle?: string) => void;
  dismissToast: (id: string) => void;

  // Profile
  updateUserProfile: (fullName: string) => Promise<boolean>;
  changeUserPassword: (currentPassword: string, newPassword: string) => Promise<boolean>;

  // OMS Actions
  createOrder: (input: CreateOrderInput) => Promise<SalesOrder | null>;
  bulkImportOrders: (csvText: string, rows: CreateOrderInput[]) => Promise<number>;
  allocateOrder: (orderId: string) => Promise<boolean>;
  bulkAllocateOrders: (orderIds: string[]) => Promise<number>;
  rerouteOrderWarehouse: (orderId: string, targetWarehouse: string) => Promise<boolean>;
  splitSalesOrder: (orderId: string, secondaryWarehouse: string) => Promise<SalesOrder | null>;
  shipOrder: (orderId: string, payload: { carrier: string; service?: string; destination?: string; weightKg?: number; cost?: number; boxType?: string }) => Promise<ShipmentRecord | null>;
  cancelOrder: (orderId: string, reason?: string) => Promise<boolean>;

  // IMS Actions
  adjustInventory: (invId: string, delta: number, reason: string) => Promise<boolean>;
  transferStock: (sku: string, fromWarehouse: string, toWarehouse: string, qty: number) => Promise<boolean>;
  updateChannelBuffers: (invId: string, buffers: ChannelBuffers) => Promise<boolean>;
  bulkImportInventory: (
    csvText: string,
    rows: Array<{ sku: string; name: string; warehouse: string; binLocation: string; onHand: number; reorderPoint: number; unitCost: number; batch?: string; expiryDate?: string }>
  ) => Promise<number>;
  addLotBatch: (lot: Omit<LotBatchRecord, 'id'>) => Promise<boolean>;
  toggleLotQuarantine: (lot: LotBatchRecord) => Promise<boolean>;
  createBundle: (bundle: Omit<ProductBundle, 'id'>) => Promise<boolean>;
  createCycleCount: (input: { warehouse: string; binLocation: string; sku: string; productName: string; assignedTo: string }) => Promise<boolean>;
  submitBlindCycleCount: (taskId: string, countedQty: number) => Promise<boolean>;
  approveCycleCountVariance: (taskId: string) => Promise<boolean>;
  recountCycleCount: (taskId: string) => Promise<boolean>;
  draftReorderPo: (invId: string) => Promise<PurchaseOrderRecord | null>;

  // WMS, Yard & RF Floor Station Actions
  completeGrnPutaway: (grnId: string, binCode: string, receivedQty?: number) => Promise<boolean>;
  createGrnFromPo: (poId: string, dock: string) => Promise<boolean>;
  createWave: (warehouse: string, zone: string, pickerTeam: string, strategy: PickingWave['strategy'], orderIds: string[]) => Promise<boolean>;
  advanceWave: (waveId: string) => Promise<boolean>;
  advanceYardAppointment: (id: string) => Promise<boolean>;
  addYardAppointment: (input: Omit<YardAppointment, 'id' | 'appointmentNumber' | 'status'>) => Promise<boolean>;
  addBinLocation: (input: Omit<BinLocation, 'id'>) => Promise<boolean>;
  rfPackAndShipOrder: (input: {
    sessionId?: string;
    orderId: string;
    weightKg: number;
    boxType: string;
    carrier: string;
    service: string;
    cost: number;
    destination: string;
  }) => Promise<ShipmentRecord | null>;

  // TMS / Logistics Actions
  createShipment: (input: { orderId?: string; orderNumber: string; carrier: string; service: string; destination: string; weightKg: number; cost: number }) => Promise<ShipmentRecord | null>;
  resolveNdr: (shipmentId: string, resolution: 'REATTEMPT' | 'DELIVERED' | 'CONVERT_RTO') => Promise<boolean>;
  closeManifest: (manifestCode: string) => Promise<boolean>;

  // Procurement & Suppliers Actions
  createPurchaseOrder: (input: { supplier: string; warehouse: string; sku: string; qty: number; totalAmount: number }) => Promise<PurchaseOrderRecord | null>;
  approvePurchaseOrder: (poId: string) => Promise<boolean>;
  sendPoAsn: (poId: string, dock: string) => Promise<boolean>;
  threeWayMatchPo: (poId: string, invoiceNumber: string, invoiceAmount: number, invoiceQty: number) => Promise<boolean>;
  addSupplier: (input: Omit<SupplierRecord, 'id' | 'onTimePct' | 'qualityScore' | 'activePos' | 'status'>) => Promise<boolean>;

  // PIM Actions
  saveProduct: (product: ProductRecord, isEdit?: boolean) => Promise<boolean>;
  syndicateProduct: (productId: string) => Promise<boolean>;

  // Customers & Store Ops Actions
  addCustomer: (input: Omit<CustomerRecord, 'id' | 'ordersYtd' | 'creditUsed' | 'status'>) => Promise<boolean>;
  advanceStoreTask: (id: string) => Promise<boolean>;
  createStoreTask: (input: Omit<StoreOpsTask, 'id' | 'ticket' | 'status'>) => Promise<boolean>;

  // Returns (RMA) Actions
  createRma: (input: { orderNumber: string; sku: string; warehouse: string; reason: string; qty: number; refundAmount: number }) => Promise<boolean>;
  processRmaQc: (rmaId: string, result: 'PASSED' | 'FAILED') => Promise<boolean>;

  // Billing & 3PL Actions
  reconcileSettlement: (id: string) => Promise<boolean>;
  disputeSettlement: (id: string, disputeNote: string) => Promise<boolean>;
  advanceThreePlBill: (id: string) => Promise<boolean>;

  // Workflows, Integrations & Kafka Event Bus Actions
  toggleWorkflowRule: (id: string) => Promise<boolean>;
  saveWorkflowGraph: (graph: WorkflowGraph, version?: string) => Promise<boolean>;
  simulateWorkflowGraph: () => Promise<string[]>;
  retryWebhook: (id: string) => Promise<boolean>;
  addWebhook: (input: { name: string; event: string; url: string }) => Promise<boolean>;
  replayDomainEvent: (eventId: string) => Promise<boolean>;
  addApiKey: (label: string, scopes: string) => Promise<{ credential: ApiCredential; rawSecret?: string } | null>;
  revokeApiKey: (id: string) => Promise<boolean>;

  // Platform, Tenant Governance & Client Admin Actions
  addTenant: (tenant: TenantRecord, initialAdminEmail?: string) => Promise<boolean>;
  toggleTenantStatus: (id: string) => Promise<TenantRecord | undefined>;
  updateTenantBranding: (
    tenantId: string,
    updates: { portalName?: string; customDomain?: string; accentColor?: string; ssoEnabled?: boolean; mfaRequired?: boolean },
    scope?: 'admin' | 'platform'
  ) => Promise<boolean>;
  toggleTenantModule: (tenantId: string, mod: TenantModuleKey) => Promise<boolean>;
  updateTenantPlan: (tenantId: string, plan: TenantRecord['plan'], mrr: number, orderQuota: number, seatLimit: number) => Promise<boolean>;
  inviteTenantUser: (input: { tenantId: string; fullName: string; email: string; role: UserRole; warehouseScope: string }) => Promise<boolean>;
  updateTenantUserRole: (userId: string, role: UserRole) => Promise<boolean>;
  toggleTenantUserStatus: (userId: string) => Promise<boolean>;
  revokeTenantUserSessions: (userId: string) => Promise<boolean>;
  approveNotification: (id: string) => Promise<boolean>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ScmLiveState>(() => createEmptyState());
  const [currentUser, setCurrentUser] = useState<AuthenticatedUser | null>(null);
  const [activeTenantState, setActiveTenantState] = useState<TenantRecord>(EMPTY_TENANT);
  const [workspacesState, setWorkspacesState] = useState<WorkspaceOption[]>([]);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [impersonatedBy, setImpersonatedBy] = useState<string | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [liveStreamEnabled, setLiveStreamEnabled] = useState<boolean>(true);
  const [sseConnected, setSseConnected] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const sseRef = useRef<EventSource | null>(null);

  const isAuthenticated = Boolean(currentUser && tokenStorage.getAccessToken());
  const activeRole = useMemo<UserRole>(() => normalizeUserRole(currentUser), [currentUser]);
  const isSuperAdmin = Boolean(currentUser?.superAdmin && !impersonatedBy);
  const impersonatingTenantId = impersonatedBy && activeTenantState.id ? activeTenantState.id : null;

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (title: string, message: string, kind: ToastItem['kind'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, message, kind }]);
      window.setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast]
  );

  const notifyApiError = useCallback(
    (err: unknown, fallbackTitle = 'Operation Failed') => {
      const info = extractApiErrorInfo(err);
      const title = info.code ? `${fallbackTitle} (${info.code})` : fallbackTitle;
      notify(title, info.message, 'error');
    },
    [notify]
  );

  const activeTenant = useMemo<TenantRecord>(() => {
    if (activeTenantState.id) {
      const updated = state.tenants.find((t) => t.id === activeTenantState.id);
      return updated ?? activeTenantState;
    }
    return state.tenants[0] ?? activeTenantState;
  }, [activeTenantState, state.tenants]);

  const workspaces = useMemo<WorkspaceOption[]>(() => {
    if (state.tenants.length > 0) {
      return state.tenants.map((t) => ({
        id: t.id,
        code: t.code,
        name: t.name,
        plan: t.plan,
        accentColor: t.accentColor,
      }));
    }
    if (workspacesState.length > 0) return workspacesState;
    if (activeTenant.id) {
      return [
        {
          id: activeTenant.id,
          code: activeTenant.code,
          name: activeTenant.name,
          plan: activeTenant.plan,
          accentColor: activeTenant.accentColor,
        },
      ];
    }
    return [];
  }, [state.tenants, workspacesState, activeTenant]);

  const activeWorkspace = useMemo<WorkspaceOption>(
    () => ({
      id: activeTenant.id || 'default',
      code: activeTenant.code,
      name: activeTenant.name,
      plan: activeTenant.plan,
      accentColor: activeTenant.accentColor,
    }),
    [activeTenant]
  );

  const isModuleEnabled = useCallback(
    (mod: TenantModuleKey) => {
      if (isSuperAdmin) return true;
      return activeTenant.enabledModules.includes(mod);
    },
    [isSuperAdmin, activeTenant.enabledModules]
  );

  const hasPermission = useCallback(
    (perm: PermissionKey) => {
      if (isSuperAdmin) return true;
      if (currentUser?.permissions?.length) {
        return currentUser.permissions.includes(perm);
      }
      return Boolean(state.rbacMatrix[activeRole]?.[perm]);
    },
    [isSuperAdmin, currentUser, state.rbacMatrix, activeRole]
  );

  const hydrateAllData = useCallback(
    async (user: AuthenticatedUser, tenant: TenantRecord | null, isImpersonating: boolean) => {
      setDataLoading(true);
      const superMode = Boolean(user.superAdmin && !isImpersonating);
      const mods = new Set<TenantModuleKey>(tenant?.enabledModules ?? []);
      const canMod = (m: TenantModuleKey) => superMode || mods.has(m);
      const perms = new Set<string>(user.permissions ?? []);
      const canPerm = (p: PermissionKey) => superMode || perms.has(p);

      const safe = async <T,>(fn: () => Promise<T>, fallback: T): Promise<T> => {
        try {
          return await fn();
        } catch {
          return fallback;
        }
      };

      const [
        orders,
        inventory,
        lotBatches,
        bundles,
        cycleCounts,
        stockMovements,
        warehouses,
        grns,
        waves,
        yardAppointments,
        binLocations,
        shipments,
        purchaseOrders,
        suppliers,
        products,
        customers,
        storeTasks,
        returnsList,
        settlements,
        threePlBills,
        workflows,
        workflowGraphRes,
        domainEvents,
        webhooks,
        apiKeys,
        notifications,
        wsList,
        tenantUsers,
        rbacMatrix,
        auditLogs,
        platformTenants,
        platformAudits,
      ] = await Promise.all([
        canMod('OMS') ? safe(() => ordersApi.list(), []) : Promise.resolve([]),
        canMod('IMS') ? safe(() => inventoryApi.list(), []) : Promise.resolve([]),
        canMod('IMS') ? safe(() => inventoryApi.listLots(), []) : Promise.resolve([]),
        canMod('IMS') ? safe(() => inventoryApi.listBundles(), []) : Promise.resolve([]),
        canMod('IMS') ? safe(() => inventoryApi.listCycleCounts(), []) : Promise.resolve([]),
        canMod('IMS') ? safe(() => inventoryApi.listMovements(), []) : Promise.resolve([]),
        canMod('WMS') || canMod('OMS') || canMod('IMS') ? safe(() => wmsApi.listWarehouses(), []) : Promise.resolve([]),
        canMod('WMS') ? safe(() => wmsApi.listGrns(), []) : Promise.resolve([]),
        canMod('WMS') ? safe(() => wmsApi.listWaves(), []) : Promise.resolve([]),
        canMod('WMS') ? safe(() => wmsApi.listYardAppointments(), []) : Promise.resolve([]),
        canMod('WMS') ? safe(() => wmsApi.listBins(), []) : Promise.resolve([]),
        canMod('TMS') ? safe(() => logisticsApi.listShipments(), []) : Promise.resolve([]),
        canMod('PROCUREMENT') ? safe(() => procurementApi.listPos(), []) : Promise.resolve([]),
        canMod('PROCUREMENT') ? safe(() => procurementApi.listSuppliers(), []) : Promise.resolve([]),
        canMod('PIM') ? safe(() => catalogApi.listProducts(), []) : Promise.resolve([]),
        canMod('OMS') ? safe(() => customersApi.listCustomers(), []) : Promise.resolve([]),
        canMod('OMS') ? safe(() => customersApi.listStoreTasks(), []) : Promise.resolve([]),
        canMod('RETURNS') ? safe(() => returnsApi.list(), []) : Promise.resolve([]),
        canMod('BILLING_3PL') ? safe(() => billingApi.listSettlements(), []) : Promise.resolve([]),
        canMod('BILLING_3PL') ? safe(() => billingApi.listThreePl(), []) : Promise.resolve([]),
        canMod('WORKFLOWS') ? safe(() => workflowApi.listRules(), []) : Promise.resolve([]),
        canMod('WORKFLOWS') ? safe(() => workflowApi.getGraph(), { ...EMPTY_WORKFLOW_GRAPH, version: 'v2.5' }) : Promise.resolve({ ...EMPTY_WORKFLOW_GRAPH, version: 'v2.5' }),
        safe(() => integrationApi.listEvents(), []),
        safe(() => integrationApi.listWebhooks(), []),
        safe(() => integrationApi.listCredentials(), []),
        safe(() => authApi.listNotifications(), []),
        safe(() => authApi.listWorkspaces(), []),
        canPerm('TENANT.USER.MANAGE') ? safe(() => adminApi.listUsers(), []) : Promise.resolve([]),
        canPerm('TENANT.USER.MANAGE') ? safe(() => adminApi.getRbac(), DEFAULT_RBAC_MATRIX) : Promise.resolve(DEFAULT_RBAC_MATRIX),
        canPerm('TENANT.USER.MANAGE') || canPerm('TENANT.SETTINGS.MANAGE') ? safe(() => adminApi.listAuditLogs(), []) : Promise.resolve([]),
        superMode ? safe(() => platformApi.listTenants(), []) : Promise.resolve([]),
        superMode ? safe(() => platformApi.listAuditLogs(), []) : Promise.resolve([]),
      ]);

      setWorkspacesState(wsList);
      setState((prev) => ({
        ...prev,
        orders,
        inventory,
        lotBatches,
        bundles,
        cycleCounts,
        stockMovements,
        warehouses,
        grns,
        waves,
        yardAppointments,
        binLocations,
        shipments,
        purchaseOrders,
        suppliers,
        products,
        customers,
        storeTasks,
        returns: returnsList,
        settlements,
        threePlBills,
        workflows,
        workflowGraph: {
          nodes: workflowGraphRes.nodes ?? [],
          edges: workflowGraphRes.edges ?? [],
        },
        workflowVersion: workflowGraphRes.version || prev.workflowVersion,
        domainEvents: domainEvents.map((e) => normalizeEvent(e as unknown as Record<string, unknown>)),
        webhooks,
        apiKeys,
        notifications,
        tenantUsers,
        rbacMatrix: Object.keys(rbacMatrix || {}).length > 0 ? rbacMatrix : DEFAULT_RBAC_MATRIX,
        auditLogs: superMode && platformAudits.length > 0 ? platformAudits : auditLogs,
        tenants: platformTenants.length > 0 ? platformTenants : tenant ? [tenant] : prev.tenants,
      }));
      setDataLoading(false);
    },
    []
  );

  const hydrateSession = useCallback(async () => {
    const token = tokenStorage.getAccessToken();
    if (!token) {
      setCurrentUser(null);
      setActiveTenantState(EMPTY_TENANT);
      setImpersonatedBy(null);
      setAuthLoading(false);
      return;
    }

    try {
      const me = await authApi.me();
      const user = me.user;
      const tenant = me.tenant ?? EMPTY_TENANT;
      const impBy = me.impersonatedBy ?? user.impersonatedBy ?? (tokenStorage.getSuperAdminBackup() ? 'superadmin' : null);
      setCurrentUser(user);
      setActiveTenantState(tenant);
      setImpersonatedBy(impBy);
      if (me.workspaces?.length) {
        setWorkspacesState(me.workspaces);
      }
      setAuthLoading(false);
      await hydrateAllData(user, me.tenant, Boolean(impBy));
    } catch {
      tokenStorage.clearAll();
      setCurrentUser(null);
      setActiveTenantState(EMPTY_TENANT);
      setImpersonatedBy(null);
      setState(createEmptyState());
      setAuthLoading(false);
    }
  }, [hydrateAllData]);

  useEffect(() => {
    void hydrateSession();
  }, [hydrateSession]);

  useEffect(() => {
    return onAuthForcedLogout((detail) => {
      setCurrentUser(null);
      setActiveTenantState(EMPTY_TENANT);
      setImpersonatedBy(null);
      setState(createEmptyState());
      notify(detail.code ? `Session Ended (${detail.code})` : 'Session Ended', detail.message, 'error');
    });
  }, [notify]);

  // Live Ops SSE Stream connected to ${VITE_API_BASE_URL}/events/stream?token=...
  useEffect(() => {
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
      setSseConnected(false);
    }

    const accessToken = tokenStorage.getAccessToken();
    if (!isAuthenticated || !liveStreamEnabled || !accessToken) {
      return;
    }

    const url = `${API_BASE_URL}/events/stream?token=${encodeURIComponent(accessToken)}`;
    const es = new EventSource(url);
    sseRef.current = es;

    es.onopen = () => {
      setSseConnected(true);
    };

    es.onmessage = (event) => {
      if (!event.data || event.data === 'ping' || event.data === ':keepalive') return;
      try {
        const parsed = JSON.parse(event.data) as Record<string, unknown>;
        const domainEv = normalizeEvent(parsed);
        setState((prev) => {
          if (prev.domainEvents.some((e) => e.id === domainEv.id)) return prev;
          return {
            ...prev,
            domainEvents: [domainEv, ...prev.domainEvents].slice(0, 100),
          };
        });
      } catch {
        // Ignore non-JSON heartbeat frames
      }
    };

    es.onerror = () => {
      setSseConnected(false);
    };

    return () => {
      es.close();
      sseRef.current = null;
      setSseConnected(false);
    };
  }, [isAuthenticated, liveStreamEnabled, currentUser?.id, activeTenant.id]);

  const refreshWorkspaceData = useCallback(async () => {
    if (!currentUser) return;
    await hydrateAllData(currentUser, activeTenant.id ? activeTenant : null, Boolean(impersonatedBy));
  }, [currentUser, activeTenant, impersonatedBy, hydrateAllData]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      try {
        tokenStorage.clearAll();
        const res = await authApi.login(email.trim(), password);
        tokenStorage.setTokens(res.accessToken, res.refreshToken);
        const user = res.user;
        const tenant = res.tenant ?? EMPTY_TENANT;
        setCurrentUser(user);
        setActiveTenantState(tenant);
        setImpersonatedBy(res.impersonatedBy ?? user.impersonatedBy ?? null);
        // Hydrate full /auth/me & live module datasets
        void hydrateSession();
        return { ok: true, isSuperAdmin: Boolean(user.superAdmin) };
      } catch (err) {
        const info = extractApiErrorInfo(err);
        notifyApiError(err, 'Sign In Failed');
        return { ok: false, isSuperAdmin: false, error: info.message };
      }
    },
    [hydrateSession, notifyApiError]
  );

  const signOut = useCallback(async () => {
    const refreshToken = tokenStorage.getRefreshToken();
    try {
      await authApi.logout(refreshToken);
    } catch {
      // Proceed with local logout even if server token is already expired
    }
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }
    tokenStorage.clearAll();
    setCurrentUser(null);
    setActiveTenantState(EMPTY_TENANT);
    setImpersonatedBy(null);
    setWorkspacesState([]);
    setState(createEmptyState());
  }, []);

  const startImpersonation = useCallback(
    async (tenantId: string): Promise<boolean> => {
      try {
        const currentAccess = tokenStorage.getAccessToken();
        const currentRefresh = tokenStorage.getRefreshToken();
        if (currentAccess && currentRefresh && !tokenStorage.getSuperAdminBackup()) {
          tokenStorage.saveSuperAdminBackup({ accessToken: currentAccess, refreshToken: currentRefresh });
        }
        const res = await platformApi.impersonateTenant(tenantId);
        tokenStorage.setTokens(res.accessToken, res.refreshToken);
        setImpersonatedBy(res.impersonatedBy || currentUser?.id || 'superadmin');
        await hydrateSession();
        notify('Impersonation Active', `Entered ${res.tenant?.name || 'tenant'} workspace.`, 'warning');
        return true;
      } catch (err) {
        notifyApiError(err, 'Impersonation Failed');
        return false;
      }
    },
    [currentUser?.id, hydrateSession, notify, notifyApiError]
  );

  const stopImpersonation = useCallback(async (): Promise<boolean> => {
    try {
      await platformApi.exitImpersonation();
    } catch {
      // Still restore backup tokens cleanly
    }
    const backup = tokenStorage.getSuperAdminBackup();
    if (backup) {
      tokenStorage.setTokens(backup.accessToken, backup.refreshToken);
      tokenStorage.clearSuperAdminBackup();
    }
    setImpersonatedBy(null);
    await hydrateSession();
    notify('Returned to Super Admin', 'Restored Platform Super Admin session.', 'info');
    return true;
  }, [hydrateSession, notify]);

  const setActiveTenantById = useCallback(
    (tenantId: string) => {
      if (isSuperAdmin && tenantId && tenantId !== activeTenant.id) {
        void startImpersonation(tenantId);
      }
    },
    [isSuperAdmin, activeTenant.id, startImpersonation]
  );

  const setActiveWorkspace = useCallback(
    (ws: WorkspaceOption) => {
      if (ws.id === activeTenant.id) return;
      if (isSuperAdmin) {
        void startImpersonation(ws.id);
      } else {
        notify('Workspace Isolated', 'Sign in with a workspace account or use Super Admin impersonation to switch tenants.', 'info');
      }
    },
    [activeTenant.id, isSuperAdmin, startImpersonation, notify]
  );

  // Profile actions
  const updateUserProfile = useCallback(
    async (fullName: string): Promise<boolean> => {
      try {
        await authApi.updateProfile({ fullName });
        setCurrentUser((prev) => (prev ? { ...prev, fullName } : prev));
        return true;
      } catch (err) {
        notifyApiError(err, 'Profile Update Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const changeUserPassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<boolean> => {
      try {
        await authApi.changePassword({ currentPassword, newPassword });
        return true;
      } catch (err) {
        notifyApiError(err, 'Password Change Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  // =========================================================================
  // OMS ACTIONS
  // =========================================================================
  const refreshOrdersAndInventory = useCallback(async () => {
    const [orders, inventory, stockMovements] = await Promise.all([
      ordersApi.list().catch(() => null),
      inventoryApi.list().catch(() => null),
      inventoryApi.listMovements().catch(() => null),
    ]);
    setState((prev) => ({
      ...prev,
      orders: orders ?? prev.orders,
      inventory: inventory ?? prev.inventory,
      stockMovements: stockMovements ?? prev.stockMovements,
    }));
  }, []);

  const createOrder = useCallback(
    async (input: CreateOrderInput): Promise<SalesOrder | null> => {
      try {
        const created = await ordersApi.create({
          customer: input.customer,
          channel: input.channel,
          warehouse: input.warehouse,
          priority: input.priority,
          sku: input.sku,
          productName: input.productName,
          qty: input.qty,
          price: input.price,
          lines: [{ sku: input.sku, name: input.productName, qty: input.qty, price: input.price }],
        });
        setState((prev) => ({ ...prev, orders: [created, ...prev.orders.filter((o) => o.id !== created.id)] }));
        return created;
      } catch (err) {
        notifyApiError(err, 'Create Order Failed');
        return null;
      }
    },
    [notifyApiError]
  );

  const bulkImportOrders = useCallback(
    async (csvText: string, rows: CreateOrderInput[]): Promise<number> => {
      try {
        const res = await ordersApi.importCsv({
          csv: csvText,
          rows: rows as unknown as Array<Record<string, unknown>>,
        });
        await refreshOrdersAndInventory();
        return res.importedCount ?? res.imported ?? res.orders?.length ?? rows.length;
      } catch (err) {
        notifyApiError(err, 'CSV Order Import Failed');
        return 0;
      }
    },
    [refreshOrdersAndInventory, notifyApiError]
  );

  const allocateOrder = useCallback(
    async (orderId: string): Promise<boolean> => {
      try {
        await ordersApi.allocate(orderId);
        await refreshOrdersAndInventory();
        return true;
      } catch (err) {
        notifyApiError(err, 'Allocation Failed');
        await refreshOrdersAndInventory();
        return false;
      }
    },
    [refreshOrdersAndInventory, notifyApiError]
  );

  const bulkAllocateOrders = useCallback(
    async (orderIds: string[]): Promise<number> => {
      try {
        const res = await ordersApi.bulkAllocate(orderIds);
        await refreshOrdersAndInventory();
        return res.allocatedCount ?? res.processed ?? orderIds.length;
      } catch (err) {
        notifyApiError(err, 'Bulk Allocation Failed');
        return 0;
      }
    },
    [refreshOrdersAndInventory, notifyApiError]
  );

  const rerouteOrderWarehouse = useCallback(
    async (orderId: string, targetWarehouse: string): Promise<boolean> => {
      try {
        await ordersApi.reroute(orderId, targetWarehouse);
        await refreshOrdersAndInventory();
        return true;
      } catch (err) {
        notifyApiError(err, 'Order Reroute Failed');
        return false;
      }
    },
    [refreshOrdersAndInventory, notifyApiError]
  );

  const splitSalesOrder = useCallback(
    async (orderId: string, secondaryWarehouse: string): Promise<SalesOrder | null> => {
      try {
        const res = await ordersApi.split(orderId, {
          targetWarehouse: secondaryWarehouse,
          secondaryWarehouse,
        });
        await refreshOrdersAndInventory();
        if ('child' in res && res.child) return res.child;
        if ('splitOrder' in res && res.splitOrder) return res.splitOrder;
        return res as SalesOrder;
      } catch (err) {
        notifyApiError(err, 'Order Split Failed');
        return null;
      }
    },
    [refreshOrdersAndInventory, notifyApiError]
  );

  const shipOrder = useCallback(
    async (
      orderId: string,
      payload: { carrier: string; service?: string; destination?: string; weightKg?: number; cost?: number; boxType?: string }
    ): Promise<ShipmentRecord | null> => {
      try {
        const res = await ordersApi.ship(orderId, payload);
        const [shipments] = await Promise.all([
          logisticsApi.listShipments().catch(() => null),
          refreshOrdersAndInventory(),
        ]);
        if (shipments) {
          setState((prev) => ({ ...prev, shipments }));
        }
        return res.shipment ?? null;
      } catch (err) {
        notifyApiError(err, 'Order Dispatch Failed');
        return null;
      }
    },
    [refreshOrdersAndInventory, notifyApiError]
  );

  const cancelOrder = useCallback(
    async (orderId: string, reason?: string): Promise<boolean> => {
      try {
        await ordersApi.cancel(orderId, reason);
        await refreshOrdersAndInventory();
        return true;
      } catch (err) {
        notifyApiError(err, 'Cancel Order Failed');
        return false;
      }
    },
    [refreshOrdersAndInventory, notifyApiError]
  );

  // =========================================================================
  // IMS ACTIONS
  // =========================================================================
  const refreshInventoryAll = useCallback(async () => {
    const [inventory, lotBatches, bundles, cycleCounts, stockMovements, orders] = await Promise.all([
      inventoryApi.list().catch(() => null),
      inventoryApi.listLots().catch(() => null),
      inventoryApi.listBundles().catch(() => null),
      inventoryApi.listCycleCounts().catch(() => null),
      inventoryApi.listMovements().catch(() => null),
      ordersApi.list().catch(() => null),
    ]);
    setState((prev) => ({
      ...prev,
      inventory: inventory ?? prev.inventory,
      lotBatches: lotBatches ?? prev.lotBatches,
      bundles: bundles ?? prev.bundles,
      cycleCounts: cycleCounts ?? prev.cycleCounts,
      stockMovements: stockMovements ?? prev.stockMovements,
      orders: orders ?? prev.orders,
    }));
  }, []);

  const adjustInventory = useCallback(
    async (invId: string, delta: number, reason: string): Promise<boolean> => {
      try {
        await inventoryApi.adjust(invId, { delta, reason });
        await refreshInventoryAll();
        return true;
      } catch (err) {
        notifyApiError(err, 'Inventory Adjustment Rejected');
        return false;
      }
    },
    [refreshInventoryAll, notifyApiError]
  );

  const transferStock = useCallback(
    async (sku: string, fromWarehouse: string, toWarehouse: string, qty: number): Promise<boolean> => {
      try {
        await inventoryApi.transfer({ sku, fromWarehouse, toWarehouse, qty });
        await refreshInventoryAll();
        return true;
      } catch (err) {
        notifyApiError(err, 'Stock Transfer Rejected');
        return false;
      }
    },
    [refreshInventoryAll, notifyApiError]
  );

  const updateChannelBuffers = useCallback(
    async (invId: string, buffers: ChannelBuffers): Promise<boolean> => {
      try {
        const updated = await inventoryApi.updateChannelBuffers(invId, buffers);
        setState((prev) => ({
          ...prev,
          inventory: prev.inventory.map((i) => (i.id === invId ? updated : i)),
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Buffer Sync Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const bulkImportInventory = useCallback(
    async (
      csvText: string,
      rows: Array<{ sku: string; name: string; warehouse: string; binLocation: string; onHand: number; reorderPoint: number; unitCost: number; batch?: string; expiryDate?: string }>
    ): Promise<number> => {
      try {
        const res = await inventoryApi.importCsv({
          csv: csvText,
          rows: rows as unknown as Array<Record<string, unknown>>,
        });
        await refreshInventoryAll();
        return res.importedCount ?? res.imported ?? rows.length;
      } catch (err) {
        notifyApiError(err, 'Inventory CSV Import Failed');
        return 0;
      }
    },
    [refreshInventoryAll, notifyApiError]
  );

  const addLotBatch = useCallback(
    async (lot: Omit<LotBatchRecord, 'id'>): Promise<boolean> => {
      try {
        const created = await inventoryApi.createLot(lot);
        setState((prev) => ({ ...prev, lotBatches: [created, ...prev.lotBatches] }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Register Lot Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const toggleLotQuarantine = useCallback(
    async (lot: LotBatchRecord): Promise<boolean> => {
      try {
        const updated =
          lot.status === 'QUARANTINED'
            ? await inventoryApi.releaseLot(lot.id)
            : await inventoryApi.quarantineLot(lot.id);
        setState((prev) => ({
          ...prev,
          lotBatches: prev.lotBatches.map((l) => (l.id === lot.id ? updated : l)),
        }));
        await refreshInventoryAll();
        return true;
      } catch (err) {
        notifyApiError(err, 'Lot Hold Update Failed');
        return false;
      }
    },
    [refreshInventoryAll, notifyApiError]
  );

  const createBundle = useCallback(
    async (bundle: Omit<ProductBundle, 'id'>): Promise<boolean> => {
      try {
        const created = await inventoryApi.createBundle(bundle);
        setState((prev) => ({ ...prev, bundles: [created, ...prev.bundles] }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Create Bundle Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const createCycleCount = useCallback(
    async (input: { warehouse: string; binLocation: string; sku: string; productName: string; assignedTo: string }): Promise<boolean> => {
      try {
        const created = await inventoryApi.createCycleCount(input);
        setState((prev) => ({ ...prev, cycleCounts: [created, ...prev.cycleCounts] }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Create Cycle Count Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const submitBlindCycleCount = useCallback(
    async (taskId: string, countedQty: number): Promise<boolean> => {
      try {
        const updated = await inventoryApi.submitCycleCount(taskId, countedQty);
        setState((prev) => ({
          ...prev,
          cycleCounts: prev.cycleCounts.map((c) => (c.id === taskId ? updated : c)),
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Cycle Count Submission Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const approveCycleCountVariance = useCallback(
    async (taskId: string): Promise<boolean> => {
      try {
        await inventoryApi.approveCycleCount(taskId);
        await refreshInventoryAll();
        return true;
      } catch (err) {
        notifyApiError(err, 'Variance Approval Failed');
        return false;
      }
    },
    [refreshInventoryAll, notifyApiError]
  );

  const recountCycleCount = useCallback(
    async (taskId: string): Promise<boolean> => {
      try {
        const updated = await inventoryApi.recountCycleCount(taskId);
        setState((prev) => ({
          ...prev,
          cycleCounts: prev.cycleCounts.map((c) => (c.id === taskId ? updated : c)),
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Recount Request Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const draftReorderPo = useCallback(
    async (invId: string): Promise<PurchaseOrderRecord | null> => {
      try {
        const po = await inventoryApi.draftReorderPo(invId);
        setState((prev) => ({ ...prev, purchaseOrders: [po, ...prev.purchaseOrders] }));
        return po;
      } catch (err) {
        notifyApiError(err, 'Draft Reorder PO Failed');
        return null;
      }
    },
    [notifyApiError]
  );

  // =========================================================================
  // WMS, YARD & RF STATION ACTIONS
  // =========================================================================
  const completeGrnPutaway = useCallback(
    async (grnId: string, binCode: string, receivedQty?: number): Promise<boolean> => {
      try {
        await wmsApi.putawayGrn(grnId, { putawayBin: binCode, receivedQty });
        const [grns] = await Promise.all([
          wmsApi.listGrns().catch(() => null),
          refreshInventoryAll(),
        ]);
        if (grns) setState((prev) => ({ ...prev, grns }));
        return true;
      } catch (err) {
        notifyApiError(err, 'GRN Put-Away Failed');
        return false;
      }
    },
    [refreshInventoryAll, notifyApiError]
  );

  const createGrnFromPo = useCallback(
    async (poId: string, dock: string): Promise<boolean> => {
      try {
        const grn = await wmsApi.createGrn({ poId, dock });
        const pos = await procurementApi.listPos().catch(() => null);
        setState((prev) => ({
          ...prev,
          grns: [grn, ...prev.grns.filter((g) => g.id !== grn.id)],
          purchaseOrders: pos ?? prev.purchaseOrders,
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Create GRN Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const createWave = useCallback(
    async (warehouse: string, zone: string, pickerTeam: string, strategy: PickingWave['strategy'], orderIds: string[]): Promise<boolean> => {
      try {
        const wave = await wmsApi.createWave({ warehouse, zone, pickerTeam, strategy, orderIds });
        const orders = await ordersApi.list().catch(() => null);
        setState((prev) => ({
          ...prev,
          waves: [wave, ...prev.waves],
          orders: orders ?? prev.orders,
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Create Wave Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const advanceWave = useCallback(
    async (waveId: string): Promise<boolean> => {
      try {
        const updated = await wmsApi.advanceWave(waveId);
        setState((prev) => ({
          ...prev,
          waves: prev.waves.map((w) => (w.id === waveId ? updated : w)),
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Wave Advance Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const advanceYardAppointment = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        const updated = await wmsApi.advanceYardAppointment(id);
        setState((prev) => ({
          ...prev,
          yardAppointments: prev.yardAppointments.map((y) => (y.id === id ? updated : y)),
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Yard Update Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const addYardAppointment = useCallback(
    async (input: Omit<YardAppointment, 'id' | 'appointmentNumber' | 'status'>): Promise<boolean> => {
      try {
        const created = await wmsApi.createYardAppointment(input);
        setState((prev) => ({ ...prev, yardAppointments: [created, ...prev.yardAppointments] }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Book Dock Slot Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const addBinLocation = useCallback(
    async (input: Omit<BinLocation, 'id'>): Promise<boolean> => {
      try {
        const created = await wmsApi.createBin(input);
        setState((prev) => ({ ...prev, binLocations: [created, ...prev.binLocations] }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Create Bin Location Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const rfPackAndShipOrder = useCallback(
    async (input: {
      sessionId?: string;
      orderId: string;
      weightKg: number;
      boxType: string;
      carrier: string;
      service: string;
      cost: number;
      destination: string;
    }): Promise<ShipmentRecord | null> => {
      try {
        let sessionId = input.sessionId;
        if (!sessionId) {
          const session = await rfApi.createSession({
            mode: 'PACK_SHIP',
            referenceId: input.orderId,
            orderId: input.orderId,
          });
          sessionId = session.id || session.sessionId;
        }
        if (!sessionId) throw new Error('Unable to initialize RF pack session');

        const res = await rfApi.sealShip(sessionId, {
          boxType: input.boxType,
          weightKg: input.weightKg,
          carrier: input.carrier,
          service: input.service,
          destination: input.destination,
          cost: input.cost,
        });
        const shipment = 'shipment' in res && res.shipment ? res.shipment : (res as ShipmentRecord);
        const [shipments] = await Promise.all([
          logisticsApi.listShipments().catch(() => null),
          refreshOrdersAndInventory(),
        ]);
        if (shipments) setState((prev) => ({ ...prev, shipments }));
        return shipment;
      } catch (err) {
        notifyApiError(err, 'RF Seal & Ship Failed');
        return null;
      }
    },
    [refreshOrdersAndInventory, notifyApiError]
  );

  // =========================================================================
  // TMS / LOGISTICS ACTIONS
  // =========================================================================
  const createShipment = useCallback(
    async (input: {
      orderId?: string;
      orderNumber: string;
      carrier: string;
      service: string;
      destination: string;
      weightKg: number;
      cost: number;
    }): Promise<ShipmentRecord | null> => {
      try {
        const created = await logisticsApi.createShipment(input);
        await refreshOrdersAndInventory();
        setState((prev) => ({ ...prev, shipments: [created, ...prev.shipments] }));
        return created;
      } catch (err) {
        notifyApiError(err, 'Generate AWB Failed');
        return null;
      }
    },
    [refreshOrdersAndInventory, notifyApiError]
  );

  const resolveNdr = useCallback(
    async (shipmentId: string, resolution: 'REATTEMPT' | 'DELIVERED' | 'CONVERT_RTO'): Promise<boolean> => {
      try {
        await logisticsApi.resolveNdr(shipmentId, { action: resolution });
        const [shipments, orders, returnsList] = await Promise.all([
          logisticsApi.listShipments().catch(() => null),
          ordersApi.list().catch(() => null),
          resolution === 'CONVERT_RTO' ? returnsApi.list().catch(() => null) : Promise.resolve(null),
        ]);
        setState((prev) => ({
          ...prev,
          shipments: shipments ?? prev.shipments,
          orders: orders ?? prev.orders,
          returns: returnsList ?? prev.returns,
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'NDR Resolution Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const closeManifest = useCallback(
    async (manifestCode: string): Promise<boolean> => {
      try {
        await logisticsApi.closeManifest(manifestCode);
        const shipments = await logisticsApi.listShipments().catch(() => null);
        if (shipments) setState((prev) => ({ ...prev, shipments }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Close Manifest Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  // =========================================================================
  // PROCUREMENT & SUPPLIERS ACTIONS
  // =========================================================================
  const createPurchaseOrder = useCallback(
    async (input: { supplier: string; warehouse: string; sku: string; qty: number; totalAmount: number }): Promise<PurchaseOrderRecord | null> => {
      try {
        const created = await procurementApi.createPo(input);
        const notifications = await authApi.listNotifications().catch(() => null);
        setState((prev) => ({
          ...prev,
          purchaseOrders: [created, ...prev.purchaseOrders],
          notifications: notifications ?? prev.notifications,
        }));
        return created;
      } catch (err) {
        notifyApiError(err, 'Create PO Failed');
        return null;
      }
    },
    [notifyApiError]
  );

  const approvePurchaseOrder = useCallback(
    async (poId: string): Promise<boolean> => {
      try {
        const updated = await procurementApi.approvePo(poId);
        const notifications = await authApi.listNotifications().catch(() => null);
        setState((prev) => ({
          ...prev,
          purchaseOrders: prev.purchaseOrders.map((p) => (p.id === poId ? updated : p)),
          notifications: notifications ?? prev.notifications,
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Approve PO Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const sendPoAsn = useCallback(
    async (poId: string, dock: string): Promise<boolean> => {
      try {
        const grn = await procurementApi.sendAsn(poId, dock);
        const pos = await procurementApi.listPos().catch(() => null);
        setState((prev) => ({
          ...prev,
          grns: [grn, ...prev.grns.filter((g) => g.id !== grn.id)],
          purchaseOrders: pos ?? prev.purchaseOrders,
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Send ASN Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const threeWayMatchPo = useCallback(
    async (poId: string, invoiceNumber: string, invoiceAmount: number, invoiceQty: number): Promise<boolean> => {
      try {
        const updated = await procurementApi.threeWayMatch(poId, { invoiceNumber, invoiceAmount, invoiceQty });
        setState((prev) => ({
          ...prev,
          purchaseOrders: prev.purchaseOrders.map((p) => (p.id === poId ? updated : p)),
        }));
        return true;
      } catch (err) {
        notifyApiError(err, '3-Way Match Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const addSupplier = useCallback(
    async (input: Omit<SupplierRecord, 'id' | 'onTimePct' | 'qualityScore' | 'activePos' | 'status'>): Promise<boolean> => {
      try {
        const created = await procurementApi.createSupplier(input);
        setState((prev) => ({ ...prev, suppliers: [created, ...prev.suppliers] }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Add Supplier Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  // =========================================================================
  // PIM CATALOG ACTIONS
  // =========================================================================
  const saveProduct = useCallback(
    async (product: ProductRecord, isEdit?: boolean): Promise<boolean> => {
      try {
        const exists = isEdit ?? state.products.some((p) => p.id === product.id);
        const saved = exists
          ? await catalogApi.updateProduct(product.id, product)
          : await catalogApi.createProduct({
              sku: product.sku,
              name: product.name,
              category: product.category,
              brand: product.brand,
              unitPrice: product.unitPrice,
              completenessPct: product.completenessPct,
              channels: product.channels,
              status: product.status,
            });
        setState((prev) => ({
          ...prev,
          products: exists
            ? prev.products.map((p) => (p.id === saved.id ? saved : p))
            : [saved, ...prev.products],
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Save Product Failed');
        return false;
      }
    },
    [state.products, notifyApiError]
  );

  const syndicateProduct = useCallback(
    async (productId: string): Promise<boolean> => {
      try {
        const updated = await catalogApi.syndicateProduct(productId);
        setState((prev) => ({
          ...prev,
          products: prev.products.map((p) => (p.id === productId ? updated : p)),
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Syndication Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  // =========================================================================
  // CUSTOMERS & STORE OPS ACTIONS
  // =========================================================================
  const addCustomer = useCallback(
    async (input: Omit<CustomerRecord, 'id' | 'ordersYtd' | 'creditUsed' | 'status'>): Promise<boolean> => {
      try {
        const created = await customersApi.createCustomer(input);
        setState((prev) => ({ ...prev, customers: [created, ...prev.customers] }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Add Customer Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const createStoreTask = useCallback(
    async (input: Omit<StoreOpsTask, 'id' | 'ticket' | 'status'>): Promise<boolean> => {
      try {
        const created = await customersApi.createStoreTask(input);
        setState((prev) => ({ ...prev, storeTasks: [created, ...prev.storeTasks] }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Create Store Task Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const advanceStoreTask = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        const updated = await customersApi.advanceStoreTask(id);
        setState((prev) => ({
          ...prev,
          storeTasks: prev.storeTasks.map((t) => (t.id === id ? updated : t)),
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Update Store Task Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  // =========================================================================
  // RETURNS (RMA) ACTIONS
  // =========================================================================
  const createRma = useCallback(
    async (input: { orderNumber: string; sku: string; warehouse: string; reason: string; qty: number; refundAmount: number }): Promise<boolean> => {
      try {
        const created = await returnsApi.create(input);
        setState((prev) => ({ ...prev, returns: [created, ...prev.returns] }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Create RMA Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const processRmaQc = useCallback(
    async (rmaId: string, result: 'PASSED' | 'FAILED'): Promise<boolean> => {
      try {
        const updated = await returnsApi.submitQc(rmaId, result);
        setState((prev) => ({
          ...prev,
          returns: prev.returns.map((r) => (r.id === rmaId ? updated : r)),
        }));
        if (result === 'PASSED') {
          await refreshInventoryAll();
        }
        return true;
      } catch (err) {
        notifyApiError(err, 'RMA QC Failed');
        return false;
      }
    },
    [refreshInventoryAll, notifyApiError]
  );

  // =========================================================================
  // BILLING & 3PL ACTIONS
  // =========================================================================
  const reconcileSettlement = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        const updated = await billingApi.reconcileSettlement(id);
        setState((prev) => ({
          ...prev,
          settlements: prev.settlements.map((s) => (s.id === id ? updated : s)),
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Reconciliation Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const disputeSettlement = useCallback(
    async (id: string, disputeNote: string): Promise<boolean> => {
      try {
        const updated = await billingApi.disputeSettlement(id, disputeNote);
        setState((prev) => ({
          ...prev,
          settlements: prev.settlements.map((s) => (s.id === id ? updated : s)),
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Dispute Submission Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const advanceThreePlBill = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        const updated = await billingApi.advanceThreePl(id);
        setState((prev) => ({
          ...prev,
          threePlBills: prev.threePlBills.map((b) => (b.id === id ? updated : b)),
        }));
        return true;
      } catch (err) {
        notifyApiError(err, '3PL Billing Action Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  // =========================================================================
  // WORKFLOWS & INTEGRATIONS ACTIONS
  // =========================================================================
  const toggleWorkflowRule = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        const updated = await workflowApi.toggleRule(id);
        setState((prev) => ({
          ...prev,
          workflows: prev.workflows.map((w) => (w.id === id ? updated : w)),
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Workflow Toggle Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const saveWorkflowGraph = useCallback(
    async (graph: WorkflowGraph, version?: string): Promise<boolean> => {
      try {
        const saved = await workflowApi.saveGraph({ ...graph, version });
        setState((prev) => ({
          ...prev,
          workflowGraph: { nodes: saved.nodes ?? graph.nodes, edges: saved.edges ?? graph.edges },
          workflowVersion: saved.version || version || prev.workflowVersion,
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Workflow Save Rejected');
        return false;
      }
    },
    [notifyApiError]
  );

  const simulateWorkflowGraph = useCallback(async (): Promise<string[]> => {
    try {
      const res = await workflowApi.simulateGraph();
      if (res.traversedNodeIds?.length) return res.traversedNodeIds;
      if (res.trace?.length) return res.trace.map((t) => t.nodeId);
      return state.workflowGraph.nodes.map((n) => n.id);
    } catch (err) {
      notifyApiError(err, 'Workflow Simulation Failed');
      return [];
    }
  }, [state.workflowGraph.nodes, notifyApiError]);

  const replayDomainEvent = useCallback(
    async (eventId: string): Promise<boolean> => {
      try {
        const updated = await integrationApi.replayEvent(eventId);
        const normalized = normalizeEvent(updated as unknown as Record<string, unknown>);
        setState((prev) => ({
          ...prev,
          domainEvents: prev.domainEvents.map((e) => (e.id === eventId ? normalized : e)),
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Event Replay Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const addWebhook = useCallback(
    async (input: { name: string; event: string; url: string }): Promise<boolean> => {
      try {
        const created = await integrationApi.createWebhook(input);
        setState((prev) => ({ ...prev, webhooks: [created, ...prev.webhooks] }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Webhook Rejected');
        return false;
      }
    },
    [notifyApiError]
  );

  const retryWebhook = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        const updated = await integrationApi.retryWebhook(id);
        setState((prev) => ({
          ...prev,
          webhooks: prev.webhooks.map((w) => (w.id === id ? updated : w)),
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Webhook Retry Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const addApiKey = useCallback(
    async (label: string, scopes: string): Promise<{ credential: ApiCredential; rawSecret?: string } | null> => {
      try {
        const created = await integrationApi.createCredential({ label, scopes });
        const rawSecret = created.rawKey || created.secret || created.apiKey;
        const cred: ApiCredential = {
          id: created.id,
          label: created.label,
          prefix: created.prefix,
          scopes: created.scopes,
          created: created.created,
          status: created.status,
        };
        setState((prev) => ({ ...prev, apiKeys: [cred, ...prev.apiKeys] }));
        return { credential: cred, rawSecret };
      } catch (err) {
        notifyApiError(err, 'Create API Key Failed');
        return null;
      }
    },
    [notifyApiError]
  );

  const revokeApiKey = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        const updated = await integrationApi.revokeCredential(id);
        setState((prev) => ({
          ...prev,
          apiKeys: prev.apiKeys.map((k) => (k.id === id ? updated : k)),
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Revoke API Key Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  // =========================================================================
  // TENANT ADMIN & PLATFORM SUPER ADMIN ACTIONS
  // =========================================================================
  const toggleRbacPermission = useCallback(
    async (role: UserRole, perm: PermissionKey): Promise<void> => {
      const nextEnabled = !state.rbacMatrix[role]?.[perm];
      try {
        const updatedMatrix = await adminApi.updateRbac({ role, permission: perm, enabled: nextEnabled });
        const [audits] = await Promise.all([adminApi.listAuditLogs().catch(() => null)]);
        setState((prev) => ({
          ...prev,
          rbacMatrix:
            updatedMatrix && Object.keys(updatedMatrix).length > 0
              ? updatedMatrix
              : {
                  ...prev.rbacMatrix,
                  [role]: { ...(prev.rbacMatrix[role] ?? {}), [perm]: nextEnabled },
                },
          auditLogs: audits ?? prev.auditLogs,
        }));
      } catch (err) {
        notifyApiError(err, 'RBAC Update Rejected');
      }
    },
    [state.rbacMatrix, notifyApiError]
  );

  const inviteTenantUser = useCallback(
    async (input: { tenantId: string; fullName: string; email: string; role: UserRole; warehouseScope: string }): Promise<boolean> => {
      try {
        const created = await adminApi.inviteUser({
          fullName: input.fullName,
          email: input.email,
          role: input.role,
          warehouseScope: input.warehouseScope,
        });
        const audits = await adminApi.listAuditLogs().catch(() => null);
        setState((prev) => ({
          ...prev,
          tenantUsers: [created, ...prev.tenantUsers],
          auditLogs: audits ?? prev.auditLogs,
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'User Invite Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const updateTenantUserRole = useCallback(
    async (userId: string, role: UserRole): Promise<boolean> => {
      try {
        const updated = await adminApi.updateUser(userId, { role });
        setState((prev) => ({
          ...prev,
          tenantUsers: prev.tenantUsers.map((u) => (u.id === userId ? updated : u)),
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Role Change Rejected');
        return false;
      }
    },
    [notifyApiError]
  );

  const toggleTenantUserStatus = useCallback(
    async (userId: string): Promise<boolean> => {
      const current = state.tenantUsers.find((u) => u.id === userId);
      const nextStatus: TenantUserRecord['status'] = current?.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
      try {
        const updated = await adminApi.updateUser(userId, { status: nextStatus });
        setState((prev) => ({
          ...prev,
          tenantUsers: prev.tenantUsers.map((u) => (u.id === userId ? updated : u)),
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'User Status Update Rejected');
        return false;
      }
    },
    [state.tenantUsers, notifyApiError]
  );

  const revokeTenantUserSessions = useCallback(
    async (userId: string): Promise<boolean> => {
      try {
        await adminApi.revokeUserSessions(userId);
        return true;
      } catch (err) {
        notifyApiError(err, 'Revoke Sessions Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const addTenant = useCallback(
    async (tenant: TenantRecord, initialAdminEmail?: string): Promise<boolean> => {
      try {
        const created = await platformApi.createTenant({
          code: tenant.code,
          name: tenant.name,
          portalName: tenant.portalName,
          accentColor: tenant.accentColor,
          plan: tenant.plan,
          region: tenant.region,
          seatLimit: tenant.seatLimit,
          orderQuota: tenant.orderQuota,
          mrr: tenant.mrr,
          customDomain: tenant.customDomain,
          ssoEnabled: tenant.ssoEnabled,
          mfaRequired: tenant.mfaRequired,
          enabledModules: tenant.enabledModules,
          initialAdminEmail,
        });
        const audits = await platformApi.listAuditLogs().catch(() => null);
        setState((prev) => ({
          ...prev,
          tenants: [created, ...prev.tenants],
          auditLogs: audits ?? prev.auditLogs,
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Tenant Provisioning Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const toggleTenantStatus = useCallback(
    async (id: string): Promise<TenantRecord | undefined> => {
      const target = state.tenants.find((t) => t.id === id);
      const nextStatus: TenantRecord['status'] = target?.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
      try {
        const updated = await platformApi.updateTenantStatus(id, nextStatus);
        setState((prev) => ({
          ...prev,
          tenants: prev.tenants.map((t) => (t.id === id ? updated : t)),
        }));
        return updated;
      } catch (err) {
        notifyApiError(err, 'Tenant Status Update Failed');
        return undefined;
      }
    },
    [state.tenants, notifyApiError]
  );

  const updateTenantBranding = useCallback(
    async (
      tenantId: string,
      updates: { portalName?: string; customDomain?: string; accentColor?: string; ssoEnabled?: boolean; mfaRequired?: boolean },
      scope: 'admin' | 'platform' = 'admin'
    ): Promise<boolean> => {
      try {
        const updated =
          scope === 'platform'
            ? await platformApi.updateTenantBranding(tenantId, updates)
            : await adminApi.updateBranding(updates);
        if (updated.id === activeTenant.id) {
          setActiveTenantState(updated);
        }
        setState((prev) => ({
          ...prev,
          tenants: prev.tenants.map((t) => (t.id === updated.id ? updated : t)),
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Update Branding Failed');
        return false;
      }
    },
    [activeTenant.id, notifyApiError]
  );

  const toggleTenantModule = useCallback(
    async (tenantId: string, mod: TenantModuleKey): Promise<boolean> => {
      const target = state.tenants.find((t) => t.id === tenantId);
      if (!target) return false;
      const enabledModules = target.enabledModules.includes(mod)
        ? target.enabledModules.filter((m) => m !== mod)
        : [...target.enabledModules, mod];
      try {
        const updated = await platformApi.updateTenantModules(tenantId, enabledModules);
        if (updated.id === activeTenant.id) {
          setActiveTenantState(updated);
        }
        setState((prev) => ({
          ...prev,
          tenants: prev.tenants.map((t) => (t.id === tenantId ? updated : t)),
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Module Flag Update Failed');
        return false;
      }
    },
    [state.tenants, activeTenant.id, notifyApiError]
  );

  const updateTenantPlan = useCallback(
    async (tenantId: string, plan: TenantRecord['plan'], mrr: number, orderQuota: number, seatLimit: number): Promise<boolean> => {
      try {
        const updated = await platformApi.updateTenantSubscription(tenantId, { plan, mrr, orderQuota, seatLimit });
        if (updated.id === activeTenant.id) {
          setActiveTenantState(updated);
        }
        setState((prev) => ({
          ...prev,
          tenants: prev.tenants.map((t) => (t.id === tenantId ? updated : t)),
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Update Subscription Failed');
        return false;
      }
    },
    [activeTenant.id, notifyApiError]
  );

  const approveNotification = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        await authApi.approveNotification(id);
        const [notifications, pos, settlements] = await Promise.all([
          authApi.listNotifications().catch(() => null),
          procurementApi.listPos().catch(() => null),
          billingApi.listSettlements().catch(() => null),
        ]);
        setState((prev) => ({
          ...prev,
          notifications: notifications ?? prev.notifications.map((n) => (n.id === id ? { ...n, status: 'APPROVED' } : n)),
          purchaseOrders: pos ?? prev.purchaseOrders,
          settlements: settlements ?? prev.settlements,
        }));
        return true;
      } catch (err) {
        notifyApiError(err, 'Approval Failed');
        return false;
      }
    },
    [notifyApiError]
  );

  const value: AppContextValue = {
    ...state,
    currentUser,
    authLoading,
    dataLoading,
    workspaces,
    activeWorkspace,
    activeTenant,
    setActiveWorkspace,
    setActiveTenantById,
    activeRole,
    isSuperAdmin,
    impersonatingTenantId,
    impersonatedBy,
    startImpersonation,
    stopImpersonation,
    isModuleEnabled,
    hasPermission,
    toggleRbacPermission,
    isAuthenticated,
    signIn,
    signOut,
    refreshWorkspaceData,
    userEmail: currentUser?.email ?? '',
    userFullName: currentUser?.fullName ?? '',
    warehouseScope: currentUser?.warehouseScope ?? 'All Warehouses',
    inspectorOpen,
    setInspectorOpen,
    sidebarCollapsed,
    setSidebarCollapsed,
    liveStreamEnabled,
    setLiveStreamEnabled,
    sseConnected,
    toasts,
    notify,
    notifyApiError,
    dismissToast,
    updateUserProfile,
    changeUserPassword,
    createOrder,
    bulkImportOrders,
    allocateOrder,
    bulkAllocateOrders,
    rerouteOrderWarehouse,
    splitSalesOrder,
    shipOrder,
    cancelOrder,
    adjustInventory,
    transferStock,
    updateChannelBuffers,
    bulkImportInventory,
    addLotBatch,
    toggleLotQuarantine,
    createBundle,
    createCycleCount,
    submitBlindCycleCount,
    approveCycleCountVariance,
    recountCycleCount,
    draftReorderPo,
    completeGrnPutaway,
    createGrnFromPo,
    createWave,
    advanceWave,
    advanceYardAppointment,
    addYardAppointment,
    addBinLocation,
    rfPackAndShipOrder,
    createShipment,
    resolveNdr,
    closeManifest,
    createPurchaseOrder,
    approvePurchaseOrder,
    sendPoAsn,
    threeWayMatchPo,
    addSupplier,
    saveProduct,
    syndicateProduct,
    addCustomer,
    advanceStoreTask,
    createStoreTask,
    createRma,
    processRmaQc,
    reconcileSettlement,
    disputeSettlement,
    advanceThreePlBill,
    toggleWorkflowRule,
    saveWorkflowGraph,
    simulateWorkflowGraph,
    retryWebhook,
    addWebhook,
    replayDomainEvent,
    addApiKey,
    revokeApiKey,
    addTenant,
    toggleTenantStatus,
    updateTenantBranding,
    toggleTenantModule,
    updateTenantPlan,
    inviteTenantUser,
    updateTenantUserRole,
    toggleTenantUserStatus,
    revokeTenantUserSessions,
    approveNotification,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

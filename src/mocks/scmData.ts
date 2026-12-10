import type {
  CustomerRecord,
  InboundGrn,
  InventoryRecord,
  PickingWave,
  ProductRecord,
  PurchaseOrderRecord,
  ReturnRecord,
  SalesOrder,
  SettlementRecord,
  ShipmentRecord,
  SupplierRecord,
  TenantRecord,
  WarehouseNode,
} from '../types/domain';

export const REVENUE_TREND_DATA = [
  { month: 'Jul', revenue: 1.82, slaPct: 97.2, forecast: 1.8 },
  { month: 'Aug', revenue: 2.04, slaPct: 97.8, forecast: 2.0 },
  { month: 'Sep', revenue: 2.19, slaPct: 98.1, forecast: 2.15 },
  { month: 'Oct', revenue: 2.45, slaPct: 98.4, forecast: 2.4 },
  { month: 'Nov', revenue: 2.88, slaPct: 98.9, forecast: 2.75 },
  { month: 'Dec', revenue: 3.12, slaPct: 99.1, forecast: 3.05 },
];

export const REGIONAL_FULFILLMENT_DATA = [
  { region: 'US-East', orders: 14200, onTime: 98.4 },
  { region: 'US-West', orders: 11800, onTime: 99.1 },
  { region: 'EU-Central', orders: 8400, onTime: 97.6 },
  { region: 'APAC-SG', orders: 6100, onTime: 98.8 },
];

export const MOCK_ORDERS: SalesOrder[] = [
  {
    id: 'ord-1',
    orderNumber: 'ORD-2026-88412',
    channel: 'Shopify',
    customer: 'Apex Electronics Retail',
    warehouse: 'Newark FC-02',
    itemsCount: 4,
    totalAmount: 14820.0,
    slaDeadline: 'Today 16:00 EST',
    status: 'ALLOCATED',
    lines: [
      { sku: 'NX-PRO-400', name: 'Enterprise Edge Gateway', qty: 10, allocated: 10, price: 1200 },
      { sku: 'NX-CAB-102', name: 'Shielded Fiber Patch 10m', qty: 40, allocated: 40, price: 70.5 },
    ],
  },
  {
    id: 'ord-2',
    orderNumber: 'ORD-2026-88413',
    channel: 'Amazon',
    customer: 'Prime Direct Fulfillment',
    warehouse: 'Chicago Hub-01',
    itemsCount: 2,
    totalAmount: 4290.5,
    slaDeadline: 'Today 18:00 EST',
    status: 'PICKING',
    lines: [{ sku: 'NX-SEN-210', name: 'Cold-Chain IoT Sensor', qty: 30, allocated: 30, price: 143.02 }],
  },
  {
    id: 'ord-3',
    orderNumber: 'ORD-2026-88414',
    channel: 'B2B EDI',
    customer: 'Nordic Health Logistics',
    warehouse: 'Newark FC-02',
    itemsCount: 1,
    totalAmount: 58400.0,
    slaDeadline: 'Tomorrow 10:00 EST',
    status: 'EXCEPTION',
    exceptionReason: 'Insufficient unreserved stock in Newark FC-02 (short 12 units)',
    lines: [{ sku: 'NX-MED-900', name: 'Pharma Thermal Container', qty: 40, allocated: 28, price: 1460 }],
  },
  {
    id: 'ord-4',
    orderNumber: 'ORD-2026-88415',
    channel: 'Direct',
    customer: 'Horizon Manufacturing',
    warehouse: 'Dallas DC-04',
    itemsCount: 3,
    totalAmount: 9120.0,
    slaDeadline: 'Dec 12, 12:00 CST',
    status: 'SHIPPED',
    lines: [{ sku: 'NX-ACT-315', name: 'Pneumatic Valve Assembly', qty: 24, allocated: 24, price: 380 }],
  },
  {
    id: 'ord-5',
    orderNumber: 'ORD-2026-88416',
    channel: 'Shopify',
    customer: 'Metro Urban Pharmacy',
    warehouse: 'LA West-03',
    itemsCount: 2,
    totalAmount: 3180.0,
    slaDeadline: 'Dec 12, 15:00 PST',
    status: 'DELIVERED',
    lines: [{ sku: 'NX-SEN-210', name: 'Cold-Chain IoT Sensor', qty: 22, allocated: 22, price: 144.54 }],
  },
];

export const MOCK_INVENTORY: InventoryRecord[] = [
  { id: 'inv-1', sku: 'NX-PRO-400', name: 'Enterprise Edge Gateway', warehouse: 'Newark FC-02', batch: 'BCH-2611A', abcClass: 'A', onHand: 420, reserved: 85, available: 335, reorderPoint: 100, status: 'IN_STOCK' },
  { id: 'inv-2', sku: 'NX-MED-900', name: 'Pharma Thermal Container', warehouse: 'Newark FC-02', batch: 'BCH-2610C', abcClass: 'A', onHand: 40, reserved: 28, available: 12, reorderPoint: 50, expiryDate: '2027-06-30', status: 'LOW_STOCK' },
  { id: 'inv-3', sku: 'NX-SEN-210', name: 'Cold-Chain IoT Sensor', warehouse: 'Chicago Hub-01', batch: 'BCH-2612B', abcClass: 'B', onHand: 890, reserved: 140, available: 750, reorderPoint: 150, status: 'IN_STOCK' },
  { id: 'inv-4', sku: 'NX-ACT-315', name: 'Pneumatic Valve Assembly', warehouse: 'Dallas DC-04', batch: 'BCH-2609F', abcClass: 'B', onHand: 165, reserved: 45, available: 120, reorderPoint: 60, status: 'IN_STOCK' },
  { id: 'inv-5', sku: 'NX-CAB-102', name: 'Shielded Fiber Patch 10m', warehouse: 'LA West-03', batch: 'BCH-2608D', abcClass: 'C', onHand: 0, reserved: 0, available: 0, reorderPoint: 200, status: 'OUT_OF_STOCK' },
];

export const MOCK_WAREHOUSES: WarehouseNode[] = [
  { id: 'wh-1', code: 'EWR-FC02', name: 'Newark FC-02', region: 'US-East', utilizationPct: 86, activeWaves: 6, openGrns: 4, pickRatePerHr: 142, status: 'HEALTHY' },
  { id: 'wh-2', code: 'ORD-HB01', name: 'Chicago Hub-01', region: 'US-Central', utilizationPct: 74, activeWaves: 4, openGrns: 2, pickRatePerHr: 128, status: 'HEALTHY' },
  { id: 'wh-3', code: 'LAX-WS03', name: 'LA West-03', region: 'US-West', utilizationPct: 93, activeWaves: 8, openGrns: 7, pickRatePerHr: 156, status: 'DELAYED' },
  { id: 'wh-4', code: 'DFW-DC04', name: 'Dallas DC-04', region: 'US-South', utilizationPct: 68, activeWaves: 3, openGrns: 1, pickRatePerHr: 119, status: 'HEALTHY' },
];

export const MOCK_GRNS: InboundGrn[] = [
  { id: 'grn-1', grnNumber: 'GRN-77401', poNumber: 'PO-90410', supplier: 'Shenzhen MicroTech', warehouse: 'Newark FC-02', receivedQty: 500, expectedQty: 500, dock: 'Dock B-04', putawayBin: 'Z1-R04-B12', status: 'COMPLETED' },
  { id: 'grn-2', grnNumber: 'GRN-77402', poNumber: 'PO-90412', supplier: 'Nordic ColdPack GmbH', warehouse: 'Chicago Hub-01', receivedQty: 120, expectedQty: 200, dock: 'Dock A-01', putawayBin: 'Z3-R02-B05', status: 'PROCESSING' },
  { id: 'grn-3', grnNumber: 'GRN-77403', poNumber: 'PO-90418', supplier: 'Pacific Cable Works', warehouse: 'LA West-03', receivedQty: 0, expectedQty: 1000, dock: 'Dock C-02', putawayBin: 'Pending', status: 'PENDING' },
];

export const MOCK_WAVES: PickingWave[] = [
  { id: 'wv-1', waveNumber: 'WV-2026-411', warehouse: 'Newark FC-02', zone: 'Zone A (Fast-Move)', orders: 48, units: 312, pickerTeam: 'Alpha Shift', progressPct: 78, status: 'PICKING' },
  { id: 'wv-2', waveNumber: 'WV-2026-412', warehouse: 'Newark FC-02', zone: 'Zone C (Cold Chain)', orders: 19, units: 64, pickerTeam: 'Cold-Ops', progressPct: 0, status: 'NEW' },
  { id: 'wv-3', waveNumber: 'WV-2026-410', warehouse: 'Chicago Hub-01', zone: 'Zone B (Bulk)', orders: 62, units: 490, pickerTeam: 'Bravo Shift', progressPct: 100, status: 'COMPLETED' },
];

export const MOCK_SHIPMENTS: ShipmentRecord[] = [
  { id: 'shp-1', awb: 'FX-8829104412', orderNumber: 'ORD-2026-88415', carrier: 'FedEx Priority', service: '2-Day Air', manifest: 'MNF-2026-109', destination: 'Austin, TX', eta: 'Dec 11, 17:00', status: 'IN_TRANSIT' },
  { id: 'shp-2', awb: 'UP-1Z999AA1019', orderNumber: 'ORD-2026-88416', carrier: 'UPS Ground', service: 'Commercial', manifest: 'MNF-2026-108', destination: 'Los Angeles, CA', eta: 'Delivered', status: 'DELIVERED' },
  { id: 'shp-3', awb: 'DH-5540192831', orderNumber: 'ORD-2026-88399', carrier: 'DHL Express', service: 'International', manifest: 'MNF-2026-107', destination: 'Stockholm, SE', eta: 'Action Required', status: 'NDR' },
];

export const MOCK_POS: PurchaseOrderRecord[] = [
  { id: 'po-1', poNumber: 'PO-90412', supplier: 'Nordic ColdPack GmbH', warehouse: 'Chicago Hub-01', itemsCount: 3, totalAmount: 68400, expectedDate: 'Dec 14, 2026', matchStatus: 'PENDING', status: 'APPROVED' },
  { id: 'po-2', poNumber: 'PO-90410', supplier: 'Shenzhen MicroTech', warehouse: 'Newark FC-02', itemsCount: 5, totalAmount: 42150, expectedDate: 'Dec 10, 2026', matchStatus: 'MATCHED', status: 'COMPLETED' },
  { id: 'po-3', poNumber: 'PO-90419', supplier: 'Pacific Cable Works', warehouse: 'LA West-03', itemsCount: 2, totalAmount: 18900, expectedDate: 'Dec 18, 2026', matchStatus: 'PENDING', status: 'DRAFT' },
];

export const MOCK_SUPPLIERS: SupplierRecord[] = [
  { id: 'sup-1', code: 'SUP-MICRO', name: 'Shenzhen MicroTech', category: 'IoT & Gateways', leadTimeDays: 12, onTimePct: 97.4, qualityScore: 99.1, activePos: 4, status: 'ACTIVE' },
  { id: 'sup-2', code: 'SUP-NORDIC', name: 'Nordic ColdPack GmbH', category: 'Thermal Packaging', leadTimeDays: 9, onTimePct: 94.8, qualityScore: 98.5, activePos: 2, status: 'ACTIVE' },
  { id: 'sup-3', code: 'SUP-PACIFIC', name: 'Pacific Cable Works', category: 'Cabling & Accessories', leadTimeDays: 15, onTimePct: 89.2, qualityScore: 95.0, activePos: 3, status: 'PENDING' },
];

export const MOCK_PRODUCTS: ProductRecord[] = [
  { id: 'prd-1', sku: 'NX-PRO-400', name: 'Enterprise Edge Gateway', category: 'Hardware', brand: 'NexusCore', unitPrice: 1200, completenessPct: 100, channels: ['Shopify', 'B2B EDI', 'Direct'], status: 'PUBLISHED' },
  { id: 'prd-2', sku: 'NX-MED-900', name: 'Pharma Thermal Container', category: 'Cold Chain', brand: 'BioShield', unitPrice: 1460, completenessPct: 96, channels: ['B2B EDI', 'Direct'], status: 'PUBLISHED' },
  { id: 'prd-3', sku: 'NX-SEN-210', name: 'Cold-Chain IoT Sensor', category: 'Sensors', brand: 'NexusCore', unitPrice: 144.5, completenessPct: 92, channels: ['Amazon', 'Shopify'], status: 'PUBLISHED' },
  { id: 'prd-4', sku: 'NX-CAB-102', name: 'Shielded Fiber Patch 10m', category: 'Accessories', brand: 'OptiLink', unitPrice: 70.5, completenessPct: 78, channels: ['Direct'], status: 'DRAFT' },
];

export const MOCK_CUSTOMERS: CustomerRecord[] = [
  { id: 'cust-1', code: 'CUST-APEX', name: 'Apex Electronics Retail', segment: 'B2B Enterprise', tier: 'Platinum', ordersYtd: 142, creditLimit: 250000, status: 'ACTIVE' },
  { id: 'cust-2', code: 'CUST-NORD', name: 'Nordic Health Logistics', segment: 'B2B Enterprise', tier: 'Gold', ordersYtd: 68, creditLimit: 500000, status: 'ACTIVE' },
  { id: 'cust-3', code: 'CUST-METRO', name: 'Metro Urban Pharmacy', segment: 'Wholesale', tier: 'Silver', ordersYtd: 31, creditLimit: 75000, status: 'ACTIVE' },
];

export const MOCK_RETURNS: ReturnRecord[] = [
  { id: 'rma-1', rmaNumber: 'RMA-2026-1041', orderNumber: 'ORD-2026-88102', sku: 'NX-SEN-210', reason: 'Damaged outer seal', qty: 4, refundAmount: 578.0, qcStatus: 'PASSED', status: 'RESTOCKED' },
  { id: 'rma-2', rmaNumber: 'RMA-2026-1042', orderNumber: 'ORD-2026-88219', sku: 'NX-PRO-400', reason: 'Wrong voltage spec ordered', qty: 1, refundAmount: 1200.0, qcStatus: 'PENDING', status: 'REQUESTED' },
];

export const MOCK_SETTLEMENTS: SettlementRecord[] = [
  { id: 'stl-1', ref: 'STL-8821', channel: 'Amazon Marketplace', period: 'Dec 1–Dec 7', grossAmount: 184200, fees: 22104, netPayout: 162096, variance: 0, status: 'RECONCILED' },
  { id: 'stl-2', ref: 'STL-8822', channel: 'Shopify Payments', period: 'Dec 1–Dec 7', grossAmount: 94500, fees: 2740, netPayout: 91760, variance: 0, status: 'RECONCILED' },
  { id: 'stl-3', ref: 'STL-8823', channel: 'COD Carrier Remittance (DHL)', period: 'Nov 24–Nov 30', grossAmount: 31400, fees: 942, netPayout: 30458, variance: 420, status: 'DISPUTED' },
];

export const MOCK_TENANTS: TenantRecord[] = [
  { id: 'ten-1', code: 'global-retail', name: 'Global Retail Corp', plan: 'Enterprise', region: 'us-east-1', activeUsers: 184, monthlyOrders: 142500, mrr: 14500, customDomain: 'scm.globalretail.io', status: 'ACTIVE' },
  { id: 'ten-2', code: 'freshcart-d2c', name: 'FreshCart D2C', plan: 'Growth', region: 'us-west-2', activeUsers: 46, monthlyOrders: 38200, mrr: 4900, customDomain: 'ops.freshcart.co', status: 'ACTIVE' },
  { id: 'ten-3', code: 'global-3pl', name: 'Global 3PL Network', plan: 'Enterprise', region: 'eu-central-1', activeUsers: 312, monthlyOrders: 290400, mrr: 22000, customDomain: 'portal.global3pl.eu', status: 'ACTIVE' },
  { id: 'ten-4', code: 'aurora-apparel', name: 'Aurora Apparel Ltd', plan: 'Starter', region: 'us-east-1', activeUsers: 12, monthlyOrders: 4100, mrr: 1200, customDomain: 'aurora.nexus-scm.io', status: 'SUSPENDED' },
];

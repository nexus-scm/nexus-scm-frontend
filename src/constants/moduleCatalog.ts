import type { TenantModuleKey, TenantRecord } from '../types/domain';

export interface ModuleCatalogItem {
  code: TenantModuleKey;
  name: string;
  tier: 'Core' | 'Growth' | 'Enterprise' | 'Add-On';
  category: 'Fulfillment' | 'Supply & Catalog' | 'Finance & Reverse' | 'Intelligence & Automation';
  description: string;
  capabilities: string[];
  monthlyAddonPrice: number;
}

export const TENANT_MODULE_CATALOG: ModuleCatalogItem[] = [
  {
    code: 'OMS',
    name: 'Order Management & Distributed Order Routing (OMS)',
    tier: 'Core',
    category: 'Fulfillment',
    description: 'Omnichannel order capture, split-order routing, allocation, SLA control, and BOPIS/SFS store fulfillment.',
    capabilities: ['Multi-channel ingestion', 'DOM split & reroute', 'Bulk allocation', 'BOPIS & Ship-from-Store', 'Tax invoices'],
    monthlyAddonPrice: 0,
  },
  {
    code: 'IMS',
    name: 'Unified Inventory & FEFO Lot Ledger (IMS)',
    tier: 'Core',
    category: 'Fulfillment',
    description: 'Real-time ATP inventory, channel safety buffers, FEFO expiry quarantine, bundles/kits, and blind cycle counts.',
    capabilities: ['ATP & channel buffers', 'Inter-DC transfers', 'FEFO lot quarantine', 'Virtual bundles', 'Blind cycle counts'],
    monthlyAddonPrice: 0,
  },
  {
    code: 'WMS',
    name: 'Warehouse Control Tower & RF Pack-Ship (WMS)',
    tier: 'Core',
    category: 'Fulfillment',
    description: 'Yard & dock scheduling, inbound GRN putaway, wave picking, bin slotting, and barcode RF pack-ship validation.',
    capabilities: ['Yard & dock appointments', 'GRN receiving & putaway', 'Wave picking & pick lists', 'RF barcode scan-pack', 'Bin utilization'],
    monthlyAddonPrice: 0,
  },
  {
    code: 'TMS',
    name: 'Logistics, Rate Shopping & Carrier NDR (TMS)',
    tier: 'Core',
    category: 'Fulfillment',
    description: 'Multi-carrier rate shopping, AWB label printing, manifest closure, and NDR/RTO exception resolution.',
    capabilities: ['Carrier rate shopping', 'AWB labels & manifests', 'NDR re-attempt & RTO', 'Transit SLA tracking'],
    monthlyAddonPrice: 0,
  },
  {
    code: 'PROCUREMENT',
    name: 'Procurement, Suppliers & 3-Way Match',
    tier: 'Core',
    category: 'Supply & Catalog',
    description: 'Purchase order approvals, vendor scorecards, inbound ASN handoff to WMS, and automated 3-way invoice matching.',
    capabilities: ['PO approval workflow', 'ASN to WMS dock', '3-way PO/GRN/Invoice match', 'Supplier scorecards'],
    monthlyAddonPrice: 0,
  },
  {
    code: 'PIM',
    name: 'Product Information Management & Syndication (PIM)',
    tier: 'Growth',
    category: 'Supply & Catalog',
    description: 'Master SKU catalog, channel pricing, attributes, and multi-marketplace catalog syndication.',
    capabilities: ['Master SKU attributes', 'Channel syndication', 'CSV import/export', 'Multi-channel pricing'],
    monthlyAddonPrice: 650,
  },
  {
    code: 'RETURNS',
    name: 'Returns, Reverse Logistics & QC Disposition (RMA)',
    tier: 'Growth',
    category: 'Finance & Reverse',
    description: 'RMA intake, automated RTO-to-RMA conversion, warehouse QC inspection, and restock or quarantine disposition.',
    capabilities: ['RMA lifecycle', 'RTO auto-intake', 'QC Pass restock', 'QC Fail quarantine & refund'],
    monthlyAddonPrice: 550,
  },
  {
    code: 'BILLING_3PL',
    name: 'Marketplace Reconciliation & 3PL Billing',
    tier: 'Add-On',
    category: 'Finance & Reverse',
    description: 'Marketplace payout reconciliation, fee discrepancy disputes, and multi-client 3PL storage/handling invoicing.',
    capabilities: ['Marketplace settlements', 'Dispute management', '3PL client billing', 'Invoice lifecycle'],
    monthlyAddonPrice: 1200,
  },
  {
    code: 'ANALYTICS',
    name: 'Demand Forecasting & Custom Dashboard Builder',
    tier: 'Growth',
    category: 'Intelligence & Automation',
    description: 'Multi-horizon SKU demand projections, promotional uplift modeling, auto-PO drafting, and custom KPI dashboards.',
    capabilities: ['4w/6w/12w demand forecast', 'Peak uplift simulation', 'Auto-draft POs', 'Custom widget builder'],
    monthlyAddonPrice: 900,
  },
  {
    code: 'AI_COPILOT',
    name: 'Nexus Operations Copilot',
    tier: 'Enterprise',
    category: 'Intelligence & Automation',
    description: 'Natural-language operational diagnostics over live OMS/IMS/WMS/TMS telemetry with executable remediation actions.',
    capabilities: ['Natural-language ops queries', 'Exception root-cause', '1-click rebalance & NDR actions'],
    monthlyAddonPrice: 1400,
  },
  {
    code: 'WORKFLOWS',
    name: 'Visual Workflow Automation Engine',
    tier: 'Enterprise',
    category: 'Intelligence & Automation',
    description: 'Drag-and-drop Kafka event topology builder, approval gates, cycle validation, path simulation, and rules registry.',
    capabilities: ['Drag-and-drop node canvas', 'DAG cycle detection', 'Live path simulation', 'Rules registry'],
    monthlyAddonPrice: 1100,
  },
];

export const PLAN_DEFAULTS: Record<
  TenantRecord['plan'],
  {
    mrr: number;
    orderQuota: number;
    seatLimit: number;
    warehouseLimit: number;
    modules: TenantModuleKey[];
    audience: string;
    sla: string;
  }
> = {
  Starter: {
    mrr: 1200,
    orderQuota: 10000,
    seatLimit: 25,
    warehouseLimit: 2,
    modules: ['OMS', 'IMS', 'WMS', 'TMS', 'PROCUREMENT'],
    audience: 'For emerging D2C & regional distributors',
    sla: '99.5% uptime SLA',
  },
  Growth: {
    mrr: 4900,
    orderQuota: 100000,
    seatLimit: 75,
    warehouseLimit: 10,
    modules: ['OMS', 'IMS', 'WMS', 'TMS', 'PROCUREMENT', 'PIM', 'RETURNS', 'ANALYTICS'],
    audience: 'For multi-warehouse omnichannel brands',
    sla: '99.9% uptime SLA',
  },
  Enterprise: {
    mrr: 14500,
    orderQuota: 500000,
    seatLimit: 250,
    warehouseLimit: 100,
    modules: TENANT_MODULE_CATALOG.map((m) => m.code),
    audience: 'For global 3PLs & enterprise supply chains',
    sla: '99.98% uptime SLA + Dedicated Support',
  },
};

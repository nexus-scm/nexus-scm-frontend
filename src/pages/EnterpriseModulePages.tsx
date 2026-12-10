import React, { useCallback, useEffect, useState } from 'react';
import {
  auditApi,
  billingApi,
  customerApi,
  integrationApi,
  logisticsApi,
  procurementApi,
  productApi,
  returnsApi,
  supplierApi,
  tenantApi,
  workflowApi,
} from '../api/services';
import { extractApiError } from '../api/client';
import { EmptyState, ErrorBanner, LoadingState, StatusBadge } from '../components/ui/Components';

interface Column<T> {
  header: string;
  render: (row: T) => React.ReactNode;
}

function ResourceListPage<T extends { id: string }>({
  title,
  subtitle,
  fetcher,
  columns,
  emptyTitle,
  emptySubtitle,
}: {
  title: string;
  subtitle: string;
  fetcher: () => Promise<T[]>;
  columns: Column<T>[];
  emptyTitle: string;
  emptySubtitle: string;
}) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRows(await fetcher());
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [fetcher]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">{title}</h1>
        <p className="text-sm text-slate-400 mt-1">{subtitle}</p>
      </div>
      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
      {loading ? (
        <LoadingState />
      ) : rows.length === 0 ? (
        <EmptyState title={emptyTitle} subtitle={emptySubtitle} />
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-950/60 text-xs uppercase text-slate-400">
              <tr>
                {columns.map((c) => (
                  <th key={c.header} className="px-5 py-3">{c.header}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-800/30">
                  {columns.map((c) => (
                    <td key={c.header} className="px-5 py-3">{c.render(r)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export const LogisticsPage: React.FC = () => (
  <ResourceListPage
    title="Logistics & Transportation (TMS)"
    subtitle="AWB tracking, carrier manifests, NDR exceptions, and reverse pickups"
    fetcher={async () => (await logisticsApi.listShipments()).content}
    emptyTitle="No active shipments"
    emptySubtitle="Create a shipment from an allocated order to track carrier dispatch."
    columns={[
      { header: 'AWB #', render: (s) => <span className="font-mono text-xs text-indigo-300">{s.awbNumber}</span> },
      { header: 'Manifest', render: (s) => s.manifestNumber || '—' },
      { header: 'Type', render: (s) => (s.reversePickup ? 'Reverse Pickup' : 'Forward') },
      { header: 'Status', render: (s) => <StatusBadge value={s.status} /> },
      { header: 'NDR Reason', render: (s) => s.ndrReason || '—' },
    ]}
  />
);

export const ProcurementPage: React.FC = () => (
  <ResourceListPage
    title="Procurement & Purchase Orders"
    subtitle="Supplier purchase orders, goods receipt, and three-way invoice matching"
    fetcher={async () => (await procurementApi.list()).content}
    emptyTitle="No purchase orders"
    emptySubtitle="Create a purchase order to replenish warehouse stock."
    columns={[
      { header: 'PO #', render: (p) => <span className="font-mono text-xs text-indigo-300">{p.poNumber}</span> },
      { header: 'Supplier', render: (p) => p.supplierName },
      { header: 'Total', render: (p) => `$${Number(p.totalAmount).toFixed(2)}` },
      { header: 'Status', render: (p) => <StatusBadge value={p.status} /> },
    ]}
  />
);

export const SuppliersPage: React.FC = () => (
  <ResourceListPage
    title="Supplier Management"
    subtitle="Vendor profiles, lead times, on-time delivery, and quality scorecards"
    fetcher={async () => (await supplierApi.list()).content}
    emptyTitle="No suppliers registered"
    emptySubtitle="Add suppliers to track lead times and procurement orders."
    columns={[
      { header: 'Code', render: (s) => <span className="font-mono text-xs text-indigo-300">{s.code}</span> },
      { header: 'Name', render: (s) => s.name },
      { header: 'Lead Time', render: (s) => `${s.leadTimeDays} days` },
      { header: 'On-Time %', render: (s) => `${s.onTimeRate}%` },
      { header: 'Status', render: (s) => <StatusBadge value={s.status} /> },
    ]}
  />
);

export const ProductsPage: React.FC = () => (
  <ResourceListPage
    title="Product Information Management (PIM)"
    subtitle="Master SKU catalog, pricing, UOM, and omnichannel syndication"
    fetcher={async () => (await productApi.list()).content}
    emptyTitle="No products in catalog"
    emptySubtitle="Add SKUs to the catalog to syndicate across channels."
    columns={[
      { header: 'SKU', render: (p) => <span className="font-mono text-xs text-indigo-300">{p.sku}</span> },
      { header: 'Name', render: (p) => p.name },
      { header: 'Category', render: (p) => p.category || '—' },
      { header: 'Unit Price', render: (p) => `$${Number(p.unitPrice).toFixed(2)}` },
      { header: 'Channels', render: (p) => p.channels },
      { header: 'Status', render: (p) => <StatusBadge value={p.status} /> },
    ]}
  />
);

export const CustomersPage: React.FC = () => (
  <ResourceListPage
    title="Customer Management (CRM)"
    subtitle="B2B & B2C accounts, tiers, credit limits, and hierarchies"
    fetcher={async () => (await customerApi.list()).content}
    emptyTitle="No customers found"
    emptySubtitle="Register B2B or B2C customer accounts."
    columns={[
      { header: 'Code', render: (c) => <span className="font-mono text-xs text-indigo-300">{c.code}</span> },
      { header: 'Name', render: (c) => c.name },
      { header: 'Type', render: (c) => c.customerType },
      { header: 'Tier', render: (c) => c.tier },
      { header: 'Credit Limit', render: (c) => `$${Number(c.creditLimit).toLocaleString()}` },
    ]}
  />
);

export const ReturnsPage: React.FC = () => (
  <ResourceListPage
    title="Returns Management (RMA)"
    subtitle="Return authorizations, QC inspection, refunds, and restocking"
    fetcher={async () => (await returnsApi.list()).content}
    emptyTitle="No return requests"
    emptySubtitle="RMA requests appear here for QC inspection and restocking."
    columns={[
      { header: 'RMA #', render: (r) => <span className="font-mono text-xs text-indigo-300">{r.rmaNumber}</span> },
      { header: 'SKU', render: (r) => r.sku },
      { header: 'Qty', render: (r) => r.quantity },
      { header: 'Refund', render: (r) => `$${Number(r.refundAmount).toFixed(2)}` },
      { header: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    ]}
  />
);

export const BillingPage: React.FC = () => (
  <ResourceListPage
    title="Billing & Reconciliation"
    subtitle="Marketplace settlements, COD reconciliation, and 3PL billing"
    fetcher={async () => (await billingApi.list()).content}
    emptyTitle="No settlements recorded"
    emptySubtitle="Settlement batches for marketplaces and 3PLs appear here."
    columns={[
      { header: 'Reference', render: (b) => <span className="font-mono text-xs text-indigo-300">{b.settlementRef}</span> },
      { header: 'Type', render: (b) => b.settlementType },
      { header: 'Partner', render: (b) => b.partnerName },
      { header: 'Net Amount', render: (b) => `$${Number(b.netAmount).toFixed(2)}` },
      { header: 'Status', render: (b) => <StatusBadge value={b.status} /> },
    ]}
  />
);

export const WorkflowsPage: React.FC = () => (
  <ResourceListPage
    title="Workflow Automation Engine"
    subtitle="Configurable business rules, approval stages, and execution history"
    fetcher={() => workflowApi.list()}
    emptyTitle="No workflow rules"
    emptySubtitle="Define event-driven automation rules for orders and approvals."
    columns={[
      { header: 'Rule Name', render: (w) => w.name },
      { header: 'Trigger', render: (w) => <span className="font-mono text-xs text-indigo-300">{w.triggerEvent}</span> },
      { header: 'Action', render: (w) => w.actionType },
      { header: 'Executions', render: (w) => w.executionCount },
    ]}
  />
);

export const IntegrationsPage: React.FC = () => (
  <ResourceListPage
    title="Integration Hub"
    subtitle="External APIs, webhook subscriptions, and retry management"
    fetcher={() => integrationApi.listWebhooks()}
    emptyTitle="No webhooks configured"
    emptySubtitle="Register webhook endpoints for real-time supply chain events."
    columns={[
      { header: 'Name', render: (w) => w.name },
      { header: 'Event', render: (w) => <span className="font-mono text-xs text-indigo-300">{w.eventType}</span> },
      { header: 'Target URL', render: (w) => <span className="text-xs text-slate-400">{w.targetUrl}</span> },
      { header: 'Status', render: (w) => <StatusBadge value={w.status} /> },
    ]}
  />
);

export const AuditPage: React.FC = () => (
  <ResourceListPage
    title="Security & Business Audit Trail"
    subtitle="Immutable tenant-scoped audit log of authentication, RBAC, and business actions"
    fetcher={async () => (await auditApi.list()).content}
    emptyTitle="No audit events"
    emptySubtitle="Security and business actions are recorded here automatically."
    columns={[
      { header: 'Timestamp', render: (a) => <span className="text-xs text-slate-400">{new Date(a.createdAt).toLocaleString()}</span> },
      { header: 'Category', render: (a) => <StatusBadge value={a.category} /> },
      { header: 'Action', render: (a) => <span className="font-mono text-xs text-indigo-300">{a.action}</span> },
      { header: 'Actor', render: (a) => a.actorUsername },
      { header: 'Details', render: (a) => <span className="text-xs text-slate-300">{a.details || '—'}</span> },
    ]}
  />
);

export const SettingsPage: React.FC = () => (
  <ResourceListPage
    title="Tenant Users & Access Control"
    subtitle="Manage tenant team members, RBAC roles, and permissions"
    fetcher={async () => (await tenantApi.listUsers()).content}
    emptyTitle="No users found"
    emptySubtitle="Invite team members and assign supply chain roles."
    columns={[
      { header: 'Name', render: (u) => u.fullName },
      { header: 'Email', render: (u) => u.email },
      { header: 'Roles', render: (u) => u.roles.join(', ') },
      { header: 'Status', render: (u) => <StatusBadge value={u.status} /> },
    ]}
  />
);

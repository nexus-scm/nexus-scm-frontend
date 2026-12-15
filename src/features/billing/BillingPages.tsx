import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, FileText } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import type { SettlementRecord, ThreePlClientBill } from '../../types/domain';
import { useApp } from '../../app/AppContext';
import { downloadCsv } from '../../services/csvExport';

export const BillingReconciliationPage: React.FC = () => {
  const { settlements, reconcileSettlement, disputeSettlement, notify } = useApp();
  const [disputeTarget, setDisputeTarget] = useState<SettlementRecord | null>(null);
  const [disputeNote, setDisputeNote] = useState('');

  const metrics = useMemo(() => {
    const reconciledTotal = settlements
      .filter((s) => s.status === 'RECONCILED')
      .reduce((acc, s) => acc + s.netPayout, 0);
    const openVariance = settlements.reduce((acc, s) => acc + s.variance, 0);
    const disputedCount = settlements.filter((s) => s.status === 'DISPUTED').length;
    return { reconciledTotal, openVariance, disputedCount };
  }, [settlements]);

  const columns: ColumnDef<SettlementRecord>[] = [
    { key: 'ref', header: 'Settlement Ref', render: (r) => <span className="font-mono text-xs font-medium text-brand-primary dark:text-dark-primary">{r.ref}</span> },
    {
      key: 'channel',
      header: 'Partner / Channel',
      render: (r) => (
        <div>
          <div className="font-medium">{r.channel}</div>
          {r.disputeNote && <div className="text-[11px] text-[#B91C1C] dark:text-rose-400">{r.disputeNote}</div>}
        </div>
      ),
    },
    { key: 'period', header: 'Period', render: (r) => r.period },
    { key: 'gross', header: 'Gross', align: 'right', render: (r) => <span className="tabular-nums">${r.grossAmount.toLocaleString()}</span> },
    { key: 'fees', header: 'Fees', align: 'right', render: (r) => <span className="tabular-nums">${r.fees.toLocaleString()}</span> },
    { key: 'net', header: 'Net Payout', align: 'right', render: (r) => <span className="tabular-nums font-semibold">${r.netPayout.toLocaleString()}</span> },
    {
      key: 'var',
      header: 'Variance',
      align: 'right',
      render: (r) => (
        <span className={`tabular-nums font-medium ${r.variance > 0 ? 'text-[#B91C1C] dark:text-rose-400' : 'text-light-on-surface-variant'}`}>
          ${r.variance.toLocaleString()}
        </span>
      ),
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      align: 'right',
      render: (r) =>
        r.status !== 'RECONCILED' ? (
          <div className="flex items-center justify-end gap-1.5">
            {r.status !== 'DISPUTED' && (
              <button
                type="button"
                onClick={() => {
                  setDisputeTarget(r);
                  setDisputeNote('');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-error/40 text-error text-xs font-medium whitespace-nowrap"
              >
                <AlertTriangle className="w-3 h-3" /> Dispute
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                const ok = await reconcileSettlement(r.id);
                if (ok) {
                  notify('Settlement Reconciled', `${r.ref} variance cleared and posted to ERP ledger.`, 'success');
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-brand-primary text-white text-xs font-medium whitespace-nowrap"
            >
              <CheckCircle2 className="w-3 h-3" /> Reconcile
            </button>
          </div>
        ) : (
          <span className="text-xs text-light-on-surface-variant">Posted</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Marketplace Reconciliation & Settlements"
        subtitle="Automated payout matching across Amazon, Shopify, Flipkart, and COD carrier remittances"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Billing & Reconciliation' }]}
        actions={
          <Link to="/billing/3pl" className="px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap">
            3PL Multi-Client Billing
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title="Reconciled Payouts (MTD)" value={`$${metrics.reconciledTotal.toLocaleString()}`} delta="+9.2%" trend="up" />
        <KpiCard title="Open Variances" value={`$${metrics.openVariance.toLocaleString()}`} subtitle={`${metrics.disputedCount} disputed batches`} />
        <KpiCard title="Auto-Match Rate" value={metrics.disputedCount === 0 ? '100.0%' : '99.4%'} subtitle="Order-to-payout ledger match" />
      </div>

      <DataTable
        data={settlements}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search settlement ref or channel..."
        searchFilter={(r, q) => r.ref.toLowerCase().includes(q) || r.channel.toLowerCase().includes(q)}
        onExportCsv={(rows) => {
          downloadCsv('nexus-settlements.csv', rows as unknown as Record<string, unknown>[]);
          notify('Settlements Exported', `Exported ${rows.length} settlement batches.`, 'success');
        }}
      />

      <Modal
        open={Boolean(disputeTarget)}
        title={disputeTarget ? `Raise Settlement Dispute — ${disputeTarget.ref}` : ''}
        onClose={() => setDisputeTarget(null)}
      >
        {disputeTarget && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await disputeSettlement(disputeTarget.id, disputeNote.trim());
              if (ok) {
                setDisputeTarget(null);
                notify('Settlement Disputed', `Raised formal dispute on ${disputeTarget.ref}.`, 'warning');
              }
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-medium mb-1">Dispute Reason / Fee Variance Notes</label>
              <textarea
                required
                rows={3}
                value={disputeNote}
                onChange={(e) => setDisputeNote(e.target.value)}
                placeholder="e.g. Overcharged FBA dimensional weight fee on batch..."
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDisputeTarget(null)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-md bg-error text-white text-xs font-medium">Submit Dispute</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export const ThreePlBillingPage: React.FC = () => {
  const { threePlBills, advanceThreePlBill, notify } = useApp();

  const totalBillable = useMemo(() => threePlBills.reduce((s, c) => s + c.total, 0), [threePlBills]);

  const columns: ColumnDef<ThreePlClientBill>[] = [
    {
      key: 'client',
      header: '3PL Client & Node',
      render: (r) => (
        <div>
          <div className="font-medium">{r.client}</div>
          <div className="text-[11px] text-light-on-surface-variant">
            {r.warehouse}{r.invoiceNo ? ` · ${r.invoiceNo}` : ''}
          </div>
        </div>
      ),
    },
    { key: 'pallets', header: 'Pallet Days', align: 'right', render: (r) => <span className="tabular-nums">{r.pallets}</span> },
    { key: 'orders', header: 'Orders Picked', align: 'right', render: (r) => <span className="tabular-nums">{r.ordersPicked.toLocaleString()}</span> },
    { key: 'storage', header: 'Storage Fee', align: 'right', render: (r) => <span className="tabular-nums">${r.storageFee.toLocaleString()}</span> },
    { key: 'pp', header: 'Pick/Pack + VAS', align: 'right', render: (r) => <span className="tabular-nums">${(r.pickPackFee + r.vasFee).toLocaleString()}</span> },
    { key: 'total', header: 'Total Invoice', align: 'right', render: (r) => <span className="tabular-nums font-semibold">${r.total.toLocaleString()}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Billing Action',
      align: 'right',
      render: (r) =>
        r.status === 'PENDING' ? (
          <button
            type="button"
            onClick={async () => {
              const ok = await advanceThreePlBill(r.id);
              if (ok) {
                notify('3PL Invoice Issued', `Generated activity invoice for ${r.client} ($${r.total.toLocaleString()}).`, 'success');
              }
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-brand-primary text-white text-xs font-medium whitespace-nowrap"
          >
            <FileText className="w-3 h-3" /> Generate Invoice
          </button>
        ) : r.status === 'INVOICED' ? (
          <button
            type="button"
            onClick={async () => {
              const ok = await advanceThreePlBill(r.id);
              if (ok) {
                notify('Payment Recorded', `${r.invoiceNo || r.client} marked Paid.`, 'success');
              }
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap"
          >
            <CheckCircle2 className="w-3 h-3" /> Mark Paid
          </button>
        ) : (
          <span className="text-xs text-light-on-surface-variant">Paid</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="3PL Multi-Client Operations & Billing"
        subtitle="Automated pallet-day storage metering, pick/pack & VAS activity billing, and client invoicing"
        breadcrumbs={[{ label: 'Billing & Recon', to: '/billing' }, { label: '3PL Multi-Client Billing' }]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title="Billable 3PL Revenue (MTD)" value={`$${totalBillable.toLocaleString()}`} subtitle={`${threePlBills.length} active 3PL accounts`} />
        <KpiCard title="Total Pallet Days Metered" value={String(threePlBills.reduce((s, c) => s + c.pallets, 0))} subtitle="Storage + Cold-Chain zones" />
        <KpiCard title="Orders Picked & Packed" value={threePlBills.reduce((s, c) => s + c.ordersPicked, 0).toLocaleString()} subtitle="Activity rate-card metered" />
      </div>

      <DataTable
        data={threePlBills}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search 3PL client, warehouse, or invoice #..."
        searchFilter={(r, q) =>
          r.client.toLowerCase().includes(q) ||
          r.warehouse.toLowerCase().includes(q) ||
          (r.invoiceNo?.toLowerCase().includes(q) ?? false)
        }
        onExportCsv={(rows) => {
          downloadCsv('nexus-3pl-billing.csv', rows as unknown as Record<string, unknown>[]);
          notify('3PL Billing Exported', `Downloaded ${rows.length} 3PL client statements.`, 'success');
        }}
      />
    </div>
  );
};

import React, { useState } from 'react';
import { CheckCircle2, Plus, XCircle } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import type { ReturnRecord } from '../../types/domain';
import { useApp } from '../../app/AppContext';

export const ReturnsPage: React.FC = () => {
  const { returns, orders, products, warehouses, createRma, processRmaQc, notify } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [orderNumber, setOrderNumber] = useState(orders[0]?.orderNumber ?? 'ORD-2026-88416');
  const [sku, setSku] = useState(products[0]?.sku ?? 'NX-PRO-400');
  const [warehouse, setWarehouse] = useState(warehouses[0]?.name ?? 'Newark FC-02');
  const [qty, setQty] = useState(1);
  const [reason, setReason] = useState('Customer exchange — wrong variant');
  const [refundAmount, setRefundAmount] = useState(144.5);

  const columns: ColumnDef<ReturnRecord>[] = [
    { key: 'rma', header: 'RMA #', render: (r) => <span className="font-mono text-xs font-medium text-brand-primary dark:text-dark-primary">{r.rmaNumber}</span> },
    { key: 'ord', header: 'Order #', render: (r) => <span className="font-mono text-xs">{r.orderNumber}</span> },
    { key: 'sku', header: 'SKU & Qty', render: (r) => <span className="font-mono text-xs">{r.sku} × {r.qty}</span> },
    { key: 'wh', header: 'Return DC', render: (r) => r.warehouse },
    { key: 'reason', header: 'Return Reason', render: (r) => r.reason },
    { key: 'refund', header: 'Refund', align: 'right', render: (r) => <span className="tabular-nums font-medium">${r.refundAmount.toFixed(2)}</span> },
    { key: 'qc', header: 'QC Inspection', render: (r) => <StatusBadge status={r.qcStatus} /> },
    { key: 'status', header: 'Disposition', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'QC Action',
      align: 'right',
      render: (r) =>
        r.qcStatus === 'PENDING' ? (
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={async () => {
                const ok = await processRmaQc(r.id, 'PASSED');
                if (ok) {
                  notify('QC Passed & Restocked', `${r.rmaNumber} passed QC. +${r.qty}× ${r.sku} restocked into ${r.warehouse}.`, 'success');
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-brand-primary text-white text-xs font-medium whitespace-nowrap"
            >
              <CheckCircle2 className="w-3 h-3" /> Restock
            </button>
            <button
              type="button"
              onClick={async () => {
                const ok = await processRmaQc(r.id, 'FAILED');
                if (ok) {
                  notify('QC Failed — Quarantined', `${r.rmaNumber} moved to damaged quarantine bin.`, 'warning');
                }
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-error/40 text-error text-xs font-medium whitespace-nowrap"
            >
              <XCircle className="w-3 h-3" /> Quarantine
            </button>
          </div>
        ) : (
          <span className="text-xs text-light-on-surface-variant">Closed</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Returns & Reverse Logistics (RMA)"
        subtitle="Return authorizations, inbound QC disposition, automated IMS restocking, and refund tracking"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Returns (RMA)' }]}
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Create RMA
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title="Pending QC Inspections" value={String(returns.filter((r) => r.qcStatus === 'PENDING').length)} subtitle="Awaiting dock grading" />
        <KpiCard title="Restocked to Sellable IMS" value={String(returns.filter((r) => r.status === 'RESTOCKED').length)} subtitle="Auto-synced to channels" />
        <KpiCard title="Total Refund Value" value={`$${returns.reduce((s, r) => s + r.refundAmount, 0).toLocaleString()}`} subtitle={`${returns.length} total RMAs`} />
      </div>

      <DataTable
        data={returns}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search RMA, order #, SKU, or reason..."
        searchFilter={(r, q) =>
          r.rmaNumber.toLowerCase().includes(q) ||
          r.orderNumber.toLowerCase().includes(q) ||
          r.sku.toLowerCase().includes(q) ||
          r.reason.toLowerCase().includes(q)
        }
      />

      <Modal open={modalOpen} title="Create Return Authorization (RMA)" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await createRma({ orderNumber, sku, warehouse, reason, qty, refundAmount });
            if (ok) {
              setModalOpen(false);
              notify('RMA Created', `Return authorization queued for QC at ${warehouse}.`, 'success');
            }
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Order Number</label>
              <select value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono">
                {orders.map((o) => (
                  <option key={o.id} value={o.orderNumber}>{o.orderNumber}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Return Warehouse</label>
              <select value={warehouse} onChange={(e) => setWarehouse(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
                {warehouses.map((w) => (
                  <option key={w.id} value={w.name}>{w.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">SKU</label>
              <select value={sku} onChange={(e) => setSku(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono">
                {products.map((p) => (
                  <option key={p.id} value={p.sku}>{p.sku}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Qty</label>
              <input type="number" min={1} required value={qty} onChange={(e) => setQty(Number(e.target.value))} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Refund ($)</label>
              <input type="number" step="0.01" min={0} required value={refundAmount} onChange={(e) => setRefundAmount(Number(e.target.value))} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Return Reason</label>
            <input required value={reason} onChange={(e) => setReason(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">Create RMA</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

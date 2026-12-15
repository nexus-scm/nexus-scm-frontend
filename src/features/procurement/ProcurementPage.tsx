import React, { useState } from 'react';
import { Check, FileCheck2, Plus, Truck } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import type { PurchaseOrderRecord } from '../../types/domain';
import { useApp } from '../../app/AppContext';
import { procurementApi } from '../../api/services';

export const ProcurementPage: React.FC = () => {
  const {
    purchaseOrders,
    suppliers,
    warehouses,
    products,
    createPurchaseOrder,
    approvePurchaseOrder,
    sendPoAsn,
    threeWayMatchPo,
    notify,
    notifyApiError,
  } = useApp();

  const [modalOpen, setModalOpen] = useState(false);
  const [supplier, setSupplier] = useState(suppliers[0]?.name ?? 'Shenzhen MicroTech');
  const [warehouse, setWarehouse] = useState(warehouses[0]?.name ?? 'Newark FC-02');
  const [sku, setSku] = useState(products[0]?.sku ?? 'NX-PRO-400');
  const [qty, setQty] = useState(150);
  const [amount, setAmount] = useState(24500);

  // 3-Way Match Modal
  const [matchPo, setMatchPo] = useState<PurchaseOrderRecord | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceAmount, setInvoiceAmount] = useState(0);
  const [invoiceQty, setInvoiceQty] = useState(0);

  const columns: ColumnDef<PurchaseOrderRecord>[] = [
    { key: 'po', header: 'PO #', sortable: true, sortValue: (r) => r.poNumber, render: (r) => <span className="font-mono text-xs font-medium text-brand-primary dark:text-dark-primary">{r.poNumber}</span> },
    { key: 'sup', header: 'Supplier', sortable: true, sortValue: (r) => r.supplier, render: (r) => <span className="font-medium">{r.supplier}</span> },
    { key: 'sku', header: 'SKU & Qty', render: (r) => <span className="font-mono text-xs">{r.sku} · {r.qty} u</span> },
    { key: 'wh', header: 'Destination DC', render: (r) => r.warehouse },
    { key: 'amt', header: 'Total Value', align: 'right', sortable: true, sortValue: (r) => r.totalAmount, render: (r) => <span className="tabular-nums font-medium">${r.totalAmount.toLocaleString()}</span> },
    { key: 'match', header: '3-Way Match', render: (r) => <StatusBadge status={r.matchStatus} /> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1.5">
          {r.status === 'DRAFT' && (
            <button
              type="button"
              onClick={async () => {
                const ok = await approvePurchaseOrder(r.id);
                if (ok) {
                  notify('PO Approved', `${r.poNumber} approved for vendor dispatch.`, 'success');
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-brand-primary text-white text-xs font-medium whitespace-nowrap"
            >
              <Check className="w-3 h-3" /> Approve
            </button>
          )}
          {r.status === 'APPROVED' && (
            <button
              type="button"
              onClick={async () => {
                const ok = await sendPoAsn(r.id, 'Dock B-03');
                if (ok) {
                  notify('ASN Scheduled in WMS', `Created Inbound GRN for ${r.poNumber} at ${r.warehouse}.`, 'success');
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap"
            >
              <Truck className="w-3 h-3" /> Send ASN to WMS
            </button>
          )}
          {r.matchStatus !== 'MATCHED' && r.status !== 'DRAFT' && (
            <button
              type="button"
              onClick={() => {
                setMatchPo(r);
                setInvoiceNumber(`INV-${r.poNumber.replace(/[^0-9]/g, '') || '9001'}`);
                setInvoiceAmount(r.totalAmount);
                setInvoiceQty(r.qty);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap"
            >
              <FileCheck2 className="w-3 h-3" /> 3-Way Match
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Procurement & Purchase Orders"
        subtitle="Supplier purchase orders, automated replenishment drafts, 3-way match, and WMS ASN handoff"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Procurement' }]}
        actions={
          <button
            type="button"
            onClick={() => {
              if (suppliers[0]) setSupplier(suppliers[0].name);
              if (warehouses[0]) setWarehouse(warehouses[0].name);
              if (products[0]) setSku(products[0].sku);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> New Purchase Order
          </button>
        }
      />

      <DataTable
        data={purchaseOrders}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search PO #, SKU, supplier, or destination..."
        searchFilter={(r, q) =>
          r.poNumber.toLowerCase().includes(q) ||
          r.supplier.toLowerCase().includes(q) ||
          r.sku.toLowerCase().includes(q) ||
          r.warehouse.toLowerCase().includes(q)
        }
        onExportCsv={async () => {
          try {
            await procurementApi.exportPosCsv();
            notify('POs Exported', 'Downloaded purchase orders CSV from server.', 'success');
          } catch (err) {
            notifyApiError(err, 'Export Failed');
          }
        }}
      />

      <Modal open={modalOpen} title="Create Purchase Order" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const po = await createPurchaseOrder({ supplier, warehouse, sku, qty, totalAmount: amount });
            if (po) {
              setModalOpen(false);
              notify('PO Drafted', `${po.poNumber} created and queued in Approval Center.`, 'success');
            }
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Supplier</label>
              <select value={supplier} onChange={(e) => setSupplier(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
                {suppliers.map((s) => (
                  <option key={s.id} value={s.name}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Destination DC</label>
              <select value={warehouse} onChange={(e) => setWarehouse(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
                {warehouses.map((w) => (
                  <option key={w.id} value={w.name}>{w.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">SKU</label>
              <select value={sku} onChange={(e) => setSku(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono">
                {products.map((p) => (
                  <option key={p.id} value={p.sku}>{p.sku}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Quantity</label>
              <input type="number" min={1} required value={qty} onChange={(e) => setQty(Number(e.target.value))} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Total Value ($)</label>
              <input type="number" min={1} required value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">Create PO</button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(matchPo)}
        title={matchPo ? `3-Way Invoice Match — ${matchPo.poNumber}` : ''}
        subtitle="Verify vendor invoice amount and received quantity against PO & GRN"
        onClose={() => setMatchPo(null)}
      >
        {matchPo && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await threeWayMatchPo(matchPo.id, invoiceNumber.trim(), invoiceAmount, invoiceQty);
              if (ok) {
                setMatchPo(null);
                notify('3-Way Match Processed', `Evaluated invoice ${invoiceNumber} for ${matchPo.poNumber}.`, 'success');
              }
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-medium mb-1">Supplier Invoice #</label>
              <input required value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Invoice Qty (PO: {matchPo.qty})</label>
                <input type="number" min={0} required value={invoiceQty} onChange={(e) => setInvoiceQty(Number(e.target.value))} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Invoice Amount (PO: ${matchPo.totalAmount})</label>
                <input type="number" step="0.01" min={0} required value={invoiceAmount} onChange={(e) => setInvoiceAmount(Number(e.target.value))} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setMatchPo(null)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">Run 3-Way Match</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

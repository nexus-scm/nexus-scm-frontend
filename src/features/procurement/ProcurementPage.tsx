import React, { useEffect, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { MOCK_POS } from '../../mocks/scmData';
import type { PurchaseOrderRecord } from '../../types/domain';
import { useApp } from '../../app/AppContext';
import { procurementApi } from '../../api/services';

export const ProcurementPage: React.FC = () => {
  const { notify } = useApp();
  const [pos, setPos] = useState<PurchaseOrderRecord[]>(MOCK_POS);
  const [modalOpen, setModalOpen] = useState(false);
  const [supplier, setSupplier] = useState('Shenzhen MicroTech');
  const [amount, setAmount] = useState(24500);

  useEffect(() => {
    procurementApi.list(0, 50)
      .then((res) => {
        if (res.content?.length) {
          setPos(res.content.map((p) => ({
            id: p.id,
            poNumber: p.poNumber,
            supplier: p.supplierName,
            warehouse: p.warehouseId,
            itemsCount: 1,
            totalAmount: p.totalAmount,
            expectedDate: 'Scheduled',
            matchStatus: 'PENDING',
            status: (p.status as PurchaseOrderRecord['status']) || 'DRAFT',
          })));
        }
      })
      .catch(() => {});
  }, []);

  const columns: ColumnDef<PurchaseOrderRecord>[] = [
    { key: 'po', header: 'PO #', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.poNumber}</span> },
    { key: 'sup', header: 'Supplier', render: (r) => <span className="font-medium">{r.supplier}</span> },
    { key: 'wh', header: 'Destination DC', render: (r) => r.warehouse },
    { key: 'amt', header: 'Total Amount', align: 'right', render: (r) => <span className="tabular-nums font-medium">${r.totalAmount.toLocaleString()}</span> },
    { key: 'match', header: '3-Way Match', render: (r) => <StatusBadge status={r.matchStatus} /> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      align: 'right',
      render: (r) =>
        r.status === 'DRAFT' ? (
          <button
            type="button"
            onClick={async () => {
              setPos((p) => p.map((x) => (x.id === r.id ? { ...x, status: 'APPROVED' } : x)));
              try {
                await procurementApi.approve(r.id);
                notify('PO Approved', `${r.poNumber} approved for supplier dispatch.`, 'success', false);
              } catch {
                notify('PO Approved (UI Demo)', `${r.poNumber} approved for supplier dispatch.`, 'success', true);
              }
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-brand-primary text-white text-xs"
          >
            <Check className="w-3 h-3" /> Approve
          </button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Procurement & Purchase Orders"
        subtitle="Supplier purchase orders, automated replenishment drafts, and 3-way invoice matching"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Procurement' }]}
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">
            <Plus className="w-4 h-4" /> New Purchase Order
          </button>
        }
      />
      <DataTable data={pos} columns={columns} keyExtractor={(r) => r.id} searchPlaceholder="Search PO # or supplier..." searchFilter={(r, q) => r.poNumber.toLowerCase().includes(q) || r.supplier.toLowerCase().includes(q)} />

      <Modal open={modalOpen} title="Create Purchase Order" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const poNumber = `PO-${Math.floor(90420 + Math.random() * 500)}`;
            setPos((p) => [{ id: `po-${Date.now()}`, poNumber, supplier, warehouse: 'Newark FC-02', itemsCount: 2, totalAmount: amount, expectedDate: 'Dec 22, 2026', matchStatus: 'PENDING', status: 'DRAFT' }, ...p]);
            setModalOpen(false);
            notify('PO Drafted (UI Demo)', `${poNumber} created in DRAFT state.`, 'success', true);
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Supplier</label>
            <input required value={supplier} onChange={(e) => setSupplier(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Total Value ($)</label>
            <input type="number" required value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded border border-light-outline-variant text-xs">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium">Create PO</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

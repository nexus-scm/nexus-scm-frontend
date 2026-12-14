import React, { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Tabs } from '../../components/common/Tabs';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { MOCK_INVENTORY } from '../../mocks/scmData';
import type { InventoryRecord } from '../../types/domain';
import { useApp } from '../../app/AppContext';
import { inventoryApi } from '../../api/services';

export const InventoryPage: React.FC = () => {
  const { notify } = useApp();
  const [items, setItems] = useState<InventoryRecord[]>(MOCK_INVENTORY);
  const [abcTab, setAbcTab] = useState('ALL');
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [skuInput, setSkuInput] = useState('NX-MED-900');
  const [delta, setDelta] = useState(25);

  useEffect(() => {
    inventoryApi.list(undefined, 0, 50)
      .then((res) => {
        if (res.content?.length) {
          setItems(res.content.map((i) => ({
            id: i.id,
            sku: i.sku,
            name: i.sku,
            warehouse: i.warehouseId,
            batch: i.batchNumber || '—',
            expiry: i.expiryDate || '—',
            onHand: i.onHandQty,
            reserved: i.reservedQty,
            available: i.availableQty,
            reorderPoint: i.reorderPoint,
            abcClass: 'A',
            status: i.availableQty <= 0 ? 'OUT_OF_STOCK' : i.availableQty <= i.reorderPoint ? 'LOW_STOCK' : 'IN_STOCK',
          })));
        }
      })
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    if (abcTab === 'ALL') return items;
    if (abcTab === 'LOW') return items.filter((i) => i.status !== 'IN_STOCK');
    return items.filter((i) => i.abcClass === abcTab);
  }, [items, abcTab]);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = items.find((i) => i.sku === skuInput);
    setItems((prev) =>
      prev.map((item) => {
        if (item.sku !== skuInput) return item;
        const onHand = Math.max(item.reserved, item.onHand + delta);
        const available = onHand - item.reserved;
        const status = available === 0 ? 'OUT_OF_STOCK' : available <= item.reorderPoint ? 'LOW_STOCK' : 'IN_STOCK';
        return { ...item, onHand, available, status };
      })
    );
    setAdjustOpen(false);
    try {
      await inventoryApi.adjust({ warehouseId: target?.warehouse || 'WH-NJ-01', sku: skuInput, quantityDelta: delta, reason: 'Manual UI adjustment' });
      notify('Stock Adjusted', `Updated ${skuInput} by ${delta > 0 ? `+${delta}` : delta} units.`, 'success', false);
    } catch {
      notify('Stock Adjusted (UI Demo)', `Updated ${skuInput} by ${delta > 0 ? `+${delta}` : delta} units.`, 'success', true);
    }
  };

  const columns: ColumnDef<InventoryRecord>[] = [
    { key: 'sku', header: 'SKU', sortable: true, sortValue: (r) => r.sku, render: (r) => <span className="font-mono text-xs font-medium text-brand-primary dark:text-dark-primary">{r.sku}</span> },
    { key: 'name', header: 'Product Name', sortable: true, sortValue: (r) => r.name, render: (r) => r.name },
    { key: 'warehouse', header: 'Warehouse', render: (r) => r.warehouse },
    { key: 'batch', header: 'Batch / Lot', render: (r) => <span className="font-mono text-xs">{r.batch}</span> },
    { key: 'abc', header: 'ABC', render: (r) => <span className="font-mono text-xs font-semibold">{r.abcClass}</span> },
    { key: 'onHand', header: 'On Hand', align: 'right', sortable: true, sortValue: (r) => r.onHand, render: (r) => <span className="tabular-nums">{r.onHand}</span> },
    { key: 'reserved', header: 'Reserved', align: 'right', render: (r) => <span className="tabular-nums text-amber-600 dark:text-amber-400">{r.reserved}</span> },
    { key: 'available', header: 'Available', align: 'right', sortable: true, sortValue: (r) => r.available, render: (r) => <span className="tabular-nums font-semibold">{r.available}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Unified Inventory Ledger (IMS)"
        subtitle="Multi-node stock availability, batch/expiry tracking, ABC classification, and replenishment"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Inventory (IMS)' }]}
        actions={
          <button
            type="button"
            onClick={() => setAdjustOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary"
          >
            <Plus className="w-4 h-4" />
            Adjust Stock
          </button>
        }
      />

      <Tabs
        activeTab={abcTab}
        onChange={setAbcTab}
        tabs={[
          { id: 'ALL', label: 'All SKUs', count: items.length },
          { id: 'A', label: 'Class A (High Velocity)', count: items.filter((i) => i.abcClass === 'A').length },
          { id: 'B', label: 'Class B', count: items.filter((i) => i.abcClass === 'B').length },
          { id: 'LOW', label: 'Replenishment Alerts', count: items.filter((i) => i.status !== 'IN_STOCK').length },
        ]}
      />

      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search SKU, product, batch, or warehouse..."
        searchFilter={(r, q) =>
          r.sku.toLowerCase().includes(q) || r.name.toLowerCase().includes(q) || r.batch.toLowerCase().includes(q)
        }
      />

      <Modal open={adjustOpen} title="Inventory Stock Adjustment" onClose={() => setAdjustOpen(false)}>
        <form onSubmit={handleAdjust} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Target SKU</label>
            <select value={skuInput} onChange={(e) => setSkuInput(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
              {items.map((i) => (
                <option key={i.id} value={i.sku}>{i.sku} — {i.name} ({i.warehouse})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Quantity Delta (+/-)</label>
            <input type="number" value={delta} onChange={(e) => setDelta(Number(e.target.value))} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAdjustOpen(false)} className="px-4 py-2 rounded border border-light-outline-variant text-xs">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium">Apply Adjustment</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

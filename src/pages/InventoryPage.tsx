import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { inventoryApi, warehouseApi } from '../api/services';
import { extractApiError } from '../api/client';
import type { InventoryDto, WarehouseDto } from '../types/api';
import { EmptyState, ErrorBanner, LoadingState, Modal } from '../components/ui/Components';

export const InventoryPage: React.FC = () => {
  const [items, setItems] = useState<InventoryDto[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseDto[]>([]);
  const [skuSearch, setSkuSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [warehouseId, setWarehouseId] = useState('');
  const [sku, setSku] = useState('');
  const [quantityDelta, setQuantityDelta] = useState(50);
  const [batchNumber, setBatchNumber] = useState('');
  const [reason, setReason] = useState('Initial stock receipt');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [invRes, whRes] = await Promise.all([
        inventoryApi.list(skuSearch || undefined),
        warehouseApi.list(0, 50),
      ]);
      setItems(invRes.content);
      setWarehouses(whRes.content);
      if (whRes.content.length > 0 && !warehouseId) {
        setWarehouseId(whRes.content[0].id);
      }
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [skuSearch, warehouseId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await inventoryApi.adjust({
        warehouseId,
        sku,
        quantityDelta,
        batchNumber: batchNumber || undefined,
        reason,
      });
      setModalOpen(false);
      setSku('');
      await loadData();
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">Inventory Management (IMS)</h1>
          <p className="text-sm text-slate-400 mt-1">Unified inventory ledger, reservations, batch tracking, and stock adjustments</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              value={skuSearch}
              onChange={(e) => setSkuSearch(e.target.value)}
              placeholder="Filter by SKU..."
              className="bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-200"
            />
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white"
          >
            <Plus className="w-4 h-4" />
            Adjust Stock
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState title="No inventory records" subtitle="Adjust stock or receive a purchase order to populate the inventory ledger." />
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-950/60 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-5 py-3">SKU</th>
                <th className="px-5 py-3">Batch</th>
                <th className="px-5 py-3">On Hand</th>
                <th className="px-5 py-3">Reserved</th>
                <th className="px-5 py-3">Available</th>
                <th className="px-5 py-3">Reorder Pt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-800/30">
                  <td className="px-5 py-3 font-mono text-xs text-indigo-300">{item.sku}</td>
                  <td className="px-5 py-3 text-xs text-slate-400">{item.batchNumber || '—'}</td>
                  <td className="px-5 py-3 text-slate-100">{item.onHandQty}</td>
                  <td className="px-5 py-3 text-amber-300">{item.reservedQty}</td>
                  <td className={`px-5 py-3 font-semibold ${item.availableQty <= item.reorderPoint ? 'text-rose-400' : 'text-emerald-300'}`}>
                    {item.availableQty}
                  </td>
                  <td className="px-5 py-3 text-slate-400">{item.reorderPoint}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title="Inventory Stock Adjustment" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAdjust} className="space-y-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Warehouse</label>
            <select required value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm">
              <option value="">Select warehouse</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} — {w.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">SKU</label>
              <input required value={sku} onChange={(e) => setSku(e.target.value)} placeholder="SKU-1001" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Quantity Delta (+/-)</label>
              <input type="number" required value={quantityDelta} onChange={(e) => setQuantityDelta(Number(e.target.value))} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Batch Number (Optional)</label>
            <input value={batchNumber} onChange={(e) => setBatchNumber(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Reason</label>
            <input required value={reason} onChange={(e) => setReason(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg bg-slate-800 text-xs">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white">Apply Adjustment</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

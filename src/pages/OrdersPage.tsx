import React, { useCallback, useEffect, useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import { ordersApi, warehouseApi } from '../api/services';
import { extractApiError } from '../api/client';
import type { OrderDto, WarehouseDto } from '../types/api';
import { EmptyState, ErrorBanner, LoadingState, Modal, StatusBadge } from '../components/ui/Components';

export const OrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseDto[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [channel, setChannel] = useState('DIRECT');
  const [warehouseId, setWarehouseId] = useState('');
  const [sku, setSku] = useState('');
  const [productName, setProductName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unitPrice, setUnitPrice] = useState(100);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ordRes, whRes] = await Promise.all([
        ordersApi.list(statusFilter || undefined),
        warehouseApi.list(0, 50),
      ]);
      setOrders(ordRes.content);
      setWarehouses(whRes.content);
      if (whRes.content.length > 0 && !warehouseId) {
        setWarehouseId(whRes.content[0].id);
      }
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, warehouseId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await ordersApi.create({
        channel,
        customerName,
        warehouseId: warehouseId || undefined,
        items: [{ sku, productName, quantity, unitPrice }],
      });
      setModalOpen(false);
      setCustomerName('');
      setSku('');
      setProductName('');
      await loadData();
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const handleAllocate = async (order: OrderDto) => {
    try {
      await ordersApi.allocate(order.id, order.warehouseId || warehouseId || undefined);
      await loadData();
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await ordersApi.updateStatus(id, 'CANCELLED', 'Cancelled from OMS console');
      await loadData();
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">Order Management (OMS)</h1>
          <p className="text-sm text-slate-400 mt-1">Multi-channel order lifecycle, inventory allocation, and exception handling</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200"
          >
            <option value="">All Statuses</option>
            <option value="NEW">NEW</option>
            <option value="ALLOCATED">ALLOCATED</option>
            <option value="EXCEPTION">EXCEPTION</option>
            <option value="SHIPPED">SHIPPED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
          <button onClick={() => void loadData()} className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white"
          >
            <Plus className="w-4 h-4" />
            Create Order
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {loading ? (
        <LoadingState />
      ) : orders.length === 0 ? (
        <EmptyState title="No orders found" subtitle="Create an order to begin fulfillment and inventory allocation." />
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-950/60 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-5 py-3">Order #</th>
                <th className="px-5 py-3">Channel</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Items</th>
                <th className="px-5 py-3">Total</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-slate-800/30">
                  <td className="px-5 py-3 font-mono text-xs text-indigo-300">{o.orderNumber}</td>
                  <td className="px-5 py-3 text-xs text-slate-300">{o.channel}</td>
                  <td className="px-5 py-3 text-slate-100">{o.customerName}</td>
                  <td className="px-5 py-3 text-xs text-slate-400">{o.items.map((i) => `${i.sku}×${i.quantity}`).join(', ')}</td>
                  <td className="px-5 py-3 font-medium text-slate-100">${Number(o.totalAmount).toFixed(2)}</td>
                  <td className="px-5 py-3">
                    <StatusBadge value={o.status} />
                    {o.exceptionReason && <div className="text-[11px] text-rose-400 mt-1">{o.exceptionReason}</div>}
                  </td>
                  <td className="px-5 py-3 text-right space-x-2">
                    {(o.status === 'NEW' || o.status === 'EXCEPTION') && (
                      <button
                        onClick={() => void handleAllocate(o)}
                        className="px-2.5 py-1 rounded bg-indigo-600/20 text-indigo-300 hover:bg-indigo-600/40 text-xs"
                      >
                        Allocate
                      </button>
                    )}
                    {o.status !== 'CANCELLED' && o.status !== 'DELIVERED' && (
                      <button
                        onClick={() => void handleCancel(o.id)}
                        className="px-2.5 py-1 rounded bg-rose-600/20 text-rose-300 hover:bg-rose-600/40 text-xs"
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title="Create Omnichannel Order" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Channel</label>
              <select value={channel} onChange={(e) => setChannel(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm">
                <option value="DIRECT">DIRECT</option>
                <option value="SHOPIFY">SHOPIFY</option>
                <option value="AMAZON">AMAZON</option>
                <option value="B2B_EDI">B2B_EDI</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Warehouse</label>
              <select value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm">
                <option value="">Unassigned</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} — {w.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Customer Name</label>
            <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">SKU</label>
              <input required value={sku} onChange={(e) => setSku(e.target.value)} placeholder="SKU-1001" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Product Name</label>
              <input required value={productName} onChange={(e) => setProductName(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Quantity</label>
              <input type="number" min={1} required value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Unit Price</label>
              <input type="number" min={0} step="0.01" required value={unitPrice} onChange={(e) => setUnitPrice(Number(e.target.value))} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg bg-slate-800 text-xs">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white">Create Order</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

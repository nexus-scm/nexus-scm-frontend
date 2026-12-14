import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Tabs } from '../../components/common/Tabs';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Drawer } from '../../components/common/Drawer';
import { Modal } from '../../components/common/Modal';
import { MOCK_ORDERS } from '../../mocks/scmData';
import type { SalesOrder } from '../../types/domain';
import { useApp } from '../../app/AppContext';
import { ordersApi } from '../../api/services';

const createOrderSchema = z.object({
  customer: z.string().min(2, 'Customer name is required'),
  channel: z.enum(['Shopify', 'Amazon', 'B2B EDI', 'Direct']),
  warehouse: z.string().min(2),
  sku: z.string().min(3, 'SKU is required'),
  productName: z.string().min(2, 'Product name is required'),
  qty: z.number().min(1),
  price: z.number().min(0.01),
});

type CreateOrderForm = z.infer<typeof createOrderSchema>;

export const OrdersPage: React.FC = () => {
  const { notify } = useApp();
  const [orders, setOrders] = useState<SalesOrder[]>(MOCK_ORDERS);
  const [activeTab, setActiveTab] = useState('ALL');
  const [selectedOrder, setSelectedOrder] = useState<SalesOrder | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    ordersApi.list(undefined, 0, 50)
      .then((res) => {
        if (res.content?.length) {
          setOrders(res.content.map((o) => ({
            id: o.id,
            orderNumber: o.orderNumber,
            channel: (o.channel as SalesOrder['channel']) || 'Shopify',
            customer: o.customerName,
            warehouse: o.warehouseId || 'Newark FC-02',
            itemsCount: o.items?.length || 1,
            totalAmount: o.totalAmount,
            slaDeadline: 'Tomorrow 17:00 EST',
            status: (o.status as SalesOrder['status']) || 'NEW',
            exceptionReason: o.exceptionReason || undefined,
            lines: (o.items || []).map((i) => ({ sku: i.sku, name: i.productName, qty: i.quantity, allocated: i.allocatedQty, price: i.unitPrice })),
          })));
        }
      })
      .catch(() => {});
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateOrderForm>({
    resolver: zodResolver(createOrderSchema),
    defaultValues: { channel: 'Shopify', warehouse: 'Newark FC-02', qty: 1, price: 120 },
  });

  const filtered = useMemo(() => {
    if (activeTab === 'ALL') return orders;
    return orders.filter((o) => o.status === activeTab);
  }, [orders, activeTab]);

  const onSubmit = async (values: CreateOrderForm) => {
    const newOrder: SalesOrder = {
      id: `ord-${Date.now()}`,
      orderNumber: `ORD-2026-${Math.floor(88500 + Math.random() * 400)}`,
      channel: values.channel,
      customer: values.customer,
      warehouse: values.warehouse,
      itemsCount: 1,
      totalAmount: values.qty * values.price,
      slaDeadline: 'Tomorrow 17:00 EST',
      status: 'NEW',
      lines: [{ sku: values.sku.toUpperCase(), name: values.productName, qty: values.qty, allocated: 0, price: values.price }],
    };
    try {
      const created = await ordersApi.create({
        channel: values.channel,
        customerName: values.customer,
        items: [{ sku: values.sku.toUpperCase(), productName: values.productName, quantity: values.qty, unitPrice: values.price }],
      });
      setOrders((prev) => [{ ...newOrder, id: created.id, orderNumber: created.orderNumber }, ...prev]);
      notify('Order Created', `${created.orderNumber} persisted to OMS.`, 'success', false);
    } catch {
      setOrders((prev) => [newOrder, ...prev]);
      notify('Order Created (UI Demo)', `${newOrder.orderNumber} added to local OMS queue.`, 'success', true);
    }
    setCreateOpen(false);
    reset();
  };

  const handleAllocate = async (order: SalesOrder) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              status: 'ALLOCATED',
              exceptionReason: undefined,
              lines: o.lines.map((l) => ({ ...l, allocated: l.qty })),
            }
          : o
      )
    );
    setSelectedOrder((prev) => (prev && prev.id === order.id ? { ...prev, status: 'ALLOCATED', exceptionReason: undefined } : prev));
    try {
      await ordersApi.allocate(order.id);
      notify('Inventory Allocated', `Stock reserved for ${order.orderNumber}.`, 'success', false);
    } catch {
      notify('Inventory Allocated (UI Demo)', `Stock reserved for ${order.orderNumber}.`, 'success', true);
    }
  };

  const columns: ColumnDef<SalesOrder>[] = [
    {
      key: 'orderNumber',
      header: 'Order ID',
      sortable: true,
      sortValue: (r) => r.orderNumber,
      render: (r) => <span className="font-mono text-xs font-medium text-brand-primary dark:text-dark-primary">{r.orderNumber}</span>,
    },
    { key: 'channel', header: 'Channel', sortable: true, sortValue: (r) => r.channel, render: (r) => r.channel },
    { key: 'customer', header: 'Customer', sortable: true, sortValue: (r) => r.customer, render: (r) => <span className="font-medium">{r.customer}</span> },
    { key: 'warehouse', header: 'Fulfillment Node', render: (r) => r.warehouse },
    {
      key: 'totalAmount',
      header: 'Total',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.totalAmount,
      render: (r) => <span className="tabular-nums font-medium">${r.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>,
    },
    { key: 'sla', header: 'SLA Cutoff', render: (r) => <span className="text-xs text-light-on-surface-variant">{r.slaDeadline}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Omnichannel Orders (OMS)"
        subtitle="Click any order row to inspect line-level allocation and routing in the detail drawer"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Orders (OMS)' }]}
        actions={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary"
          >
            <Plus className="w-4 h-4" />
            Create Order
          </button>
        }
      />

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'ALL', label: 'All Orders', count: orders.length },
          { id: 'NEW', label: 'New', count: orders.filter((o) => o.status === 'NEW').length },
          { id: 'ALLOCATED', label: 'Allocated', count: orders.filter((o) => o.status === 'ALLOCATED').length },
          { id: 'EXCEPTION', label: 'Exceptions', count: orders.filter((o) => o.status === 'EXCEPTION').length },
          { id: 'SHIPPED', label: 'Shipped', count: orders.filter((o) => o.status === 'SHIPPED').length },
        ]}
      />

      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search by Order ID, customer, or warehouse..."
        searchFilter={(r, q) =>
          r.orderNumber.toLowerCase().includes(q) || r.customer.toLowerCase().includes(q) || r.warehouse.toLowerCase().includes(q)
        }
        onRowClick={(row) => setSelectedOrder(row)}
      />

      {/* Order Detail Drawer */}
      <Drawer
        open={Boolean(selectedOrder)}
        title={selectedOrder ? `Order ${selectedOrder.orderNumber}` : ''}
        subtitle={selectedOrder ? `${selectedOrder.channel} • ${selectedOrder.warehouse}` : ''}
        onClose={() => setSelectedOrder(null)}
        footer={
          selectedOrder && (
            <>
              {(selectedOrder.status === 'NEW' || selectedOrder.status === 'EXCEPTION') && (
                <button
                  type="button"
                  onClick={() => handleAllocate(selectedOrder)}
                  className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary"
                >
                  Allocate Stock
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium"
              >
                Close
              </button>
            </>
          )
        }
      >
        {selectedOrder && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-light-on-surface-variant">Customer</div>
                <div className="font-semibold">{selectedOrder.customer}</div>
              </div>
              <StatusBadge status={selectedOrder.status} />
            </div>

            {selectedOrder.exceptionReason && (
              <div className="p-3 rounded-lg bg-[#FCE8E6] dark:bg-rose-950/50 text-[#C5221F] dark:text-rose-300 text-xs">
                <strong>Exception:</strong> {selectedOrder.exceptionReason}
              </div>
            )}

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant mb-2">Order Lines</h4>
              <div className="border border-light-outline-variant dark:border-dark-outline-variant rounded-lg divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {selectedOrder.lines.map((line) => (
                  <div key={line.sku} className="p-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-mono font-medium text-brand-primary dark:text-dark-primary">{line.sku}</div>
                      <div className="text-light-on-surface-variant">{line.name}</div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="font-medium">
                        {line.allocated} / {line.qty} allocated
                      </div>
                      <div className="text-light-on-surface-variant">${line.price.toFixed(2)} ea</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* Create Order Modal */}
      <Modal open={createOpen} title="Create Omnichannel Sales Order" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Channel</label>
              <select {...register('channel')} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
                <option value="Shopify">Shopify</option>
                <option value="Amazon">Amazon</option>
                <option value="B2B EDI">B2B EDI</option>
                <option value="Direct">Direct</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Fulfillment Node</label>
              <select {...register('warehouse')} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
                <option value="Newark FC-02">Newark FC-02</option>
                <option value="Chicago Hub-01">Chicago Hub-01</option>
                <option value="LA West-03">LA West-03</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Customer</label>
            <input {...register('customer')} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
            {errors.customer && <p className="text-xs text-error mt-1">{errors.customer.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">SKU</label>
              <input {...register('sku')} placeholder="NX-PRO-400" className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
              {errors.sku && <p className="text-xs text-error mt-1">{errors.sku.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Product Name</label>
              <input {...register('productName')} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Quantity</label>
              <input type="number" {...register('qty', { valueAsNumber: true })} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Unit Price ($)</label>
              <input type="number" step="0.01" {...register('price', { valueAsNumber: true })} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded border border-light-outline-variant text-xs">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium">Create Order</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

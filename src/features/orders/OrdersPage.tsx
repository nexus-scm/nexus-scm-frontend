import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  GitFork,
  Lock,
  Plus,
  Printer,
  Truck,
  Upload,
  XCircle,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Tabs } from '../../components/common/Tabs';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Drawer } from '../../components/common/Drawer';
import { Modal } from '../../components/common/Modal';
import { PrintDocumentModal, PrintDocPayload } from '../../components/common/PrintDocumentModal';
import type { SalesOrder } from '../../types/domain';
import { CreateOrderInput, useApp } from '../../app/AppContext';
import { ordersApi } from '../../api/services';

const createOrderSchema = z.object({
  customer: z.string().min(2, 'Customer name is required'),
  channel: z.enum(['Shopify', 'Amazon', 'B2B EDI', 'Direct', 'Flipkart', 'Store POS']),
  warehouse: z.string().min(2),
  priority: z.enum(['STANDARD', 'EXPRESS', 'SAME_DAY']),
  sku: z.string().min(3, 'SKU is required'),
  productName: z.string().min(2, 'Product name is required'),
  qty: z.number().min(1),
  price: z.number().min(0.01),
});

type CreateOrderForm = z.infer<typeof createOrderSchema>;

const SAMPLE_ORDERS_CSV = `customer,channel,warehouse,priority,sku,productName,qty,price
Northstar Clinics,Shopify,Newark FC-02,EXPRESS,NX-PRO-400,Enterprise Edge Gateway,4,1200
Summit BioLabs,B2B EDI,Chicago Hub-01,SAME_DAY,NX-SEN-210,Cold-Chain IoT Sensor,15,144.50
Kestrel Retail Group,Amazon,Dallas DC-04,STANDARD,NX-ACT-315,Pneumatic Valve Assembly,6,380`;

function formatSlaCountdown(order: SalesOrder, nowMs: number): { text: string; tone: 'ok' | 'warn' | 'breach' } {
  if (order.status === 'DELIVERED' || order.status === 'SHIPPED' || order.status === 'CANCELLED') {
    return { text: order.status === 'DELIVERED' ? 'Met SLA' : order.slaDeadline, tone: 'ok' };
  }
  if (!order.slaDueAt) return { text: order.slaDeadline, tone: 'ok' };
  const diffMin = Math.round((order.slaDueAt - nowMs) / 60000);
  if (diffMin <= 0) {
    return { text: `BREACHED (${Math.abs(diffMin)}m ago)`, tone: 'breach' };
  }
  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;
  const label = h > 0 ? `${h}h ${m}m left` : `${m}m left`;
  return { text: label, tone: diffMin <= 90 ? 'warn' : 'ok' };
}

export const OrdersPage: React.FC = () => {
  const {
    orders,
    shipments,
    warehouses,
    products,
    inventory,
    hasPermission,
    notify,
    notifyApiError,
    createOrder,
    bulkImportOrders,
    allocateOrder,
    bulkAllocateOrders,
    rerouteOrderWarehouse,
    splitSalesOrder,
    shipOrder,
    cancelOrder,
  } = useApp();

  const canCreate = hasPermission('OMS.ORDER.CREATE');
  const canSplit = hasPermission('OMS.ORDER.SPLIT');

  const [activeTab, setActiveTab] = useState('ALL');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState(SAMPLE_ORDERS_CSV);
  const [rerouteTarget, setRerouteTarget] = useState('Chicago Hub-01');
  const [splitTarget, setSplitTarget] = useState('Chicago Hub-01');
  const [printDoc, setPrintDoc] = useState<PrintDocPayload | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<CreateOrderForm>({
    resolver: zodResolver(createOrderSchema),
    defaultValues: {
      channel: 'Shopify',
      warehouse: 'Newark FC-02',
      priority: 'EXPRESS',
      sku: products[0]?.sku ?? 'NX-PRO-400',
      productName: products[0]?.name ?? 'Enterprise Edge Gateway',
      qty: 2,
      price: products[0]?.unitPrice ?? 1200,
    },
  });

  const filtered = useMemo(() => {
    if (activeTab === 'ALL') return orders;
    return orders.filter((o) => o.status === activeTab);
  }, [orders, activeTab]);

  const onSubmit = async (values: CreateOrderForm) => {
    const created = await createOrder(values);
    if (!created) return;
    setCreateOpen(false);
    reset();
    notify('Sales Order Created', `${created.orderNumber} queued for DOM allocation.`, 'success');
  };

  const handleCsvOrdersImport = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      notify('Invalid CSV', 'Provide a header row and at least one order line.', 'error');
      return;
    }
    const validChannels: SalesOrder['channel'][] = ['Shopify', 'Amazon', 'B2B EDI', 'Direct', 'Flipkart', 'Store POS'];
    const validPriorities: SalesOrder['priority'][] = ['STANDARD', 'EXPRESS', 'SAME_DAY'];
    const parsed: CreateOrderInput[] = lines.slice(1).map((line) => {
      const c = line.split(',').map((v) => v.trim());
      const ch = validChannels.includes(c[1] as SalesOrder['channel']) ? (c[1] as SalesOrder['channel']) : 'Shopify';
      const pr = validPriorities.includes(c[3] as SalesOrder['priority']) ? (c[3] as SalesOrder['priority']) : 'STANDARD';
      return {
        customer: c[0] || 'Imported Account',
        channel: ch,
        warehouse: c[2] || 'Newark FC-02',
        priority: pr,
        sku: c[4] || 'NX-PRO-400',
        productName: c[5] || 'Enterprise Edge Gateway',
        qty: Math.max(1, Number(c[6]) || 1),
        price: Math.max(1, Number(c[7]) || 100),
      };
    });
    const count = await bulkImportOrders(csvText, parsed);
    if (count > 0) {
      setImportOpen(false);
      notify('Bulk Orders Imported', `Queued ${count} sales orders from CSV into OMS.`, 'success');
    }
  };

  const handleBulkAllocate = async () => {
    const eligible = selectedIds.filter((id) => {
      const ord = orders.find((o) => o.id === id);
      return ord && (ord.status === 'NEW' || ord.status === 'EXCEPTION');
    });
    if (eligible.length === 0) {
      notify('No Eligible Orders', 'Select NEW or EXCEPTION orders to allocate stock.', 'warning');
      return;
    }
    const count = await bulkAllocateOrders(eligible);
    if (count > 0) {
      setSelectedIds([]);
      notify('Batch Allocation Executed', `Processed stock allocation across ${count} selected orders.`, 'success');
    }
  };

  const columns: ColumnDef<SalesOrder>[] = [
    {
      key: 'orderNumber',
      header: 'Order ID',
      sortable: true,
      sortValue: (r) => r.orderNumber,
      render: (r) => (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-xs font-medium text-brand-primary dark:text-dark-primary whitespace-nowrap">
              {r.orderNumber}
            </span>
            {r.splitLabel && (
              <span className="font-mono text-[10px] text-[#9A5500] dark:text-amber-400">· {r.splitLabel}</span>
            )}
          </div>
          {r.awb && <span className="font-mono text-[11px] text-light-on-surface-variant">{r.awb}</span>}
        </div>
      ),
    },
    {
      key: 'channel',
      header: 'Channel & Priority',
      sortable: true,
      sortValue: (r) => r.channel,
      render: (r) => (
        <div className="text-xs whitespace-nowrap">
          <span className="font-medium">{r.channel}</span>
          <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant"> · {r.priority.replace('_', ' ')}</span>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      sortable: true,
      sortValue: (r) => r.customer,
      render: (r) => <span className="font-medium">{r.customer}</span>,
    },
    { key: 'warehouse', header: 'Fulfillment Node', render: (r) => <span className="whitespace-nowrap">{r.warehouse}</span> },
    {
      key: 'totalAmount',
      header: 'Total',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.totalAmount,
      render: (r) => (
        <span className="tabular-nums font-medium whitespace-nowrap">
          ${r.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      key: 'sla',
      header: 'SLA Countdown',
      render: (r) => {
        const sla = formatSlaCountdown(r, nowMs);
        const toneCls =
          sla.tone === 'breach'
            ? 'text-[#B91C1C] dark:text-rose-400 font-semibold'
            : sla.tone === 'warn'
            ? 'text-[#9A5500] dark:text-amber-400 font-semibold'
            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant';
        return (
          <span className={`inline-flex items-center gap-1 font-mono text-xs tabular-nums whitespace-nowrap ${toneCls}`}>
            {sla.tone !== 'ok' && <Clock className="w-3 h-3 shrink-0" />}
            {sla.text}
          </span>
        );
      },
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Omnichannel Order Management (OMS)"
        subtitle="Distributed order routing (DOM), multi-node order splitting, live SLA countdowns, and bulk CSV ingestion"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Orders (OMS)' }]}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!canCreate}
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs font-medium hover:bg-light-surface-container-low disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              Bulk CSV Import
            </button>
            <button
              type="button"
              disabled={!canCreate}
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              {canCreate ? <Plus className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
              Create Order
            </button>
          </div>
        }
      />

      <Tabs
        activeTab={activeTab}
        onChange={(t) => {
          setActiveTab(t);
          setSelectedIds([]);
        }}
        tabs={[
          { id: 'ALL', label: 'All Orders', count: orders.length },
          { id: 'NEW', label: 'New', count: orders.filter((o) => o.status === 'NEW').length },
          { id: 'ALLOCATED', label: 'Allocated', count: orders.filter((o) => o.status === 'ALLOCATED').length },
          { id: 'PICKING', label: 'Picking', count: orders.filter((o) => o.status === 'PICKING').length },
          { id: 'EXCEPTION', label: 'Exceptions', count: orders.filter((o) => o.status === 'EXCEPTION').length },
          { id: 'SHIPPED', label: 'Shipped', count: orders.filter((o) => o.status === 'SHIPPED').length },
          { id: 'DELIVERED', label: 'Delivered', count: orders.filter((o) => o.status === 'DELIVERED').length },
        ]}
      />

      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(r) => r.id}
        selectable
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        searchPlaceholder="Search Order ID, customer, channel, AWB, or warehouse..."
        searchFilter={(r, q) =>
          r.orderNumber.toLowerCase().includes(q) ||
          r.customer.toLowerCase().includes(q) ||
          r.channel.toLowerCase().includes(q) ||
          r.warehouse.toLowerCase().includes(q) ||
          (r.awb?.toLowerCase().includes(q) ?? false)
        }
        onRowClick={(row) => {
          setSelectedOrderId(row.id);
          const alt = warehouses.find((w) => w.name !== row.warehouse);
          if (alt) {
            setRerouteTarget(alt.name);
            setSplitTarget(alt.name);
          }
        }}
        onExportCsv={async () => {
          try {
            await ordersApi.exportCsv();
            notify('Orders Exported', 'Downloaded sales orders CSV from server.', 'success');
          } catch (err) {
            notifyApiError(err, 'Export Failed');
          }
        }}
        toolbarExtra={
          selectedIds.length > 0 ? (
            <button
              type="button"
              onClick={handleBulkAllocate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Bulk Allocate ({selectedIds.length})
            </button>
          ) : null
        }
      />

      {/* Order Detail, DOM Split & Print Drawer */}
      <Drawer
        open={Boolean(selectedOrder)}
        title={selectedOrder ? `Order ${selectedOrder.orderNumber}` : ''}
        subtitle={selectedOrder ? `${selectedOrder.channel} · ${selectedOrder.warehouse} · ${selectedOrder.priority}` : ''}
        onClose={() => setSelectedOrderId(null)}
        footer={
          selectedOrder && (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const doc = await ordersApi.getInvoiceDocument(selectedOrder.id);
                      const hydratedOrder = doc?.order ? { ...selectedOrder, ...doc.order } : selectedOrder;
                      setPrintDoc({ kind: 'INVOICE', order: hydratedOrder });
                    } catch {
                      setPrintDoc({ kind: 'INVOICE', order: selectedOrder });
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" /> Invoice / Slip
                </button>
                {selectedOrder.awb && (
                  <button
                    type="button"
                    onClick={() => {
                      const matched = shipments.find((s) => s.awb === selectedOrder.awb);
                      if (matched) setPrintDoc({ kind: 'AWB_LABEL', shipment: matched, order: selectedOrder });
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" /> 4×6 AWB
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(selectedOrder.status === 'NEW' || selectedOrder.status === 'EXCEPTION') && (
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await allocateOrder(selectedOrder.id);
                      if (ok) {
                        notify('Allocation Processed', `Checked & reserved available IMS stock for ${selectedOrder.orderNumber}.`, 'success');
                      }
                    }}
                    className="px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap"
                  >
                    Allocate Stock
                  </button>
                )}
                {(selectedOrder.status === 'ALLOCATED' || selectedOrder.status === 'PICKING') && (
                  <button
                    type="button"
                    onClick={async () => {
                      const shp = await shipOrder(selectedOrder.id, {
                        carrier: 'FedEx Priority',
                        service: '2-Day Air',
                        destination: 'New York, NY',
                        weightKg: 6.2,
                        cost: 41.86,
                      });
                      if (shp) {
                        notify('AWB Generated & Shipped', `${selectedOrder.orderNumber} dispatched via ${shp.carrier} (${shp.awb}).`, 'success');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#16A34A] text-white text-xs font-medium hover:opacity-90 whitespace-nowrap"
                  >
                    <Truck className="w-3.5 h-3.5" />
                    Quick Ship (AWB)
                  </button>
                )}
                {!['SHIPPED', 'DELIVERED', 'CANCELLED'].includes(selectedOrder.status) && (
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await cancelOrder(selectedOrder.id);
                      if (ok) {
                        notify('Order Cancelled', `${selectedOrder.orderNumber} cancelled and reserved stock released to IMS.`, 'warning');
                      }
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-md border border-error/40 text-error text-xs font-medium hover:bg-error-container/50 whitespace-nowrap"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Cancel
                  </button>
                )}
              </div>
            </div>
          )
        }
      >
        {selectedOrder && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <div>
                <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Customer Account</div>
                <div className="font-semibold text-sm mt-0.5">{selectedOrder.customer}</div>
                <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 tabular-nums">
                  {formatSlaCountdown(selectedOrder, nowMs).text} · ${selectedOrder.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  {selectedOrder.parentOrderNumber ? ` · Split from ${selectedOrder.parentOrderNumber}` : ''}
                </div>
              </div>
              <StatusBadge status={selectedOrder.status} />
            </div>

            {selectedOrder.exceptionReason && (
              <div className="p-3.5 rounded-md bg-[#FCE8E6] dark:bg-rose-950/50 border border-rose-500/25 text-[#B91C1C] dark:text-rose-300 text-xs leading-relaxed">
                <strong>Allocation Exception:</strong> {selectedOrder.exceptionReason}
              </div>
            )}

            {/* True DOM Order Splitting Across Multiple DCs */}
            {!['SHIPPED', 'DELIVERED', 'CANCELLED'].includes(selectedOrder.status) && (
              <div className="space-y-3">
                <div className="p-4 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <GitFork className="w-3.5 h-3.5 text-brand-primary dark:text-dark-primary" />
                    DOM Split-Shipment Across Two Nodes
                  </div>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Split shortage units or secondary lines into a linked child shipment ({selectedOrder.orderNumber}-S2) fulfilled from a second warehouse.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={splitTarget}
                      onChange={(e) => setSplitTarget(e.target.value)}
                      className="flex-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1.5 text-xs"
                    >
                      {warehouses
                        .filter((w) => w.name !== selectedOrder.warehouse)
                        .map((w) => {
                          const targetSku = selectedOrder.lines[selectedOrder.lines.length - 1]?.sku;
                          const avail = inventory.find((i) => i.sku === targetSku && i.warehouse === w.name)?.available ?? 0;
                          return (
                            <option key={w.id} value={w.name}>
                              {w.name} ({avail} avail of {targetSku})
                            </option>
                          );
                        })}
                    </select>
                    <button
                      type="button"
                      disabled={!canSplit}
                      onClick={async () => {
                        const child = await splitSalesOrder(selectedOrder.id, splitTarget);
                        if (child) {
                          notify(
                            'Order Split Executed',
                            `Created child fulfillment ${child.orderNumber} at ${splitTarget} and updated primary allocation.`,
                            'success'
                          );
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-40 whitespace-nowrap shrink-0"
                    >
                      Split Order
                    </button>
                  </div>
                </div>

                {/* Single-Node DOM Re-routing */}
                <div className="p-4 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <ArrowRightLeft className="w-3.5 h-3.5 text-brand-primary dark:text-dark-primary" />
                    Full-Order Node Re-routing
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={rerouteTarget}
                      onChange={(e) => setRerouteTarget(e.target.value)}
                      className="flex-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1.5 text-xs"
                    >
                      {warehouses
                        .filter((w) => w.name !== selectedOrder.warehouse)
                        .map((w) => {
                          const firstSku = selectedOrder.lines[0]?.sku;
                          const avail = inventory.find((i) => i.sku === firstSku && i.warehouse === w.name)?.available ?? 0;
                          return (
                            <option key={w.id} value={w.name}>
                              {w.name} ({avail} avail of {firstSku})
                            </option>
                          );
                        })}
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await rerouteOrderWarehouse(selectedOrder.id, rerouteTarget);
                        if (ok) {
                          notify('DOM Reroute Complete', `${selectedOrder.orderNumber} reassigned to ${rerouteTarget}.`, 'success');
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container whitespace-nowrap shrink-0"
                    >
                      Re-route All
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Order Lines */}
            <div>
              <h4 className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">
                Order Lines ({selectedOrder.lines.length})
              </h4>
              <div className="border border-light-outline-variant dark:border-dark-outline-variant rounded-lg divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {selectedOrder.lines.map((line) => (
                  <div key={line.sku} className="p-3 flex items-center justify-between text-xs gap-3">
                    <div>
                      <div className="font-mono font-medium text-brand-primary dark:text-dark-primary">{line.sku}</div>
                      <div className="text-light-on-surface-variant dark:text-dark-on-surface-variant">{line.name}</div>
                    </div>
                    <div className="text-right tabular-nums shrink-0">
                      <div className="font-medium">
                        {line.allocated} / {line.qty} allocated
                      </div>
                      <div className="text-light-on-surface-variant">${line.price.toFixed(2)} ea</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Event Audit Timeline */}
            <div>
              <h4 className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">
                Fulfillment Event Timeline
              </h4>
              <div className="space-y-2.5 border-l border-light-outline-variant dark:border-dark-outline-variant pl-3.5 ml-1">
                {selectedOrder.timeline.map((item, idx) => (
                  <div key={`${item.ts}-${idx}`} className="text-xs">
                    <div className="flex items-center gap-2 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span className="font-mono tabular-nums">{item.ts}</span>
                      <span>·</span>
                      <span className="font-medium text-light-on-surface dark:text-dark-on-surface">{item.actor}</span>
                    </div>
                    <div className="text-light-on-surface dark:text-dark-on-surface mt-0.5">{item.event}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* Bulk CSV Orders Import Modal */}
      <Modal
        open={importOpen}
        title="Bulk CSV Sales Order Import"
        subtitle="Upload or paste marketplace/B2B orders to batch-ingest into OMS"
        onClose={() => setImportOpen(false)}
        size="lg"
      >
        <form onSubmit={handleCsvOrdersImport} className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => setCsvText(String(reader.result ?? ''));
                reader.readAsText(file);
              }}
              className="text-xs"
            />
            <button
              type="button"
              onClick={() => setCsvText(SAMPLE_ORDERS_CSV)}
              className="text-xs text-brand-primary dark:text-dark-primary font-medium hover:underline"
            >
              Load Sample CSV
            </button>
          </div>
          <textarea
            rows={7}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-3 font-mono text-xs"
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-light-on-surface-variant tabular-nums">
              Parsed {Math.max(0, csvText.split(/\r?\n/).filter((l) => l.trim()).length - 1)} orders ready to import
            </span>
            <div className="flex gap-2">
              <button type="button" onClick={() => setImportOpen(false)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">Import Orders</button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Create Order Modal */}
      <Modal open={createOpen} title="Create Omnichannel Sales Order" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Channel</label>
              <select
                {...register('channel')}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
              >
                <option value="Shopify">Shopify</option>
                <option value="Amazon">Amazon</option>
                <option value="Flipkart">Flipkart</option>
                <option value="B2B EDI">B2B EDI</option>
                <option value="Direct">Direct</option>
                <option value="Store POS">Store POS</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Fulfillment Node</label>
              <select
                {...register('warehouse')}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.name}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">SLA Priority</label>
              <select
                {...register('priority')}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
              >
                <option value="STANDARD">Standard</option>
                <option value="EXPRESS">Express</option>
                <option value="SAME_DAY">Same Day</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Customer Account</label>
            <input
              {...register('customer')}
              placeholder="e.g. Apex Electronics Retail"
              className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
            />
            {errors.customer && <p className="text-xs text-error mt-1">{errors.customer.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Select Catalog SKU</label>
              <select
                {...register('sku')}
                onChange={(e) => {
                  const prd = products.find((p) => p.sku === e.target.value);
                  setValue('sku', e.target.value);
                  if (prd) {
                    setValue('productName', prd.name);
                    setValue('price', prd.unitPrice);
                  }
                }}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.sku}>
                    {p.sku} — {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Product Name</label>
              <input
                {...register('productName')}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
              />
              {errors.productName && <p className="text-xs text-error mt-1">{errors.productName.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Quantity</label>
              <input
                type="number"
                min={1}
                {...register('qty', { valueAsNumber: true })}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums"
              />
              {errors.qty && <p className="text-xs text-error mt-1">{errors.qty.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Unit Price ($)</label>
              <input
                type="number"
                step="0.01"
                min={0.01}
                {...register('price', { valueAsNumber: true })}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums"
              />
              {errors.price && <p className="text-xs text-error mt-1">{errors.price.message}</p>}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium"
            >
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary">
              Create Order
            </button>
          </div>
        </form>
      </Modal>

      <PrintDocumentModal doc={printDoc} onClose={() => setPrintDoc(null)} />
    </div>
  );
};

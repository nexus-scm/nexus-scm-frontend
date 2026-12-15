import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import type { CustomerRecord, StoreOpsTask } from '../../types/domain';
import { useApp } from '../../app/AppContext';

export const CustomersDashboardPage: React.FC = () => {
  const { customers, storeTasks, addCustomer, notify } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [segment, setSegment] = useState<CustomerRecord['segment']>('B2B Enterprise');
  const [creditLimit, setCreditLimit] = useState(150000);

  const columns: ColumnDef<CustomerRecord>[] = [
    { key: 'code', header: 'Account Code', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.code}</span> },
    { key: 'name', header: 'Customer Account', render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'seg', header: 'Segment & Tier', render: (r) => <span>{r.segment} <span className="text-xs text-light-on-surface-variant">· {r.tier}</span></span> },
    { key: 'orders', header: 'Orders YTD', align: 'right', render: (r) => <span className="tabular-nums">{r.ordersYtd}</span> },
    {
      key: 'credit',
      header: 'Credit Utilization',
      align: 'right',
      render: (r) => {
        const pct = Math.min(100, Math.round((r.creditUsed / Math.max(1, r.creditLimit)) * 100));
        return (
          <div className="inline-flex items-center gap-2 tabular-nums text-xs">
            <span>${r.creditUsed.toLocaleString()} / ${r.creditLimit.toLocaleString()}</span>
            <span className="text-light-on-surface-variant">({pct}%)</span>
          </div>
        );
      },
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customer Workspace & B2B Portal Master"
        subtitle="B2B & wholesale account hierarchies, live credit utilization, and omnichannel store fulfillment"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Customers & Stores' }]}
        actions={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap"
            >
              <Plus className="w-4 h-4" /> Add Account
            </button>
            <Link to="/customers/store-ops" className="px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap">
              Store Ops (BOPIS / SFS)
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title="Active Enterprise Accounts" value={String(customers.length)} delta="+8% QoQ" trend="up" />
        <KpiCard title="Active Store Tickets" value={String(storeTasks.filter((t) => t.status !== 'COMPLETED').length)} subtitle="BOPIS & Ship-from-Store queue" />
        <KpiCard title="Store Inventory Accuracy" value="99.2%" subtitle="Real-time POS stock sync" />
      </div>

      <DataTable
        data={customers}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search customer code, account name, or segment..."
        searchFilter={(r, q) =>
          r.code.toLowerCase().includes(q) || r.name.toLowerCase().includes(q) || r.segment.toLowerCase().includes(q)
        }
      />

      <Modal open={modalOpen} title="Add Customer Account" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await addCustomer({
              code: code.trim().toUpperCase(),
              name: name.trim(),
              segment,
              tier: segment === 'B2B Enterprise' ? 'Gold' : 'Silver',
              creditLimit,
            });
            if (ok) {
              setModalOpen(false);
              setCode('');
              setName('');
              notify('Customer Added', `${name} added to customer portal directory.`, 'success');
            }
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Account Code</label>
              <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="CUST-NOVA" className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Segment</label>
              <select value={segment} onChange={(e) => setSegment(e.target.value as CustomerRecord['segment'])} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
                <option value="B2B Enterprise">B2B Enterprise</option>
                <option value="Wholesale">Wholesale</option>
                <option value="B2C VIP">B2C VIP</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Account Name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Credit Limit ($)</label>
            <input type="number" min={1000} required value={creditLimit} onChange={(e) => setCreditLimit(Number(e.target.value))} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">Save Account</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const StoreOpsPage: React.FC = () => {
  const { storeTasks, advanceStoreTask, createStoreTask, notify } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [store, setStore] = useState('SoHo Flagship #104');
  const [customer, setCustomer] = useState('');
  const [mode, setMode] = useState<StoreOpsTask['type']>('BOPIS');

  const actionLabel = (status: StoreOpsTask['status']) => {
    if (status === 'PENDING') return 'Start Picking';
    if (status === 'PICKING') return 'Stage Ready';
    if (status === 'READY') return 'Complete Handoff';
    return 'Done';
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Omnichannel Store Fulfillment (BOPIS / SFS / BORIS)"
        subtitle="Turn retail stores into micro-fulfillment centers with in-store pickup staging and ship-from-store dispatch"
        breadcrumbs={[{ label: 'Customers', to: '/customers' }, { label: 'Store Ops' }]}
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> New Store Ticket
          </button>
        }
      />

      <DataTable
        data={storeTasks}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search ticket, store, or customer..."
        searchFilter={(r, q) =>
          r.ticket.toLowerCase().includes(q) || r.store.toLowerCase().includes(q) || r.customer.toLowerCase().includes(q)
        }
        columns={[
          { key: 'ticket', header: 'Ticket #', render: (r) => <span className="font-mono text-xs font-medium text-brand-primary dark:text-dark-primary">{r.ticket}</span> },
          { key: 'ord', header: 'Order #', render: (r) => <span className="font-mono text-xs">{r.orderNumber}</span> },
          { key: 'store', header: 'Store Location', render: (r) => r.store },
          { key: 'cust', header: 'Customer', render: (r) => <span className="font-medium">{r.customer}</span> },
          { key: 'type', header: 'Mode', render: (r) => r.type },
          { key: 'sla', header: 'SLA', render: (r) => <span className="text-xs tabular-nums text-light-on-surface-variant">{r.slaRemaining}</span> },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'act',
            header: 'Action',
            align: 'right',
            render: (r) =>
              r.status !== 'COMPLETED' ? (
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await advanceStoreTask(r.id);
                    if (ok) {
                      notify('Store Ticket Updated', `${r.ticket} advanced in store workflow.`, 'success');
                    }
                  }}
                  className="px-2.5 py-1 rounded-md bg-brand-primary text-white text-xs font-medium whitespace-nowrap"
                >
                  {actionLabel(r.status)}
                </button>
              ) : (
                <span className="text-xs text-light-on-surface-variant">Handed Off</span>
              ),
          },
        ]}
      />

      <Modal open={modalOpen} title="Create Omnichannel Store Ticket" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await createStoreTask({
              orderNumber: `ORD-2026-${Math.floor(88600 + Math.random() * 200)}`,
              store,
              customer,
              type: mode,
              items: 2,
              slaRemaining: '30m left',
            });
            if (ok) {
              setModalOpen(false);
              setCustomer('');
              notify('Store Ticket Dispatched', `Sent ${mode} pick ticket to ${store}.`, 'success');
            }
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Store Location</label>
            <select value={store} onChange={(e) => setStore(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
              <option value="SoHo Flagship #104">SoHo Flagship #104</option>
              <option value="Chicago Michigan Ave #112">Chicago Michigan Ave #112</option>
              <option value="Austin Domain #118">Austin Domain #118</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Fulfillment Mode</label>
              <select value={mode} onChange={(e) => setMode(e.target.value as StoreOpsTask['type'])} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
                <option value="BOPIS">BOPIS (Buy Online Pickup In Store)</option>
                <option value="Ship-from-Store">Ship-from-Store (SFS)</option>
                <option value="BORIS Return">BORIS Return</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Customer Name</label>
              <input required value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Alex Rivera" className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">Dispatch Ticket</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

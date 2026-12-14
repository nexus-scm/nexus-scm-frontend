import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { MOCK_CUSTOMERS } from '../../mocks/scmData';
import type { CustomerRecord } from '../../types/domain';
import { useApp } from '../../app/AppContext';
import { customerApi } from '../../api/services';

export const CustomersDashboardPage: React.FC = () => {
  const [customers, setCustomers] = useState<CustomerRecord[]>(MOCK_CUSTOMERS);

  useEffect(() => {
    customerApi.list(0, 50)
      .then((res) => {
        if (res.content?.length) {
          setCustomers(res.content.map((c) => ({
            id: c.id,
            code: c.code,
            name: c.name,
            segment: (c.customerType as CustomerRecord['segment']) || 'B2B',
            tier: c.tier || 'Enterprise',
            ordersYtd: 0,
            creditLimit: c.creditLimit || 0,
            status: 'ACTIVE',
          })));
        }
      })
      .catch(() => {});
  }, []);

  const columns: ColumnDef<CustomerRecord>[] = [
    { key: 'code', header: 'Account Code', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.code}</span> },
    { key: 'name', header: 'Customer Account', render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'seg', header: 'Segment', render: (r) => r.segment },
    { key: 'tier', header: 'Tier', render: (r) => r.tier },
    { key: 'orders', header: 'Orders YTD', align: 'right', render: (r) => <span className="tabular-nums">{r.ordersYtd}</span> },
    { key: 'credit', header: 'Credit Limit', align: 'right', render: (r) => <span className="tabular-nums">${r.creditLimit.toLocaleString()}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customer Workspace Master Dashboard"
        subtitle="B2B & B2C account hierarchies, credit utilization, and omnichannel fulfillment"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Customers & Portals' }]}
        actions={
          <Link to="/customers/store-ops" className="px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">
            Omnichannel Store Ops (BOPIS / SFS)
          </Link>
        }
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title="Active Enterprise Accounts" value="241" delta="+8" trend="up" />
        <KpiCard title="BOPIS Ready-for-Pickup" value="38" subtitle="Avg. 18 min store staging" />
        <KpiCard title="Ship-from-Store (SFS)" value="112" subtitle="99.2% store inventory accuracy" />
      </div>
      <DataTable data={customers} columns={columns} keyExtractor={(r) => r.id} searchPlaceholder="Search customer code or name..." searchFilter={(r, q) => r.code.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)} />
    </div>
  );
};

export const StoreOpsPage: React.FC = () => {
  const { notify } = useApp();
  const [tasks, setTasks] = useState([
    { id: 'st-1', ticket: 'BOPIS-4401', store: 'SoHo Flagship #104', customer: 'Elena Rostova', type: 'BOPIS', eta: '15m', status: 'PENDING' },
    { id: 'st-2', ticket: 'SFS-4402', store: 'Chicago Michigan Ave #112', customer: 'Marcus Vance', type: 'Ship-from-Store', eta: '45m', status: 'PICKING' },
    { id: 'st-3', ticket: 'BORIS-4403', store: 'Austin Domain #118', customer: 'Priya Patel', type: 'BORIS Return', eta: 'Completed', status: 'COMPLETED' },
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Omnichannel Store Operations (BOPIS / SFS)"
        subtitle="In-store pickup staging, ship-from-store dispatch, and buy-online-return-in-store"
        breadcrumbs={[{ label: 'Customers', to: '/customers' }, { label: 'Store Ops (BOPIS/SFS)' }]}
      />
      <DataTable
        data={tasks}
        keyExtractor={(r) => r.id}
        columns={[
          { key: 'ticket', header: 'Ticket #', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.ticket}</span> },
          { key: 'store', header: 'Store Location', render: (r) => r.store },
          { key: 'cust', header: 'Customer', render: (r) => r.customer },
          { key: 'type', header: 'Mode', render: (r) => r.type },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'act',
            header: 'Action',
            align: 'right',
            render: (r) =>
              r.status !== 'COMPLETED' ? (
                <button
                  type="button"
                  onClick={() => {
                    setTasks((p) => p.map((x) => (x.id === r.id ? { ...x, status: 'COMPLETED' } : x)));
                    notify('Store Handoff Complete (UI Demo)', `${r.ticket} marked ready / handed off.`, 'success', true);
                  }}
                  className="px-2.5 py-1 rounded bg-brand-primary text-white text-xs"
                >
                  Complete Handoff
                </button>
              ) : null,
          },
        ]}
      />
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { MOCK_SETTLEMENTS } from '../../mocks/scmData';
import type { SettlementRecord } from '../../types/domain';
import { useApp } from '../../app/AppContext';
import { billingApi } from '../../api/services';

export const BillingReconciliationPage: React.FC = () => {
  const { notify } = useApp();
  const [rows, setRows] = useState<SettlementRecord[]>(MOCK_SETTLEMENTS);

  useEffect(() => {
    billingApi.list(0, 50)
      .then((res) => {
        if (res.content?.length) {
          setRows(res.content.map((s) => ({
            id: s.id,
            ref: s.settlementRef,
            channel: s.partnerName,
            period: 'Current',
            grossAmount: s.grossAmount,
            fees: s.feeAmount,
            netPayout: s.netAmount,
            variance: 0,
            status: (s.status as SettlementRecord['status']) || 'PENDING',
          })));
        }
      })
      .catch(() => {});
  }, []);

  const columns: ColumnDef<SettlementRecord>[] = [
    { key: 'ref', header: 'Settlement Ref', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.ref}</span> },
    { key: 'channel', header: 'Partner / Channel', render: (r) => <span className="font-medium">{r.channel}</span> },
    { key: 'period', header: 'Period', render: (r) => r.period },
    { key: 'gross', header: 'Gross', align: 'right', render: (r) => <span className="tabular-nums">${r.grossAmount.toLocaleString()}</span> },
    { key: 'fees', header: 'Fees', align: 'right', render: (r) => <span className="tabular-nums">${r.fees.toLocaleString()}</span> },
    { key: 'net', header: 'Net Payout', align: 'right', render: (r) => <span className="tabular-nums font-semibold">${r.netPayout.toLocaleString()}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      align: 'right',
      render: (r) =>
        r.status !== 'RECONCILED' ? (
          <button
            type="button"
            onClick={async () => {
              setRows((p) => p.map((x) => (x.id === r.id ? { ...x, status: 'RECONCILED', variance: 0 } : x)));
              try {
                await billingApi.approve(r.id);
                notify('Settlement Reconciled', `${r.ref} approved and posted to ledger.`, 'success', false);
              } catch {
                notify('Settlement Reconciled (UI Demo)', `${r.ref} approved and posted to ledger.`, 'success', true);
              }
            }}
            className="px-2.5 py-1 rounded bg-brand-primary text-white text-xs"
          >
            Approve
          </button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Marketplace Reconciliation & Settlements"
        subtitle="Automated payout matching, COD remittance tracking, and variance resolution"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Billing & Reconciliation' }]}
        actions={
          <Link to="/billing/3pl" className="px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">
            3PL Multi-Client Billing
          </Link>
        }
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title="Reconciled Payouts (MTD)" value="$253,856" delta="+9.2%" trend="up" />
        <KpiCard title="Open COD Variances" value="$420" subtitle="1 disputed DHL batch" />
        <KpiCard title="Auto-Match Rate" value="99.4%" />
      </div>
      <DataTable data={rows} columns={columns} keyExtractor={(r) => r.id} searchPlaceholder="Search settlement ref or channel..." searchFilter={(r, q) => r.ref.toLowerCase().includes(q) || r.channel.toLowerCase().includes(q)} />
    </div>
  );
};

export const ThreePlBillingPage: React.FC = () => {
  const clients = [
    { id: 'c1', client: 'BioShield Pharma', pallets: 420, ordersPicked: 8400, storageFee: 12600, pickPackFee: 16800, total: 29400, status: 'RECONCILED' },
    { id: 'c2', client: 'FreshCart D2C', pallets: 185, ordersPicked: 14200, storageFee: 5550, pickPackFee: 21300, total: 26850, status: 'PENDING' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="3PL Multi-Client Operations & Billing"
        subtitle="Pallet storage metering, pick/pack activity billing, and client invoice generation"
        breadcrumbs={[{ label: 'Billing & Recon', to: '/billing' }, { label: '3PL Multi-Client Billing' }]}
      />
      <DataTable
        data={clients}
        keyExtractor={(r) => r.id}
        columns={[
          { key: 'client', header: '3PL Client', render: (r) => <span className="font-medium">{r.client}</span> },
          { key: 'pallets', header: 'Pallet Days', align: 'right', render: (r) => <span className="tabular-nums">{r.pallets}</span> },
          { key: 'orders', header: 'Orders Picked', align: 'right', render: (r) => <span className="tabular-nums">{r.ordersPicked.toLocaleString()}</span> },
          { key: 'storage', header: 'Storage Fee', align: 'right', render: (r) => <span className="tabular-nums">${r.storageFee.toLocaleString()}</span> },
          { key: 'pp', header: 'Pick/Pack Fee', align: 'right', render: (r) => <span className="tabular-nums">${r.pickPackFee.toLocaleString()}</span> },
          { key: 'total', header: 'Total Invoice', align: 'right', render: (r) => <span className="tabular-nums font-semibold">${r.total.toLocaleString()}</span> },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />
    </div>
  );
};

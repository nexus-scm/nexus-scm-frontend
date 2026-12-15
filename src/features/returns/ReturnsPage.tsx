import React, { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { MOCK_RETURNS } from '../../mocks/scmData';
import type { ReturnRecord } from '../../types/domain';
import { useApp } from '../../app/AppContext';

export const ReturnsPage: React.FC = () => {
  const { notify } = useApp();
  const [returns, setReturns] = useState<ReturnRecord[]>(MOCK_RETURNS);

  const columns: ColumnDef<ReturnRecord>[] = [
    { key: 'rma', header: 'RMA #', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.rmaNumber}</span> },
    { key: 'ord', header: 'Order #', render: (r) => <span className="font-mono text-xs">{r.orderNumber}</span> },
    { key: 'sku', header: 'SKU', render: (r) => <span className="font-mono text-xs">{r.sku}</span> },
    { key: 'reason', header: 'Return Reason', render: (r) => r.reason },
    { key: 'refund', header: 'Refund', align: 'right', render: (r) => <span className="tabular-nums">${r.refundAmount.toFixed(2)}</span> },
    { key: 'qc', header: 'QC Inspection', render: (r) => <StatusBadge status={r.qcStatus} /> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      align: 'right',
      render: (r) =>
        r.qcStatus === 'PENDING' ? (
          <button
            type="button"
            onClick={() => {
              setReturns((p) => p.map((x) => (x.id === r.id ? { ...x, qcStatus: 'PASSED', status: 'RESTOCKED' } : x)));
              notify('QC Passed & Restocked (UI Demo)', `${r.rmaNumber} restocked into IMS.`, 'success', true);
            }}
            className="px-2.5 py-1 rounded bg-brand-primary text-white text-xs"
          >
            Pass QC & Restock
          </button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Returns & Reverse Logistics (RMA)"
        subtitle="Return authorizations, QC inspection, instant refunds, and inventory restocking"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Returns' }]}
      />
      <DataTable
        data={returns}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search RMA, order, or SKU..."
        searchFilter={(r, q) =>
          r.rmaNumber.toLowerCase().includes(q) ||
          r.orderNumber.toLowerCase().includes(q) ||
          r.sku.toLowerCase().includes(q)
        }
      />
    </div>
  );
};

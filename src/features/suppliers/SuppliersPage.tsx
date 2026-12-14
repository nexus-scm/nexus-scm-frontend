import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { MOCK_SUPPLIERS } from '../../mocks/scmData';
import type { SupplierRecord } from '../../types/domain';
import { useApp } from '../../app/AppContext';
import { supplierApi } from '../../api/services';

export const SuppliersPage: React.FC = () => {
  const { notify } = useApp();
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>(MOCK_SUPPLIERS);
  const [modalOpen, setModalOpen] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [leadTimeDays, setLeadTimeDays] = useState(10);

  useEffect(() => {
    supplierApi.list(0, 50)
      .then((res) => {
        if (res.content?.length) {
          setSuppliers(res.content.map((s) => ({
            id: s.id,
            code: s.code,
            name: s.name,
            category: 'General',
            leadTimeDays: s.leadTimeDays,
            onTimePct: 97.5,
            qualityScore: 98.0,
            activePos: 0,
            status: 'ACTIVE',
          })));
        }
      })
      .catch(() => {});
  }, []);

  const columns: ColumnDef<SupplierRecord>[] = [
    { key: 'code', header: 'Vendor Code', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.code}</span> },
    { key: 'name', header: 'Supplier Name', render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'cat', header: 'Category', render: (r) => r.category },
    { key: 'lt', header: 'Lead Time', render: (r) => <span className="tabular-nums">{r.leadTimeDays} days</span> },
    { key: 'otd', header: 'On-Time SLA', render: (r) => <span className="tabular-nums font-medium">{r.onTimePct}%</span> },
    { key: 'qs', header: 'Quality Score', render: (r) => <span className="tabular-nums">{r.qualityScore}/100</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Suppliers & Vendor Scorecards"
        subtitle="Manage vendor profiles, lead-time SLAs, quality scores, and ASN onboarding"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Suppliers' }]}
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">
            <Plus className="w-4 h-4" /> Add Supplier
          </button>
        }
      />
      <DataTable data={suppliers} columns={columns} keyExtractor={(r) => r.id} searchPlaceholder="Search vendor code or name..." searchFilter={(r, q) => r.code.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)} />

      <Modal open={modalOpen} title="Register New Supplier" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const upperCode = code.toUpperCase();
            setSuppliers((p) => [{ id: `sup-${Date.now()}`, code: upperCode, name, category: 'General', leadTimeDays, onTimePct: 95.0, qualityScore: 98.0, activePos: 0, status: 'ACTIVE' }, ...p]);
            setModalOpen(false);
            try {
              await supplierApi.create({ code: upperCode, name, leadTimeDays });
              notify('Supplier Added', `${name} saved to vendor directory.`, 'success', false);
            } catch {
              notify('Supplier Added (UI Demo)', `${name} added to vendor directory.`, 'success', true);
            }
            setCode('');
            setName('');
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Supplier Code</label>
              <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="SUP-APEX" className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Lead Time (Days)</label>
              <input type="number" min={1} value={leadTimeDays} onChange={(e) => setLeadTimeDays(Number(e.target.value))} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Legal Name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded border border-light-outline-variant text-xs">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium">Save Supplier</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

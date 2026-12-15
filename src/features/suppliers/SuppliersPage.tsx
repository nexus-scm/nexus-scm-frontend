import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import type { SupplierRecord } from '../../types/domain';
import { useApp } from '../../app/AppContext';

export const SuppliersPage: React.FC = () => {
  const { suppliers, addSupplier, notify } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [modalOpen, setModalOpen] = useState(location.pathname === '/suppliers/new');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Hardware & Sensors');
  const [leadTimeDays, setLeadTimeDays] = useState(10);
  const [paymentTerms, setPaymentTerms] = useState('Net 30');

  useEffect(() => {
    if (location.pathname === '/suppliers/new') {
      setModalOpen(true);
    }
  }, [location.pathname]);

  const closeModal = () => {
    setModalOpen(false);
    if (location.pathname === '/suppliers/new') {
      navigate('/suppliers', { replace: true });
    }
  };

  const columns: ColumnDef<SupplierRecord>[] = [
    { key: 'code', header: 'Vendor Code', sortable: true, sortValue: (r) => r.code, render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.code}</span> },
    { key: 'name', header: 'Supplier Name', sortable: true, sortValue: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'cat', header: 'Category', render: (r) => r.category },
    { key: 'terms', header: 'Terms', render: (r) => <span className="text-xs">{r.paymentTerms}</span> },
    { key: 'lt', header: 'Lead Time', align: 'right', render: (r) => <span className="tabular-nums">{r.leadTimeDays} days</span> },
    { key: 'otd', header: 'On-Time SLA', align: 'right', render: (r) => <span className="tabular-nums font-medium">{r.onTimePct}%</span> },
    { key: 'qs', header: 'Quality', align: 'right', render: (r) => <span className="tabular-nums">{r.qualityScore}/100</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Suppliers & Vendor Scorecards"
        subtitle="Manage vendor master records, lead-time SLAs, payment terms, and quality ratings"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Suppliers' }]}
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Add Supplier
          </button>
        }
      />

      <DataTable
        data={suppliers}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search vendor code, name, or category..."
        searchFilter={(r, q) =>
          r.code.toLowerCase().includes(q) ||
          r.name.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q)
        }
      />

      <Modal open={modalOpen} title="Register New Supplier" onClose={closeModal}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await addSupplier({
              code: code.trim().toUpperCase(),
              name: name.trim(),
              category,
              leadTimeDays,
              paymentTerms,
            });
            if (ok) {
              closeModal();
              setCode('');
              setName('');
              notify('Supplier Onboarded', `${name} added to active vendor directory.`, 'success');
            }
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Supplier Code</label>
              <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="SUP-APEX" className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Lead Time (Days)</label>
              <input type="number" min={1} value={leadTimeDays} onChange={(e) => setLeadTimeDays(Number(e.target.value))} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Legal Name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <input required value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Payment Terms</label>
              <select value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
                <option value="Net 15">Net 15</option>
                <option value="Net 30">Net 30</option>
                <option value="Net 45">Net 45</option>
                <option value="Net 60">Net 60</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={closeModal} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">Save Supplier</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

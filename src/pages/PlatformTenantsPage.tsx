import React, { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { platformApi } from '../api/services';
import { extractApiError } from '../api/client';
import type { TenantDto } from '../types/api';
import { EmptyState, ErrorBanner, LoadingState, Modal, StatusBadge } from '../components/ui/Components';

export const PlatformTenantsPage: React.FC = () => {
  const [tenants, setTenants] = useState<TenantDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [planTier, setPlanTier] = useState('ENTERPRISE');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await platformApi.listTenants();
      setTenants(res.content);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await platformApi.createTenant({
        code,
        name,
        planTier,
        enabledModules: ['OMS', 'IMS', 'WMS', 'TMS', 'PROCUREMENT', 'ANALYTICS'],
      });
      setModalOpen(false);
      setCode('');
      setName('');
      await load();
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const toggleStatus = async (t: TenantDto) => {
    try {
      await platformApi.updateTenantStatus(t.id, t.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE');
      await load();
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">Tenant Governance</h1>
          <p className="text-sm text-slate-400 mt-1">Provision new enterprise tenants, manage entitlements, and control lifecycle status</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white"
        >
          <Plus className="w-4 h-4" />
          Provision Tenant
        </button>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {loading ? (
        <LoadingState />
      ) : tenants.length === 0 ? (
        <EmptyState title="No tenants provisioned" subtitle="Create your first SaaS tenant." />
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-950/60 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-5 py-3">Code</th>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Plan</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {tenants.map((t) => (
                <tr key={t.id}>
                  <td className="px-5 py-3 font-mono text-xs text-indigo-300">{t.code}</td>
                  <td className="px-5 py-3 font-medium text-slate-100">{t.name}</td>
                  <td className="px-5 py-3 text-slate-300">{t.planTier}</td>
                  <td className="px-5 py-3"><StatusBadge value={t.status} /></td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => void toggleStatus(t)}
                      className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                    >
                      {t.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title="Provision New Tenant" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Tenant Code (slug)</label>
            <input required pattern="^[a-z0-9-]+$" value={code} onChange={(e) => setCode(e.target.value)} placeholder="global-retail" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Organization Name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Global Retail Corp" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Plan Tier</label>
            <select value={planTier} onChange={(e) => setPlanTier(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm">
              <option value="STARTER">STARTER</option>
              <option value="GROWTH">GROWTH</option>
              <option value="ENTERPRISE">ENTERPRISE</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg bg-slate-800 text-xs">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white">Create Tenant</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

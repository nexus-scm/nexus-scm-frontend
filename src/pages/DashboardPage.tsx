import React, { useEffect, useState } from 'react';
import { AlertTriangle, Boxes, Download, ShoppingCart, Truck, TrendingUp } from 'lucide-react';
import { analyticsApi, platformApi } from '../api/services';
import { extractApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import type { DashboardKpis, TenantDto } from '../types/api';
import { ErrorBanner, LoadingState, StatusBadge } from '../components/ui/Components';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [kpis, setKpis] = useState<DashboardKpis | null>(null);
  const [tenants, setTenants] = useState<TenantDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        if (user?.superAdmin) {
          const res = await platformApi.listTenants(0, 10);
          setTenants(res.content);
        } else {
          const data = await analyticsApi.getDashboard();
          setKpis(data);
        }
      } catch (err) {
        setError(extractApiError(err));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [user]);

  if (loading) return <LoadingState label="Loading Control Tower metrics..." />;

  if (user?.superAdmin) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-white">Platform Super Admin Tower</h1>
          <p className="text-sm text-slate-400 mt-1">Cross-tenant SaaS health, subscriptions, and lifecycle governance</p>
        </div>
        {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800 font-medium text-sm text-slate-200">
            Active SaaS Tenants ({tenants.length})
          </div>
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-950/60 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-5 py-3">Code</th>
                <th className="px-5 py-3">Organization</th>
                <th className="px-5 py-3">Plan</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Modules</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {tenants.map((t) => (
                <tr key={t.id} className="hover:bg-slate-800/30">
                  <td className="px-5 py-3 font-mono text-xs text-indigo-300">{t.code}</td>
                  <td className="px-5 py-3 font-medium text-slate-100">{t.name}</td>
                  <td className="px-5 py-3 text-slate-300">{t.planTier}</td>
                  <td className="px-5 py-3"><StatusBadge value={t.status} /></td>
                  <td className="px-5 py-3 text-xs text-slate-400">{t.enabledModules.length} enabled</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">Supply Chain Control Tower</h1>
          <p className="text-sm text-slate-400 mt-1">Real-time operational KPIs across OMS, IMS, WMS, TMS, and Procurement</p>
        </div>
        <a
          href={analyticsApi.exportOrdersCsvUrl()}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700"
        >
          <Download className="w-4 h-4" />
          Export Orders CSV
        </a>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {kpis && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <KpiCard title="Total Orders" value={kpis.totalOrders.toLocaleString()} sub={`${kpis.pendingOrders} active in pipeline`} icon={<ShoppingCart className="w-5 h-5 text-indigo-400" />} />
          <KpiCard title="Gross Revenue" value={`$${Number(kpis.totalRevenue).toLocaleString()}`} sub={`${kpis.exceptionOrders} order exceptions`} icon={<TrendingUp className="w-5 h-5 text-emerald-400" />} />
          <KpiCard title="Tracked SKUs" value={kpis.totalSkusInStock.toLocaleString()} sub={`${kpis.lowStockSkus} below reorder point`} icon={<Boxes className="w-5 h-5 text-amber-400" />} alert={kpis.lowStockSkus > 0} />
          <KpiCard title="Active Shipments" value={kpis.activeShipments.toLocaleString()} sub={`${kpis.openPurchaseOrders} open purchase orders`} icon={<Truck className="w-5 h-5 text-sky-400" />} />
        </div>
      )}

      {kpis && kpis.exceptionOrders > 0 && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-950/40 border border-amber-500/30 text-amber-200 text-sm">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
          <span>There are <strong>{kpis.exceptionOrders}</strong> orders in EXCEPTION state requiring allocation or fulfillment attention.</span>
        </div>
      )}
    </div>
  );
};

const KpiCard: React.FC<{ title: string; value: string; sub: string; icon: React.ReactNode; alert?: boolean }> = ({
  title,
  value,
  sub,
  icon,
  alert,
}) => (
  <div className={`p-5 rounded-xl bg-slate-900 border ${alert ? 'border-amber-500/40' : 'border-slate-800'} flex items-start justify-between`}>
    <div>
      <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">{title}</div>
      <div className="text-2xl font-semibold text-white mt-2">{value}</div>
      <div className="text-xs text-slate-400 mt-1">{sub}</div>
    </div>
    <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">{icon}</div>
  </div>
);

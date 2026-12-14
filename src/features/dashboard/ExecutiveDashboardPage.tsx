import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Boxes, Download, ShoppingBag, Sparkles, TrendingUp, Truck } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { MOCK_ORDERS, REGIONAL_FULFILLMENT_DATA, REVENUE_TREND_DATA } from '../../mocks/scmData';
import { useApp } from '../../app/AppContext';
import { analyticsApi } from '../../api/services';

export const ExecutiveDashboardPage: React.FC = () => {
  const { activeWorkspace, notify, setInspectorOpen } = useApp();
  const navigate = useNavigate();
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [liveOrdersCount, setLiveOrdersCount] = useState<number | null>(null);

  useEffect(() => {
    analyticsApi.getDashboard()
      .then((kpi) => {
        if (typeof kpi?.totalOrders === 'number') setLiveOrdersCount(kpi.totalOrders);
      })
      .catch(() => {});
  }, [activeWorkspace.id]);

  const wsScale = activeWorkspace.id === 'ws-2' ? 0.42 : activeWorkspace.id === 'ws-3' ? 1.65 : 1;
  const wsSla = activeWorkspace.id === 'ws-2' ? '97.4%' : activeWorkspace.id === 'ws-3' ? '99.3%' : '98.9%';
  const wsChannelNote =
    activeWorkspace.id === 'ws-2'
      ? 'Across 2 D2C channels'
      : activeWorkspace.id === 'ws-3'
      ? 'Across 18 active 3PL clients'
      : 'Across 4 active channels';
  const multiplier = (dateRange === '7d' ? 0.25 : dateRange === '90d' ? 2.8 : 1) * wsScale;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive Supply Chain Control Tower"
        subtitle={`Real-time operational visibility for ${activeWorkspace.name}`}
        breadcrumbs={[{ label: 'Nexus SCM' }, { label: 'Executive Dashboard' }]}
        actions={
          <>
            <select
              aria-label="Date range"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as '7d' | '30d' | '90d')}
              className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-3 py-1.5 text-xs font-medium"
            >
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
            </select>
            <button
              type="button"
              onClick={() => notify('Export Triggered', 'Executive KPI CSV generated locally (UI Demo).', 'success', true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs font-medium hover:bg-light-surface-container-low"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => setInspectorOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Inspect SLA Alerts
            </button>
          </>
        }
      />

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="Gross Order Volume"
          value={`$${(3.12 * multiplier).toFixed(2)}M`}
          delta="+12.4%"
          trend="up"
          subtitle={wsChannelNote}
          icon={<TrendingUp className="w-4 h-4" />}
        />
        <KpiCard
          title="Active Orders in Pipeline"
          value={(liveOrdersCount ?? Math.round(1842 * multiplier)).toLocaleString()}
          delta="+4.1%"
          trend="up"
          subtitle={`Active tenant: ${activeWorkspace.code}`}
          icon={<ShoppingBag className="w-4 h-4" />}
        />
        <KpiCard
          title="Perfect Order SLA"
          value={wsSla}
          delta="+0.5%"
          trend="up"
          subtitle="Target: 98.5% enterprise SLA"
          icon={<Truck className="w-4 h-4" />}
        />
        <KpiCard
          title="Low-Stock Exceptions"
          value="18 SKUs"
          delta="-3 vs yesterday"
          trend="down"
          subtitle="Auto-PO drafts ready"
          icon={<Boxes className="w-4 h-4" />}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-headline text-sm font-semibold">Revenue & AI Forecast Trajectory ($M)</h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Actual monthly GMV vs AI demand baseline
              </p>
            </div>
            <StatusBadge status="HEALTHY" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={REVENUE_TREND_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DADCE0" opacity={0.3} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="revenue" stroke="#1A73E8" fill="#1A73E8" fillOpacity={0.18} name="Actual ($M)" />
                <Area type="monotone" dataKey="forecast" stroke="#34A853" fill="#34A853" fillOpacity={0.1} name="Forecast ($M)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5">
          <h2 className="font-headline text-sm font-semibold">Regional Fulfillment Volume</h2>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-4">
            Orders dispatched by fulfillment region
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={REGIONAL_FULFILLMENT_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DADCE0" opacity={0.3} />
                <XAxis dataKey="region" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="orders" fill="#4285F4" radius={[4, 4, 0, 0]} name="Orders" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Priority Orders & AI Insight */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-headline text-sm font-semibold">Priority Fulfillment Queue</h2>
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="text-xs font-medium text-brand-primary dark:text-dark-primary hover:underline"
            >
              View all orders →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="text-[11px] uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant border-b border-light-outline-variant dark:border-dark-outline-variant">
                <tr>
                  <th className="py-2 pr-3">Order ID</th>
                  <th className="py-2 pr-3">Customer</th>
                  <th className="py-2 pr-3">Node</th>
                  <th className="py-2 pr-3">Amount</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {MOCK_ORDERS.slice(0, 4).map((o) => (
                  <tr key={o.id}>
                    <td className="py-2.5 pr-3 font-mono text-xs text-brand-primary dark:text-dark-primary">{o.orderNumber}</td>
                    <td className="py-2.5 pr-3">{o.customer}</td>
                    <td className="py-2.5 pr-3 text-xs text-light-on-surface-variant">{o.warehouse}</td>
                    <td className="py-2.5 pr-3 tabular-nums font-medium">${o.totalAmount.toLocaleString()}</td>
                    <td className="py-2.5"><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-4 h-4" />
              <span className="font-headline text-sm font-semibold">AI Operational Insight</span>
            </div>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              Order <span className="font-mono text-light-on-surface dark:text-dark-on-surface">ORD-2026-88414</span> ($58,400) is blocked in{' '}
              <strong>Newark FC-02</strong> due to a 12-unit shortage of <span className="font-mono">NX-MED-900</span>. Chicago Hub-01 has 24 unreserved units available.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                notify('Transfer Simulated', 'Stock transfer draft TRF-4092 created from Chicago Hub-01 → Newark FC-02.', 'success', true);
              }}
              className="w-full py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary"
            >
              Approve Stock Rebalance
            </button>
            <button
              type="button"
              onClick={() => navigate('/copilot')}
              className="w-full py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low"
            >
              Investigate in AI Copilot
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

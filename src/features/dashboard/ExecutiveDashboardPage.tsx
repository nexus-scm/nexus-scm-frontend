import React, { useEffect, useMemo, useState } from 'react';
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
import { AlertTriangle, Boxes, CheckCircle2, Download, ShoppingBag, Sparkles, TrendingUp, Truck } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../app/AppContext';
import { dashboardApi } from '../../api/services';
import type { DashboardSummaryResponse } from '../../types/api';
import { useTheme } from '../../theme/ThemeContext';

export const ExecutiveDashboardPage: React.FC = () => {
  const {
    activeWorkspace,
    notify,
    notifyApiError,
    setInspectorOpen,
    orders,
    inventory,
    shipments,
    warehouses,
    refreshWorkspaceData,
  } = useApp();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [rebalancing, setRebalancing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    dashboardApi
      .getSummary(dateRange)
      .then((res) => {
        if (!cancelled) setSummary(res);
      })
      .catch(() => {
        if (!cancelled) setSummary(null);
      });
    return () => {
      cancelled = true;
    };
  }, [dateRange, orders.length, inventory.length]);

  const liveMetrics = useMemo(() => {
    const activeOrdersCount =
      summary?.activeOrdersCount ?? orders.filter((o) => !['DELIVERED', 'CANCELLED'].includes(o.status)).length;
    const exceptionCount = summary?.exceptionCount ?? orders.filter((o) => o.status === 'EXCEPTION').length;
    const lowStockCount = summary?.lowStockCount ?? inventory.filter((i) => i.status !== 'IN_STOCK').length;
    const ndrCount = summary?.ndrCount ?? shipments.filter((s) => s.status === 'NDR').length;
    const totalGmv =
      summary?.totalGmv ??
      orders.reduce((acc, o) => acc + (o.totalAmount || 0), 0) / 1_000_000;
    const perfectSla =
      summary?.perfectSla ?? Math.max(90.0, 99.4 - exceptionCount * 0.4 - ndrCount * 0.3);
    return { activeOrdersCount, exceptionCount, lowStockCount, ndrCount, totalGmv, perfectSla };
  }, [summary, orders, inventory, shipments]);

  const revenueTrendData = useMemo(() => {
    if (summary?.revenueTrend && summary.revenueTrend.length > 0) {
      return summary.revenueTrend;
    }
    const base = Math.max(0.1, liveMetrics.totalGmv);
    return [
      { month: 'Current', revenue: Number(base.toFixed(2)), forecast: Number((base * 1.06).toFixed(2)) },
    ];
  }, [summary, liveMetrics.totalGmv]);

  const regionalFulfillmentData = useMemo(() => {
    if (summary?.regionalFulfillment && summary.regionalFulfillment.length > 0) {
      return summary.regionalFulfillment;
    }
    const byWh = new Map<string, number>();
    orders.forEach((o) => {
      byWh.set(o.warehouse, (byWh.get(o.warehouse) ?? 0) + 1);
    });
    return Array.from(byWh.entries()).map(([region, count]) => ({ region, orders: count }));
  }, [summary, orders]);

  const blockedOrder = useMemo(
    () => orders.find((o) => o.status === 'EXCEPTION'),
    [orders]
  );

  const tooltipStyle =
    theme === 'dark'
      ? { backgroundColor: '#1E293B', border: '1px solid #2D3B50', color: '#F1F5F9', borderRadius: 8, fontSize: 12 }
      : { backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', color: '#0F172A', borderRadius: 8, fontSize: 12 };

  const handleRebalance = async () => {
    setRebalancing(true);
    try {
      const res = await dashboardApi.rebalanceExceptions();
      await refreshWorkspaceData();
      const refreshedSummary = await dashboardApi.getSummary(dateRange).catch(() => null);
      if (refreshedSummary) setSummary(refreshedSummary);
      notify(
        'Stock Rebalanced & Exceptions Cleared',
        res?.message || `Rebalanced inter-DC stock for ${res?.rebalancedCount ?? 1} exception order(s).`,
        'success'
      );
    } catch (err) {
      notifyApiError(err, 'Rebalance Failed');
    } finally {
      setRebalancing(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive Supply Chain Control Tower"
        subtitle={`Real-time omnichannel visibility for ${activeWorkspace.name}`}
        breadcrumbs={[{ label: 'Nexus SCM' }, { label: 'Control Tower' }]}
        actions={
          <>
            <select
              aria-label="Date range"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as '7d' | '30d' | '90d')}
              className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-3 py-1.5 text-xs font-medium whitespace-nowrap"
            >
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
            </select>
            <button
              type="button"
              onClick={async () => {
                try {
                  await dashboardApi.exportCsv(dateRange);
                  notify('CSV Exported', `Downloaded Control Tower report (${dateRange}).`, 'success');
                } catch (err) {
                  notifyApiError(err, 'CSV Export Failed');
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => setInspectorOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Live Alerts ({liveMetrics.exceptionCount + liveMetrics.ndrCount})
            </button>
          </>
        }
      />

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="Gross Order Volume"
          value={liveMetrics.totalGmv >= 1 ? `$${liveMetrics.totalGmv.toFixed(2)}M` : `$${(liveMetrics.totalGmv * 1000).toFixed(1)}K`}
          delta={dateRange.toUpperCase()}
          trend="up"
          subtitle={`Across ${activeWorkspace.plan} channels`}
          icon={<TrendingUp className="w-4 h-4" />}
        />
        <KpiCard
          title="Active Pipeline Orders"
          value={String(liveMetrics.activeOrdersCount)}
          delta={liveMetrics.exceptionCount > 0 ? `${liveMetrics.exceptionCount} exceptions` : '0 exceptions'}
          trend={liveMetrics.exceptionCount > 0 ? 'down' : 'up'}
          subtitle={`${orders.length} total tracked orders`}
          icon={<ShoppingBag className="w-4 h-4" />}
        />
        <KpiCard
          title="Perfect Order SLA"
          value={`${liveMetrics.perfectSla.toFixed(1)}%`}
          delta={liveMetrics.ndrCount === 0 ? 'On Target' : `${liveMetrics.ndrCount} NDR`}
          trend={liveMetrics.ndrCount === 0 ? 'up' : 'down'}
          subtitle={`${liveMetrics.ndrCount} active carrier NDRs`}
          icon={<Truck className="w-4 h-4" />}
        />
        <KpiCard
          title="Low / Out-of-Stock SKUs"
          value={`${liveMetrics.lowStockCount} SKUs`}
          delta={`${warehouses.length} nodes monitored`}
          trend={liveMetrics.lowStockCount > 2 ? 'down' : 'neutral'}
          subtitle="Click Inventory to replenish"
          icon={<Boxes className="w-4 h-4" />}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-headline text-sm font-semibold">Revenue &amp; Demand Forecast Trajectory ($M)</h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Live GMV vs forecast baseline ({dateRange})
              </p>
            </div>
            <StatusBadge status="HEALTHY" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.25} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="revenue" stroke="#1A73E8" fill="#1A73E8" fillOpacity={0.16} name="Actual ($M)" />
                <Area type="monotone" dataKey="forecast" stroke="#16A34A" fill="#16A34A" fillOpacity={0.08} name="Forecast ($M)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5">
          <h2 className="font-headline text-sm font-semibold">Regional Fulfillment Volume</h2>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-4">
            Orders dispatched by fulfillment node
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regionalFulfillmentData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.25} />
                <XAxis dataKey="region" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="orders" fill="#1A73E8" radius={[4, 4, 0, 0]} name="Orders" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Priority Orders & Actionable Operational Insight */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-headline text-sm font-semibold">Live Fulfillment Queue</h2>
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="text-xs font-medium text-brand-primary dark:text-dark-primary hover:underline whitespace-nowrap"
            >
              Manage all orders →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant border-b border-light-outline-variant dark:border-dark-outline-variant">
                <tr>
                  <th className="py-2 pr-3">Order ID</th>
                  <th className="py-2 pr-3">Customer</th>
                  <th className="py-2 pr-3">Node</th>
                  <th className="py-2 pr-3 text-right">Amount</th>
                  <th className="py-2 pl-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {orders.slice(0, 5).map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => navigate('/orders')}
                    className="cursor-pointer hover:bg-light-surface-container-low/70 dark:hover:bg-dark-surface-container-high/50"
                  >
                    <td className="py-2.5 pr-3 font-mono text-xs text-brand-primary dark:text-dark-primary whitespace-nowrap">
                      {o.orderNumber}
                    </td>
                    <td className="py-2.5 pr-3 font-medium">{o.customer}</td>
                    <td className="py-2.5 pr-3 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                      {o.warehouse}
                    </td>
                    <td className="py-2.5 pr-3 tabular-nums font-medium text-right whitespace-nowrap">
                      ${o.totalAmount.toLocaleString()}
                    </td>
                    <td className="py-2.5 pl-3">
                      <StatusBadge status={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5 flex flex-col justify-between gap-4">
          {blockedOrder ? (
            <>
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-[#9A5500] dark:text-amber-400">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span className="font-headline text-sm font-semibold">DOM Stock Rebalance Opportunity</span>
                </div>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  Order <span className="font-mono text-light-on-surface dark:text-dark-on-surface">{blockedOrder.orderNumber}</span> ($
                  {blockedOrder.totalAmount.toLocaleString()}) is blocked in <strong>{blockedOrder.warehouse}</strong>.{' '}
                  {blockedOrder.exceptionReason}
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={rebalancing}
                  onClick={handleRebalance}
                  className="w-full py-2 px-4 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-50"
                >
                  {rebalancing ? 'Rebalancing Stock...' : 'Execute Inter-DC Stock Rebalance'}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/copilot')}
                  className="w-full py-2 px-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
                >
                  Investigate in Ops Copilot
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-[#137333] dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="font-headline text-sm font-semibold">Fulfillment Network Balanced</span>
                </div>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  All high-priority sales orders are cleanly allocated across your active fulfillment nodes with zero stockout blocks.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/warehouses/waves')}
                  className="w-full py-2 px-4 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary"
                >
                  Plan Next Picking Wave
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/integrations')}
                  className="w-full py-2 px-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
                >
                  Inspect Live Event Stream
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDown, ArrowUp, Maximize2, Plus, ShoppingCart, Sparkles } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../app/AppContext';
import { useTheme } from '../../theme/ThemeContext';
import { analyticsApi, dashboardApi } from '../../api/services';
import type { DashboardSummaryResponse, DashboardWidgetConfig, ForecastPoint, ForecastResponse } from '../../types/api';

type ForecastHorizon = '4w' | '6w' | '12w';

const HORIZON_LABELS: Record<ForecastHorizon, string> = {
  '4w': '4 Weeks',
  '6w': '6 Weeks',
  '12w': '12 Weeks',
};

export const AnalyticsForecastPage: React.FC = () => {
  const { inventory, refreshWorkspaceData, notify, notifyApiError } = useApp();
  const { theme } = useTheme();
  const [horizon, setHorizon] = useState<ForecastHorizon>('6w');
  const [upliftPct, setUpliftPct] = useState<number>(0);
  const [forecast, setForecast] = useState<ForecastResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [drafting, setDrafting] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    analyticsApi
      .getForecast(horizon, upliftPct)
      .then((res) => {
        if (active) setForecast(res);
      })
      .catch((err) => {
        if (active) notifyApiError(err, 'Forecast Fetch Failed');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [horizon, upliftPct, notifyApiError]);

  const visibleSeries: ForecastPoint[] = useMemo(() => {
    return forecast?.series ?? forecast?.points ?? [];
  }, [forecast]);

  const lowStockItems = useMemo(() => {
    if (forecast?.atRiskSkus && forecast.atRiskSkus.length > 0) {
      return forecast.atRiskSkus.map((item, idx) => ({
        id: item.id ?? `${item.sku}-${idx}`,
        sku: item.sku,
        name: item.name ?? item.sku,
        warehouse: item.warehouse,
        available: item.available,
        reorderPoint: item.reorderPoint,
        status: item.status ?? (item.available <= 0 ? 'STOCKOUT' : 'LOW_STOCK'),
      }));
    }
    return inventory
      .filter((i) => i.status !== 'IN_STOCK')
      .map((i) => ({
        id: i.id,
        sku: i.sku,
        name: i.name,
        warehouse: i.warehouse,
        available: i.available,
        reorderPoint: i.reorderPoint,
        status: i.status,
      }));
  }, [forecast, inventory]);

  const peakPoint = useMemo(() => {
    if (visibleSeries.length === 0) return null;
    return visibleSeries.reduce((max, pt) => (pt.predicted > max.predicted ? pt : max), visibleSeries[0]);
  }, [visibleSeries]);

  const accuracyDisplay = useMemo(() => {
    if (forecast?.accuracyPct != null) return `${forecast.accuracyPct.toFixed(1)}%`;
    if (forecast?.mapePct != null) return `${(100 - forecast.mapePct).toFixed(1)}%`;
    return loading ? 'Loading...' : '—';
  }, [forecast, loading]);

  const tooltipStyle =
    theme === 'dark'
      ? { backgroundColor: '#1E293B', border: '1px solid #2D3B50', color: '#F1F5F9', borderRadius: 8, fontSize: 12 }
      : { backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', color: '#0F172A', borderRadius: 8, fontSize: 12 };

  const handleAutoDraftPos = async () => {
    if (lowStockItems.length === 0 || drafting) {
      if (lowStockItems.length === 0) {
        notify('Inventory Healthy', 'No SKUs currently below safety reorder threshold.', 'info');
      }
      return;
    }
    setDrafting(true);
    try {
      const res = await analyticsApi.autoDraftPos();
      await refreshWorkspaceData();
      const count = res?.draftedCount ?? res?.purchaseOrders?.length ?? lowStockItems.length;
      notify('Replenishment POs Drafted', `Created ${count} draft PO(s) in Procurement.`, 'success');
    } catch (err) {
      notifyApiError(err, 'Auto-Draft POs Failed');
    } finally {
      setDrafting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Demand Forecasting & Replenishment Analytics"
        subtitle="Multi-horizon SKU demand projections, promotional uplift modeling, and automated PO drafting"
        breadcrumbs={[{ label: 'Intelligence' }, { label: 'Demand Forecast' }]}
        actions={
          <>
            <select
              aria-label="Forecast horizon"
              value={horizon}
              onChange={(e) => setHorizon(e.target.value as ForecastHorizon)}
              className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-3 py-1.5 text-xs font-medium"
            >
              <option value="4w">4 Weeks</option>
              <option value="6w">6 Weeks</option>
              <option value="12w">12 Weeks</option>
            </select>
            <button
              type="button"
              onClick={() => {
                const nextUplift = upliftPct === 0 ? 8 : 0;
                setUpliftPct(nextUplift);
                notify(
                  'Forecast Recalculated',
                  `Applied ${nextUplift > 0 ? `+${nextUplift}% peak season uplift` : 'baseline model'} across ${HORIZON_LABELS[horizon]}.`,
                  'info'
                );
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" /> {upliftPct === 0 ? 'Simulate Peak (+8%)' : 'Reset Baseline'}
            </button>
            <Link to="/analytics/builder" className="px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap">
              Dashboard Builder
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title="Forecast Accuracy (MAPE)" value={accuracyDisplay} delta={upliftPct > 0 ? `+${upliftPct}% uplift` : 'Baseline'} trend="up" />
        <KpiCard
          title="Projected Peak Demand"
          value={peakPoint ? `${peakPoint.predicted.toLocaleString()} u` : loading ? 'Loading...' : '—'}
          subtitle={peakPoint ? `${peakPoint.week} (${HORIZON_LABELS[horizon]} window)` : HORIZON_LABELS[horizon]}
        />
        <KpiCard title="Recommended Reorders" value={`${lowStockItems.length} SKUs`} subtitle="Live safety-stock breaches" />
      </div>

      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-headline text-sm font-semibold">Demand Projection ({HORIZON_LABELS[horizon]})</h2>
          <StatusBadge status={loading ? 'PENDING' : 'HEALTHY'} />
        </div>
        <div className="h-72">
          {visibleSeries.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-light-on-surface-variant">
              {loading ? 'Loading live demand projection...' : 'No forecast series returned for this horizon.'}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={visibleSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.25} />
                <XAxis dataKey="week" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="actual" stroke="#1A73E8" strokeWidth={2} name="Actual Units" />
                <Line type="monotone" dataKey="predicted" stroke="#16A34A" strokeDasharray="5 5" strokeWidth={2} name="Projected Demand" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Actionable Replenishment Recommendations */}
      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-headline text-sm font-semibold">Safety-Stock Replenishment Queue</h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              SKUs currently below reorder point across fulfillment nodes
            </p>
          </div>
          <button
            type="button"
            disabled={lowStockItems.length === 0 || drafting}
            onClick={handleAutoDraftPos}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-40 whitespace-nowrap"
          >
            <ShoppingCart className="w-3.5 h-3.5" /> {drafting ? 'Drafting...' : `Auto-Draft All POs (${lowStockItems.length})`}
          </button>
        </div>

        {lowStockItems.length === 0 ? (
          <p className="text-xs text-light-on-surface-variant py-2">All monitored SKUs are above safety stock levels.</p>
        ) : (
          <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant border-t border-light-outline-variant dark:border-dark-outline-variant">
            {lowStockItems.map((item) => (
              <div key={item.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-mono font-medium text-brand-primary dark:text-dark-primary">{item.sku}</span>
                  <span className="mx-2 font-medium">{item.name}</span>
                  <span className="text-light-on-surface-variant">· {item.warehouse}</span>
                </div>
                <div className="flex items-center gap-4 tabular-nums">
                  <span>
                    Avail: <strong>{item.available}</strong> / ROP {item.reorderPoint}
                  </span>
                  <StatusBadge status={item.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const DEFAULT_WIDGETS: DashboardWidgetConfig[] = [
  { id: 'sla', title: 'Order SLA Compliance Trend (%)', wide: false, enabled: true },
  { id: 'pick', title: 'Warehouse Pick Throughput (Units/Hr)', wide: false, enabled: true },
  { id: 'gmv', title: 'Regional Fulfillment Volume', wide: true, enabled: true },
  { id: 'carrier', title: 'Live Carrier Cost & Shipment Mix', wide: false, enabled: true },
];

export const DashboardBuilderPage: React.FC = () => {
  const { warehouses, shipments, notify, notifyApiError } = useApp();
  const { theme } = useTheme();
  const [widgets, setWidgets] = useState<DashboardWidgetConfig[]>(DEFAULT_WIDGETS);
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    analyticsApi
      .getDashboardLayout()
      .then((res) => {
        if (!active || !res) return;
        const list = Array.isArray(res) ? res : res.widgets;
        if (Array.isArray(list) && list.length > 0) {
          setWidgets(list);
        }
      })
      .catch(() => {
        // Keep default layout if user has not saved a custom one yet
      });

    dashboardApi
      .getSummary('30d')
      .then((res) => {
        if (active) setSummary(res);
      })
      .catch(() => {
        // Optional chart hydration
      });

    return () => {
      active = false;
    };
  }, []);

  const slaSeries = useMemo(() => {
    return summary?.revenueTrend ?? summary?.revenueVsForecastSeries ?? [];
  }, [summary]);

  const regionalSeries = useMemo(() => {
    return summary?.regionalFulfillment ?? summary?.regionalFulfillmentBreakdown ?? [];
  }, [summary]);

  const tooltipStyle =
    theme === 'dark'
      ? { backgroundColor: '#1E293B', border: '1px solid #2D3B50', color: '#F1F5F9', borderRadius: 8, fontSize: 12 }
      : { backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', color: '#0F172A', borderRadius: 8, fontSize: 12 };

  const toggleWidget = (id: DashboardWidgetConfig['id']) => {
    setWidgets((prev) => prev.map((w) => (w.id === id ? { ...w, enabled: !w.enabled } : w)));
  };

  const toggleSpan = (id: DashboardWidgetConfig['id']) => {
    setWidgets((prev) => prev.map((w) => (w.id === id ? { ...w, wide: !w.wide } : w)));
  };

  const moveWidget = (index: number, dir: -1 | 1) => {
    setWidgets((prev) => {
      const next = [...prev];
      const targetIdx = index + dir;
      if (targetIdx < 0 || targetIdx >= next.length) return prev;
      [next[index], next[targetIdx]] = [next[targetIdx], next[index]];
      return next;
    });
  };

  const saveLayout = async () => {
    setSaving(true);
    try {
      const ordered = widgets.map((w, idx) => ({ ...w, order: idx }));
      await analyticsApi.saveDashboardLayout(ordered);
      setWidgets(ordered);
      notify('Dashboard Layout Saved', 'Custom executive widget arrangement persisted to backend.', 'success');
    } catch (err) {
      notifyApiError(err, 'Save Layout Failed');
    } finally {
      setSaving(false);
    }
  };

  const renderWidgetChart = (id: DashboardWidgetConfig['id']) => {
    if (id === 'sla') {
      if (slaSeries.length === 0) {
        return <div className="h-full flex items-center justify-center text-xs text-light-on-surface-variant">No SLA trend telemetry available.</div>;
      }
      return (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={slaSeries}>
            <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.25} />
            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
            <YAxis domain={[90, 100]} tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Area type="monotone" dataKey="slaPct" stroke="#16A34A" fill="#16A34A" fillOpacity={0.16} name="On-Time SLA %" />
          </AreaChart>
        </ResponsiveContainer>
      );
    }
    if (id === 'pick') {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={warehouses}>
            <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.25} />
            <XAxis dataKey="code" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Bar dataKey="pickRatePerHr" fill="#1A73E8" radius={[4, 4, 0, 0]} name="Picks / Hr" />
          </BarChart>
        </ResponsiveContainer>
      );
    }
    if (id === 'gmv') {
      if (regionalSeries.length === 0) {
        return <div className="h-full flex items-center justify-center text-xs text-light-on-surface-variant">No regional fulfillment telemetry available.</div>;
      }
      return (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={regionalSeries}>
            <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.25} />
            <XAxis dataKey="region" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Bar dataKey="orders" fill="#1A73E8" radius={[4, 4, 0, 0]} name="Dispatched Orders" />
          </BarChart>
        </ResponsiveContainer>
      );
    }
    return (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={shipments.map((s) => ({ name: s.awb.slice(0, 7), cost: s.cost }))}>
          <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.25} />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="cost" fill="#D97706" radius={[4, 4, 0, 0]} name="Freight ($)" />
        </BarChart>
      </ResponsiveContainer>
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Custom Dashboard Builder"
        subtitle="Toggle, resize, reorder, and persist live operational telemetry widgets"
        breadcrumbs={[{ label: 'Analytics', to: '/analytics' }, { label: 'Dashboard Builder' }]}
        actions={
          <button
            type="button"
            disabled={saving}
            onClick={saveLayout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-40 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Layout'}
          </button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {widgets.map((w) => (
          <button
            key={w.id}
            type="button"
            onClick={() => toggleWidget(w.id)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium border ${
              w.enabled
                ? 'bg-light-primary-container border-brand-primary text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container'
                : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant'
            }`}
          >
            {w.enabled ? '✓ ' : '+ '}
            {w.title}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {widgets.map((w, idx) =>
          w.enabled ? (
            <div
              key={w.id}
              className={`${w.wide ? 'md:col-span-2' : 'md:col-span-1'} bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5`}
            >
              <div className="flex items-center justify-between gap-2 mb-4">
                <h3 className="font-headline text-sm font-semibold">{w.title}</h3>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveWidget(idx, -1)}
                    aria-label="Move widget up"
                    className="p-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant hover:text-light-on-surface"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveWidget(idx, 1)}
                    aria-label="Move widget down"
                    className="p-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant hover:text-light-on-surface"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSpan(w.id)}
                    aria-label="Toggle widget width"
                    title="Toggle 1-col / 2-col span"
                    className="p-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant hover:text-light-on-surface"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="h-56">{renderWidgetChart(w.id)}</div>
            </div>
          ) : null
        )}
      </div>
    </div>
  );
};

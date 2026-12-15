import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Plus, Sparkles } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../app/AppContext';
import { useTheme } from '../../theme/ThemeContext';

const FORECAST_SERIES_12W = [
  { week: 'W1', actual: 4200, predicted: 4150 },
  { week: 'W2', actual: 4650, predicted: 4580 },
  { week: 'W3', actual: 5100, predicted: 5180 },
  { week: 'W4', actual: null, predicted: 5620 },
  { week: 'W5', actual: null, predicted: 5940 },
  { week: 'W6', actual: null, predicted: 6210 },
  { week: 'W7', actual: null, predicted: 6490 },
  { week: 'W8', actual: null, predicted: 6320 },
  { week: 'W9', actual: null, predicted: 6780 },
  { week: 'W10', actual: null, predicted: 7050 },
  { week: 'W11', actual: null, predicted: 7340 },
  { week: 'W12', actual: null, predicted: 7580 },
];

export const AnalyticsForecastPage: React.FC = () => {
  const { notify } = useApp();
  const { theme } = useTheme();
  const [horizon, setHorizon] = useState<'4 Weeks' | '6 Weeks' | '12 Weeks'>('6 Weeks');

  const visibleSeries = useMemo(() => {
    const weeks = horizon === '4 Weeks' ? 4 : horizon === '12 Weeks' ? 12 : 6;
    return FORECAST_SERIES_12W.slice(0, weeks);
  }, [horizon]);

  const peakPoint = useMemo(() => {
    return visibleSeries.reduce((max, pt) => (pt.predicted > max.predicted ? pt : max), visibleSeries[0]);
  }, [visibleSeries]);

  const tooltipStyle =
    theme === 'dark'
      ? { backgroundColor: '#292A2D', border: '1px solid #3C4043', color: '#E8EAED', borderRadius: 8, fontSize: 12 }
      : { backgroundColor: '#FFFFFF', border: '1px solid #DADCE0', color: '#202124', borderRadius: 8, fontSize: 12 };

  return (
    <div className="space-y-5">
      <PageHeader
        title="AI Demand Forecasting & Analytics"
        subtitle="SKU-level demand projections, safety-stock recommendations, and forecast accuracy"
        breadcrumbs={[{ label: 'Intelligence' }, { label: 'Analytics & Forecast' }]}
        actions={
          <>
            <select
              value={horizon}
              onChange={(e) => setHorizon(e.target.value as '4 Weeks' | '6 Weeks' | '12 Weeks')}
              className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-3 py-1.5 text-xs"
            >
              <option value="4 Weeks">4 Weeks</option>
              <option value="6 Weeks">6 Weeks</option>
              <option value="12 Weeks">12 Weeks</option>
            </select>
            <button
              type="button"
              onClick={() => notify('Forecast Simulated', `Refreshed ${horizon} baseline using historical mock series.`, 'info', true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-brand-primary text-white text-xs font-medium"
            >
              <Sparkles className="w-3.5 h-3.5" /> Run AI Forecast
            </button>
            <Link to="/analytics/builder" className="px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium">
              Dashboard Builder
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title="Forecast Accuracy (MAPE)" value="94.6%" delta="+1.2%" trend="up" />
        <KpiCard title="Projected Peak Demand" value={`${peakPoint.predicted.toLocaleString()} u`} subtitle={`${peakPoint.week} (Cold-Chain SKUs)`} />
        <KpiCard title="Recommended Reorders" value="18 SKUs" subtitle="Auto-drafted in Procurement" />
      </div>

      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-headline text-sm font-semibold">Demand Projection ({horizon})</h2>
          <StatusBadge status="HEALTHY" />
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={visibleSeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="#DADCE0" opacity={0.3} />
              <XAxis dataKey="week" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="actual" stroke="#1A73E8" strokeWidth={2} name="Actual Units" />
              <Line type="monotone" dataKey="predicted" stroke="#34A853" strokeDasharray="5 5" strokeWidth={2} name="AI Forecast" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export const DashboardBuilderPage: React.FC = () => {
  const { notify } = useApp();
  const [widgets, setWidgets] = useState([
    { id: 'w1', title: 'Order SLA Compliance', span: 'col-span-1', enabled: true },
    { id: 'w2', title: 'Warehouse Pick Throughput', span: 'col-span-1', enabled: true },
    { id: 'w3', title: 'Regional GMV Breakdown', span: 'col-span-2', enabled: true },
    { id: 'w4', title: 'Carrier NDR Exception Rate', span: 'col-span-1', enabled: false },
  ]);

  const toggleWidget = (id: string) => {
    setWidgets((prev) => prev.map((w) => (w.id === id ? { ...w, enabled: !w.enabled } : w)));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Custom Dashboard Builder"
        subtitle="Configure, toggle, and save custom executive & operational KPI widgets"
        breadcrumbs={[{ label: 'Analytics', to: '/analytics' }, { label: 'Dashboard Builder' }]}
        actions={
          <button
            type="button"
            onClick={() => notify('Layout Saved (UI Demo)', 'Custom widget layout persisted in session.', 'success', true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium"
          >
            <Plus className="w-4 h-4" /> Save Layout
          </button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {widgets.map((w) => (
          <button
            key={w.id}
            type="button"
            onClick={() => toggleWidget(w.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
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
        {widgets
          .filter((w) => w.enabled)
          .map((w) => (
            <div key={w.id} className={`${w.span} bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5`}>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-headline text-sm font-semibold">{w.title}</h3>
                <span className="font-mono text-[11px] text-light-on-surface-variant">Live Widget</span>
              </div>
              <div className="h-28 rounded bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-center text-xs text-light-on-surface-variant">
                Interactive visualization container for {w.title}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
};

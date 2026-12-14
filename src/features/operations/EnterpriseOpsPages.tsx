import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  CheckCircle2,
  GitFork,
  Layers,
  MapPin,
  PackageCheck,
  Plus,
  Truck,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { useApp } from '../../app/AppContext';
import { omsIntelligenceApi, supplierAsnApi } from '../../api/services';

/* -------------------------------------------------------------------------- */
/* 1. Organization & Master Data Hierarchy                                    */
/* -------------------------------------------------------------------------- */

interface OrgNode {
  id: string;
  name: string;
  code: string;
  type: 'LEGAL_ENTITY' | 'BUSINESS_UNIT' | 'WAREHOUSE' | 'STORE';
  regionCurrency: string;
  parentCode: string;
  address: string;
  timezone: string;
  status: 'ACTIVE' | 'INACTIVE';
}

const INITIAL_ORG_NODES: OrgNode[] = [
  { id: 'org-1', name: 'Nexus North America Corp', code: 'LE-US-01', type: 'LEGAL_ENTITY', regionCurrency: 'US-East · USD', parentCode: 'ROOT', address: '1200 Hudson St, Jersey City, NJ', timezone: 'America/New_York', status: 'ACTIVE' },
  { id: 'org-2', name: 'North America Retail & D2C', code: 'BU-NAD2C', type: 'BUSINESS_UNIT', regionCurrency: 'US-All · USD', parentCode: 'LE-US-01', address: 'Jersey City HQ', timezone: 'America/New_York', status: 'ACTIVE' },
  { id: 'org-3', name: 'Newark Fulfillment Center', code: 'WH-NJ-01', type: 'WAREHOUSE', regionCurrency: 'US-East · USD', parentCode: 'BU-NAD2C', address: '480 Port Newark Rd, Newark, NJ', timezone: 'America/New_York', status: 'ACTIVE' },
  { id: 'org-4', name: 'Reno West Coast Hub', code: 'WH-NV-02', type: 'WAREHOUSE', regionCurrency: 'US-West · USD', parentCode: 'BU-NAD2C', address: '9100 Tahoe-Reno Pkwy, Sparks, NV', timezone: 'America/Los_Angeles', status: 'ACTIVE' },
  { id: 'org-5', name: 'SoHo Flagship Store', code: 'STR-NYC-01', type: 'STORE', regionCurrency: 'US-East · USD', parentCode: 'BU-NAD2C', address: '512 Broadway, New York, NY', timezone: 'America/New_York', status: 'ACTIVE' },
  { id: 'org-6', name: 'Nexus Europe GmbH', code: 'LE-EU-01', type: 'LEGAL_ENTITY', regionCurrency: 'EU-Central · EUR', parentCode: 'ROOT', address: 'Frankfurter Allee 73, Berlin', timezone: 'Europe/Berlin', status: 'ACTIVE' },
];

export const OrganizationHierarchyPage: React.FC = () => {
  const { notify } = useApp();
  const [nodes, setNodes] = useState<OrgNode[]>(INITIAL_ORG_NODES);
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>('org-3');
  const [modalOpen, setModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newType, setNewType] = useState<OrgNode['type']>('WAREHOUSE');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return nodes.filter((n) => {
      if (typeFilter !== 'ALL' && n.type !== typeFilter) return false;
      if (!q) return true;
      return n.name.toLowerCase().includes(q) || n.code.toLowerCase().includes(q);
    });
  }, [nodes, typeFilter, query]);

  const selected = nodes.find((n) => n.id === selectedId) ?? filtered[0] ?? nodes[0];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Organization & Master Data Hierarchy"
        subtitle="Tenant legal entities, business units, warehouses, stores, and regional currency governance"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Organization Hierarchy' }]}
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium"
          >
            <Plus className="w-4 h-4" /> Add Org Node
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard title="Legal Entities" value={String(nodes.filter((n) => n.type === 'LEGAL_ENTITY').length)} icon={<Building2 className="w-4 h-4" />} />
        <KpiCard title="Business Units" value={String(nodes.filter((n) => n.type === 'BUSINESS_UNIT').length)} icon={<Layers className="w-4 h-4" />} />
        <KpiCard title="Fulfillment Warehouses" value={String(nodes.filter((n) => n.type === 'WAREHOUSE').length)} icon={<MapPin className="w-4 h-4" />} />
        <KpiCard title="Omnichannel Stores" value={String(nodes.filter((n) => n.type === 'STORE').length)} icon={<PackageCheck className="w-4 h-4" />} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-headline text-sm font-semibold">Enterprise Structure</h2>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search node or code..."
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1.5 text-xs"
              />
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1.5 text-xs"
              >
                <option value="ALL">All Types</option>
                <option value="LEGAL_ENTITY">Legal Entity</option>
                <option value="BUSINESS_UNIT">Business Unit</option>
                <option value="WAREHOUSE">Warehouse</option>
                <option value="STORE">Store</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <th className="py-2 pr-3 font-semibold">Hierarchy Node</th>
                  <th className="py-2 pr-3 font-semibold">Code</th>
                  <th className="py-2 pr-3 font-semibold">Type</th>
                  <th className="py-2 pr-3 font-semibold">Region / Currency</th>
                  <th className="py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      No organization nodes match filter
                    </td>
                  </tr>
                ) : (
                  filtered.map((n) => (
                    <tr
                      key={n.id}
                      onClick={() => setSelectedId(n.id)}
                      className={`border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 cursor-pointer transition-colors ${
                        selected?.id === n.id
                          ? 'bg-brand-primary/8 dark:bg-dark-primary/10'
                          : 'hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                      }`}
                    >
                      <td className="py-2.5 pr-3 font-medium">{n.name}</td>
                      <td className="py-2.5 pr-3 font-mono text-brand-primary dark:text-dark-primary">{n.code}</td>
                      <td className="py-2.5 pr-3">{n.type}</td>
                      <td className="py-2.5 pr-3">{n.regionCurrency}</td>
                      <td className="py-2.5"><StatusBadge status={n.status} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {selected && (
          <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono text-brand-primary dark:text-dark-primary">{selected.code}</div>
                <h2 className="font-headline text-base font-semibold mt-0.5">{selected.code} · {selected.name}</h2>
              </div>
              <StatusBadge status={selected.status} />
            </div>

            <div className="space-y-2.5 text-xs border-t border-light-outline-variant dark:border-dark-outline-variant pt-3">
              <div className="flex justify-between">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Node Type</span>
                <span className="font-medium">{selected.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Parent Code</span>
                <span className="font-mono">{selected.parentCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Region / Currency</span>
                <span>{selected.regionCurrency}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Timezone</span>
                <span className="font-mono">{selected.timezone}</span>
              </div>
              <div>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-0.5">Address</span>
                <span className="font-medium">{selected.address}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setNodes((prev) =>
                  prev.map((n) =>
                    n.id === selected.id ? { ...n, status: n.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' } : n,
                  ),
                );
                notify('Node Status Updated (UI Demo)', `${selected.code} status toggled.`, 'info', true);
              }}
              className="w-full py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
            >
              Toggle Node Status
            </button>
          </div>
        )}
      </div>

      <Modal open={modalOpen} title="Add Organization Hierarchy Node" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const created: OrgNode = {
              id: `org-${Date.now()}`,
              name: newName,
              code: newCode.toUpperCase(),
              type: newType,
              regionCurrency: 'US-East · USD',
              parentCode: 'BU-NAD2C',
              address: 'Configured in tenant master',
              timezone: 'America/New_York',
              status: 'ACTIVE',
            };
            setNodes((p) => [created, ...p]);
            setSelectedId(created.id);
            setModalOpen(false);
            setNewName('');
            setNewCode('');
            notify('Organization Node Created (UI Demo)', `${created.code} added to hierarchy.`, 'success', true);
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Node Name</label>
            <input required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Chicago Midwest Hub" className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Node Code</label>
              <input required value={newCode} onChange={(e) => setNewCode(e.target.value)} placeholder="WH-IL-03" className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Type</label>
              <select value={newType} onChange={(e) => setNewType(e.target.value as OrgNode['type'])} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
                <option value="LEGAL_ENTITY">LEGAL_ENTITY</option>
                <option value="BUSINESS_UNIT">BUSINESS_UNIT</option>
                <option value="WAREHOUSE">WAREHOUSE</option>
                <option value="STORE">STORE</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs">Cancel</button>
            <button type="submit" className="px-4 py-1.5 rounded bg-brand-primary text-white text-xs font-medium">Create Node</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. OMS Sourcing & Allocation Rules Engine                                  */
/* -------------------------------------------------------------------------- */

interface SourcingRule {
  id: string;
  priority: number;
  code: string;
  name: string;
  scope: string;
  splitPolicy: string;
  safetyBufferPct: number;
  maxSplitShipments: number;
  costWeight: number;
  slaWeight: number;
  active: boolean;
}

const INITIAL_RULES: SourcingRule[] = [
  { id: 'sr-1', priority: 1, code: 'P1 Prime', name: 'Same-Day Proximity Fulfillment', scope: 'Amazon Prime & VIP · US-East', splitPolicy: 'No Split · 5% Buffer', safetyBufferPct: 5, maxSplitShipments: 1, costWeight: 30, slaWeight: 70, active: true },
  { id: 'sr-2', priority: 2, code: 'P2 B2B', name: 'Palletized DC Consolidation', scope: 'B2B Wholesale · All Regions', splitPolicy: 'Max 2 Splits · 10% Buffer', safetyBufferPct: 10, maxSplitShipments: 2, costWeight: 65, slaWeight: 35, active: true },
  { id: 'sr-3', priority: 3, code: 'P3 SFS', name: 'Ship-From-Store Overflow', scope: 'Shopify D2C · Metro Zip Codes', splitPolicy: 'Max 2 Splits · 15% Buffer', safetyBufferPct: 15, maxSplitShipments: 2, costWeight: 45, slaWeight: 55, active: true },
  { id: 'sr-4', priority: 4, code: 'P4 Cost', name: 'Lowest Zone Freight Routing', scope: 'Standard Ground · National', splitPolicy: 'Max 3 Splits · 0% Buffer', safetyBufferPct: 0, maxSplitShipments: 3, costWeight: 85, slaWeight: 15, active: false },
];

export const OmsSourcingRulesPage: React.FC = () => {
  const { notify } = useApp();
  const [rules, setRules] = useState<SourcingRule[]>(INITIAL_RULES);
  const [selectedId, setSelectedId] = useState<string>('sr-1');
  const [modalOpen, setModalOpen] = useState(false);
  const [ruleName, setRuleName] = useState('');
  const [ruleScope, setRuleScope] = useState('');

  const selected = rules.find((r) => r.id === selectedId) ?? rules[0];

  const movePriority = (id: string, dir: -1 | 1) => {
    setRules((prev) => {
      const idx = prev.findIndex((r) => r.id === id);
      const nextIdx = idx + dir;
      if (idx < 0 || nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy.map((r, i) => ({ ...r, priority: i + 1 }));
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="OMS Sourcing & Allocation Rules Engine"
        subtitle="Configure node selection priority, split-shipment thresholds, safety buffers, and SLA vs. freight weights"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Orders (OMS)', to: '/orders' }, { label: 'Sourcing Rules' }]}
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium"
          >
            <Plus className="w-4 h-4" /> New Sourcing Rule
          </button>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-sm font-semibold flex items-center gap-2">
              <GitFork className="w-4 h-4 text-brand-primary dark:text-dark-primary" /> Sourcing Priority Matrix
            </h2>
            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Evaluated top-to-bottom on order capture
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <th className="py-2 pr-3 font-semibold">Priority</th>
                  <th className="py-2 pr-3 font-semibold">Rule & Scope</th>
                  <th className="py-2 pr-3 font-semibold">Split / Buffer</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 text-right font-semibold">Order</th>
                </tr>
              </thead>
              <tbody>
                {rules.map((r, i) => (
                  <tr
                    key={r.id}
                    onClick={() => setSelectedId(r.id)}
                    className={`border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 cursor-pointer ${
                      selected?.id === r.id
                        ? 'bg-brand-primary/8 dark:bg-dark-primary/10'
                        : 'hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                    }`}
                  >
                    <td className="py-2.5 pr-3 font-mono font-semibold text-brand-primary dark:text-dark-primary">#{r.priority}</td>
                    <td className="py-2.5 pr-3">
                      <div className="font-medium">{r.name}</div>
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">{r.scope}</div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono">{r.splitPolicy}</td>
                    <td className="py-2.5 pr-3">
                      <StatusBadge status={r.active ? 'ACTIVE' : 'PAUSED'} />
                    </td>
                    <td className="py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={i === 0}
                          onClick={() => movePriority(r.id, -1)}
                          className="p-1 rounded border border-light-outline-variant dark:border-dark-outline-variant disabled:opacity-40"
                          aria-label="Move priority up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={i === rules.length - 1}
                          onClick={() => movePriority(r.id, 1)}
                          className="p-1 rounded border border-light-outline-variant dark:border-dark-outline-variant disabled:opacity-40"
                          aria-label="Move priority down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {selected && (
          <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono text-brand-primary dark:text-dark-primary">Priority #{selected.priority}</div>
                <h2 className="font-headline text-sm font-semibold mt-0.5">Rule Parameters · {selected.code}</h2>
              </div>
              <StatusBadge status={selected.active ? 'ACTIVE' : 'PAUSED'} />
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                  Channel Safety Buffer ({selected.safetyBufferPct}%)
                </label>
                <input
                  type="range"
                  min={0}
                  max={30}
                  value={selected.safetyBufferPct}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setRules((prev) =>
                      prev.map((r) =>
                        r.id === selected.id
                          ? { ...r, safetyBufferPct: val, splitPolicy: `Max ${r.maxSplitShipments} Splits · ${val}% Buffer` }
                          : r,
                      ),
                    );
                  }}
                  className="w-full"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded bg-light-surface-container-low dark:bg-dark-surface-container">
                  <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">SLA Weight</div>
                  <div className="font-mono text-sm font-semibold mt-0.5">{selected.slaWeight}%</div>
                </div>
                <div className="p-2.5 rounded bg-light-surface-container-low dark:bg-dark-surface-container">
                  <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">Freight Cost Weight</div>
                  <div className="font-mono text-sm font-semibold mt-0.5">{selected.costWeight}%</div>
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={async () => {
                  setRules((prev) => prev.map((r) => (r.id === selected.id ? { ...r, active: !r.active } : r)));
                  try {
                    await omsIntelligenceApi.toggleSourcingRule(selected.id);
                    notify('Sourcing Rule Updated', `${selected.code} toggled.`, 'info', false);
                  } catch {
                    notify('Sourcing Rule Updated (UI Demo)', `${selected.code} toggled.`, 'info', true);
                  }
                }}
                className="flex-1 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium"
              >
                {selected.active ? 'Pause Rule' : 'Activate Rule'}
              </button>
              <button
                type="button"
                onClick={() => notify('Parameters Saved (UI Demo)', `${selected.code} sourcing weights applied.`, 'success', true)}
                className="flex-1 py-2 rounded bg-brand-primary text-white text-xs font-medium"
              >
                Apply Weights
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal open={modalOpen} title="Create OMS Sourcing Rule" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const created: SourcingRule = {
              id: `sr-${Date.now()}`,
              priority: rules.length + 1,
              code: `P${rules.length + 1} Custom`,
              name: ruleName,
              scope: ruleScope || 'All Channels · US',
              splitPolicy: 'Max 2 Splits · 5% Buffer',
              safetyBufferPct: 5,
              maxSplitShipments: 2,
              costWeight: 50,
              slaWeight: 50,
              active: true,
            };
            setRules((p) => [...p, created]);
            setSelectedId(created.id);
            setModalOpen(false);
            try {
              await omsIntelligenceApi.createSourcingRule({ name: ruleName, scope: ruleScope || 'All Channels · US', safetyBufferPct: 5, maxSplitShipments: 2 });
              notify('Rule Created', `${created.name} saved to OMS.`, 'success', false);
            } catch {
              notify('Rule Created (UI Demo)', `${created.name} added to priority matrix.`, 'success', true);
            }
            setRuleName('');
            setRuleScope('');
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Rule Name</label>
            <input required value={ruleName} onChange={(e) => setRuleName(e.target.value)} placeholder="3PL Overflow Fallback" className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Channel & Region Scope</label>
            <input required value={ruleScope} onChange={(e) => setRuleScope(e.target.value)} placeholder="Marketplace · US-West" className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs">Cancel</button>
            <button type="submit" className="px-4 py-1.5 rounded bg-brand-primary text-white text-xs font-medium">Save Rule</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Supplier Portal & ASN Submission                                        */
/* -------------------------------------------------------------------------- */

interface PoAsnItem {
  id: string;
  poNumber: string;
  asnNumber: string;
  sscc18: string;
  destination: string;
  units: number;
  cartons: number;
  carrier: string;
  eta: string;
  status: 'AWAITING_ASN' | 'ASN_SUBMITTED' | 'IN_TRANSIT';
}

const INITIAL_PO_ASNS: PoAsnItem[] = [
  { id: 'asn-1', poNumber: 'PO-2026-4425', asnNumber: '—', sscc18: '—', destination: 'WH-NJ-01 · Newark FC', units: 1200, cartons: 40, carrier: 'Pending', eta: '2026-12-16', status: 'AWAITING_ASN' },
  { id: 'asn-2', poNumber: 'PO-2026-4419', asnNumber: 'ASN-88210', sscc18: '003849102948571204', destination: 'WH-NV-02 · Reno Hub', units: 640, cartons: 22, carrier: 'FedEx Freight', eta: '2026-12-14', status: 'IN_TRANSIT' },
  { id: 'asn-3', poNumber: 'PO-2026-4412', asnNumber: 'ASN-88194', sscc18: '003849102948571188', destination: 'WH-NJ-01 · Newark FC', units: 480, cartons: 16, carrier: 'UPS Supply Chain', eta: '2026-12-15', status: 'ASN_SUBMITTED' },
];

export const SupplierAsnPortalPage: React.FC = () => {
  const { notify } = useApp();
  const [items, setItems] = useState<PoAsnItem[]>(INITIAL_PO_ASNS);
  const [selectedId, setSelectedId] = useState<string>('asn-1');
  const [carrier, setCarrier] = useState('FedEx Freight');
  const [cartons, setCartons] = useState(40);
  const [eta, setEta] = useState('2026-12-16');

  const selected = items.find((x) => x.id === selectedId) ?? items[0];

  const handleSubmitAsn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const generatedAsn = `ASN-${Math.floor(88300 + Math.random() * 600)}`;
    const generatedSscc = `0038491029${Math.floor(10000000 + Math.random() * 89999999)}`;
    setItems((prev) =>
      prev.map((x) =>
        x.id === selected.id
          ? { ...x, asnNumber: generatedAsn, sscc18: generatedSscc, carrier, cartons, eta, status: 'ASN_SUBMITTED' }
          : x,
      ),
    );
    try {
      await supplierAsnApi.submit({ poNumber: selected.poNumber, destination: selected.destination, units: selected.units, cartons, carrier, etaDate: eta });
      notify('GS1 SSCC-18 ASN Submitted', `${generatedAsn} linked to ${selected.poNumber}.`, 'success', false);
    } catch {
      notify('GS1 SSCC-18 ASN Submitted (UI Demo)', `${generatedAsn} linked to ${selected.poNumber}.`, 'success', true);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Supplier Portal & ASN Submission"
        subtitle="Vendor-facing Advanced Shipping Notice portal with GS1 SSCC-18 pallet label generation and dock ETA"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Suppliers', to: '/suppliers' }, { label: 'ASN Portal' }]}
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-3">
          <h2 className="font-headline text-sm font-semibold">Open Purchase Orders & ASNs</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <th className="py-2 pr-3 font-semibold">PO / ASN</th>
                  <th className="py-2 pr-3 font-semibold">Destination</th>
                  <th className="py-2 pr-3 font-semibold">Units / Cartons</th>
                  <th className="py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => {
                      setSelectedId(item.id);
                      setCartons(item.cartons);
                      setEta(item.eta);
                      setCarrier(item.carrier === 'Pending' ? 'FedEx Freight' : item.carrier);
                    }}
                    className={`border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 cursor-pointer ${
                      selected?.id === item.id
                        ? 'bg-brand-primary/8 dark:bg-dark-primary/10'
                        : 'hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                    }`}
                  >
                    <td className="py-2.5 pr-3">
                      <div className="font-mono font-medium text-brand-primary dark:text-dark-primary">{item.poNumber}</div>
                      <div className="text-[11px] font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {item.asnNumber} {item.sscc18 !== '—' ? `· SSCC ${item.sscc18}` : ''}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3">{item.destination}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{item.units} units · {item.cartons} ctns</td>
                    <td className="py-2.5"><StatusBadge status={item.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {selected && (
          <form
            onSubmit={handleSubmitAsn}
            className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-sm font-semibold">Create ASN · {selected.poNumber}</h2>
              <Truck className="w-4 h-4 text-brand-primary dark:text-dark-primary" />
            </div>
            <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Destination: <span className="font-medium text-light-on-surface dark:text-dark-on-surface">{selected.destination}</span>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Freight Carrier</label>
              <select value={carrier} onChange={(e) => setCarrier(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs">
                <option>FedEx Freight</option>
                <option>UPS Supply Chain</option>
                <option>DHL Global Forwarding</option>
                <option>XPO Logistics</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Carton Count</label>
                <input type="number" min={1} value={cartons} onChange={(e) => setCartons(Number(e.target.value))} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Dock ETA</label>
                <input type="date" value={eta} onChange={(e) => setEta(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs" />
              </div>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded bg-brand-primary text-white text-xs font-medium"
            >
              <CheckCircle2 className="w-4 h-4" /> Submit GS1 SSCC-18 ASN
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

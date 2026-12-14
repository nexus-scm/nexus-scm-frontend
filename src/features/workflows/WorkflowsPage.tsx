import React, { useEffect, useState } from 'react';
import { ArrowRight, Play, Plus } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../app/AppContext';
import { workflowApi } from '../../api/services';

export const WorkflowsPage: React.FC = () => {
  const { notify } = useApp();
  const [version, setVersion] = useState('v2.4');
  const [condition, setCondition] = useState('Order Value > $50,000 OR SLA < 2h');
  const [action, setAction] = useState('Route to Priority Express DC + Finance Approval');
  const [rules, setRules] = useState([
    { id: 'wf-1', name: 'High-Value Priority Routing', trigger: 'ORDER_CREATED', condition: 'Order Value > $50,000', action: 'Assign Express DC + Finance Approval', status: 'PUBLISHED' },
    { id: 'wf-2', name: 'Auto-Replenishment Draft PO', trigger: 'LOW_STOCK_ALERT', condition: 'Available <= Reorder Point', action: 'Create DRAFT PO for Primary Vendor', status: 'PUBLISHED' },
  ]);

  useEffect(() => {
    workflowApi.list()
      .then((items) => {
        if (items?.length) {
          setRules(items.map((w) => ({
            id: w.id,
            name: w.name,
            trigger: w.triggerEvent,
            condition: w.conditionExpr || 'Always',
            action: w.actionType,
            status: w.active ? 'PUBLISHED' : 'PAUSED',
          })));
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Visual Workflow Automation Engine"
        subtitle="Design event-driven conditions, routing actions, and human-in-the-loop approval stages"
        breadcrumbs={[{ label: 'Administration' }, { label: 'Workflow Engine' }]}
        actions={
          <button
            type="button"
            onClick={async () => {
              const next = `v2.${Number(version.split('.')[1]) + 1}`;
              setVersion(next);
              try {
                await workflowApi.create({ name: `Workflow ${next}`, triggerEvent: 'ORDER_CREATED', conditionExpr: condition, actionType: action });
                notify('Workflow Published', `Published workflow revision ${next}.`, 'success', false);
              } catch {
                notify('Workflow Published (UI Demo)', `Published workflow revision ${next}.`, 'success', true);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium"
          >
            <Play className="w-3.5 h-3.5" /> Publish {version}
          </button>
        }
      />

      {/* Interactive Visual Canvas */}
      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-6">
        <div className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant mb-4">
          Active Canvas — {version}
        </div>
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          <div className="flex-1 p-4 rounded-lg border border-brand-primary/40 bg-light-primary-container/40 dark:bg-dark-primary-container/30">
            <div className="text-[11px] font-semibold uppercase text-brand-primary dark:text-dark-primary">1. Trigger Event</div>
            <div className="font-mono text-xs mt-1">OMS.ORDER_CREATED</div>
          </div>
          <ArrowRight className="w-5 h-5 text-light-on-surface-variant self-center shrink-0 rotate-90 lg:rotate-0" />
          <div className="flex-1 p-4 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high">
            <div className="text-[11px] font-semibold uppercase text-amber-600 dark:text-amber-400">2. Condition</div>
            <input
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="w-full mt-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1 text-xs font-mono"
            />
          </div>
          <ArrowRight className="w-5 h-5 text-light-on-surface-variant self-center shrink-0 rotate-90 lg:rotate-0" />
          <div className="flex-1 p-4 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high">
            <div className="text-[11px] font-semibold uppercase text-[#137333] dark:text-emerald-400">3. Action & Approval</div>
            <input
              value={action}
              onChange={(e) => setAction(e.target.value)}
              className="w-full mt-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1 text-xs"
            />
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => {
              setRules((p) => [{ id: `wf-${Date.now()}`, name: `Custom Rule (${version})`, trigger: 'ORDER_CREATED', condition, action, status: 'DRAFT' }, ...p]);
              notify('Rule Added to Canvas (UI Demo)', 'New workflow rule added to table below.', 'info', true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Add Rule Snapshot
          </button>
        </div>
      </div>

      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low text-[11px] uppercase text-light-on-surface-variant">
            <tr>
              <th className="px-4 py-2.5">Rule Name</th>
              <th className="px-4 py-2.5">Trigger</th>
              <th className="px-4 py-2.5">Condition</th>
              <th className="px-4 py-2.5">Action</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            {rules.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-medium">{r.name}</td>
                <td className="px-4 py-3 font-mono text-xs text-brand-primary dark:text-dark-primary">{r.trigger}</td>
                <td className="px-4 py-3 font-mono text-xs">{r.condition}</td>
                <td className="px-4 py-3 text-xs">{r.action}</td>
                <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

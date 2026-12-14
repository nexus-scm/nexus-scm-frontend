import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowRight,
  Award,
  Box,
  CheckCircle2,
  Layers,
  PackagePlus,
  Plus,
  Search,
  ShieldAlert,
  Truck,
  Users,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { useApp } from '../../app/AppContext';
import { lotRecallApi, wmsExecutionApi } from '../../api/services';

/* -------------------------------------------------------------------------- */
/* 1. Cross-Docking & Kitting / VAS Work Orders                               */
/* -------------------------------------------------------------------------- */

export const WmsCrossDockKittingPage: React.FC = () => {
  const { notify } = useApp();
  const [tab, setTab] = useState<'crossdock' | 'kitting'>('crossdock');
  const [modalOpen, setModalOpen] = useState(false);
  const [kitSku, setKitSku] = useState('');
  const [kitQty, setKitQty] = useState(25);

  const [crossDocks, setCrossDocks] = useState([
    { id: 'xd-1', asn: 'ASN-88210', inboundDoor: 'DOCK-04', outboundWave: 'WAVE-8842', outboundDoor: 'DOCK-07', sku: 'SKU-WH1000XM5', qty: 120, status: 'READY_FOR_TRANSFER' },
    { id: 'xd-2', asn: 'ASN-88194', inboundDoor: 'DOCK-02', outboundWave: 'WAVE-8845', outboundDoor: 'DOCK-09', sku: 'SKU-MXM3S-BLK', qty: 80, status: 'TRANSFERRED' },
  ]);

  const [kitOrders, setKitOrders] = useState([
    { id: 'kit-1', wo: 'VAS-2026-104', kitSku: 'KIT-WFH-PRO', components: '1x MXM3S + 1x Keychron K8 + 1x Desk Mat', targetQty: 50, completedQty: 35, vasType: 'Bundle + Retail Sleeve', status: 'IN_PROGRESS' },
    { id: 'kit-2', wo: 'VAS-2026-105', kitSku: 'KIT-AUDIO-TRV', components: '1x WH-1000XM5 + 1x Hard Case + 1x Flight Adapter', targetQty: 100, completedQty: 100, vasType: 'Stickering + Polybag', status: 'COMPLETED' },
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Cross-Docking & Kitting / VAS Execution"
        subtitle="Direct dock-to-dock flow-through without put-away, and value-added kitting work orders"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Warehouses (WMS)', to: '/warehouses' }, { label: 'Cross-Dock & Kitting' }]}
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium"
          >
            <Plus className="w-4 h-4" /> New Kit / VAS Order
          </button>
        }
      />

      <div className="flex gap-2 border-b border-light-outline-variant dark:border-dark-outline-variant pb-2">
        <button
          type="button"
          onClick={() => setTab('crossdock')}
          className={`px-3 py-1.5 rounded text-xs font-medium ${tab === 'crossdock' ? 'bg-brand-primary text-white' : 'bg-light-surface-container-low dark:bg-dark-surface-container'}`}
        >
          Cross-Dock Flow-Through
        </button>
        <button
          type="button"
          onClick={() => setTab('kitting')}
          className={`px-3 py-1.5 rounded text-xs font-medium ${tab === 'kitting' ? 'bg-brand-primary text-white' : 'bg-light-surface-container-low dark:bg-dark-surface-container'}`}
        >
          Kitting & VAS Work Orders
        </button>
      </div>

      {tab === 'crossdock' ? (
        <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-3">
          <h2 className="font-headline text-sm font-semibold">Active Cross-Dock Allocations</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <th className="py-2 pr-3 font-semibold">Inbound ASN</th>
                  <th className="py-2 pr-3 font-semibold">Dock Flow</th>
                  <th className="py-2 pr-3 font-semibold">Outbound Wave</th>
                  <th className="py-2 pr-3 font-semibold">SKU & Qty</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {crossDocks.map((x) => (
                  <tr key={x.id} className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <td className="py-2.5 pr-3 font-mono text-brand-primary dark:text-dark-primary">{x.asn}</td>
                    <td className="py-2.5 pr-3 font-mono">
                      {x.inboundDoor} <ArrowRight className="inline w-3 h-3 mx-1" /> {x.outboundDoor}
                    </td>
                    <td className="py-2.5 pr-3 font-mono">{x.outboundWave}</td>
                    <td className="py-2.5 pr-3 font-mono">{x.sku} ({x.qty} units)</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={x.status} /></td>
                    <td className="py-2.5 text-right">
                      {x.status === 'READY_FOR_TRANSFER' && (
                        <button
                          type="button"
                          onClick={async () => {
                            setCrossDocks((p) => p.map((r) => (r.id === x.id ? { ...r, status: 'TRANSFERRED' } : r)));
                            try {
                              await wmsExecutionApi.executeCrossDock(x.id);
                              notify('Cross-Dock Completed', `${x.qty} units moved directly from ${x.inboundDoor} to ${x.outboundDoor}.`, 'success', false);
                            } catch {
                              notify('Cross-Dock Completed (UI Demo)', `${x.qty} units moved directly from ${x.inboundDoor} to ${x.outboundDoor}.`, 'success', true);
                            }
                          }}
                          className="px-2.5 py-1 rounded bg-brand-primary text-white text-xs"
                        >
                          Execute Cross-Dock
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-3">
          <h2 className="font-headline text-sm font-semibold">Kitting & Value-Added Service (VAS) Orders</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <th className="py-2 pr-3 font-semibold">Work Order</th>
                  <th className="py-2 pr-3 font-semibold">Kit SKU</th>
                  <th className="py-2 pr-3 font-semibold">BOM Components</th>
                  <th className="py-2 pr-3 font-semibold">VAS Type</th>
                  <th className="py-2 pr-3 font-semibold">Progress</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {kitOrders.map((k) => (
                  <tr key={k.id} className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <td className="py-2.5 pr-3 font-mono text-brand-primary dark:text-dark-primary">{k.wo}</td>
                    <td className="py-2.5 pr-3 font-mono font-semibold">{k.kitSku}</td>
                    <td className="py-2.5 pr-3">{k.components}</td>
                    <td className="py-2.5 pr-3">{k.vasType}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{k.completedQty} / {k.targetQty}</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={k.status} /></td>
                    <td className="py-2.5 text-right">
                      {k.status !== 'COMPLETED' && (
                        <button
                          type="button"
                          onClick={async () => {
                            setKitOrders((p) => p.map((r) => (r.id === k.id ? { ...r, completedQty: r.targetQty, status: 'COMPLETED' } : r)));
                            try {
                              await wmsExecutionApi.completeKitOrder(k.id);
                              notify('Kit Work Order Completed', `${k.kitSku} inventory posted to IMS.`, 'success', false);
                            } catch {
                              notify('Kit Work Order Completed (UI Demo)', `${k.kitSku} inventory posted to IMS.`, 'success', true);
                            }
                          }}
                          className="px-2.5 py-1 rounded bg-brand-primary text-white text-xs"
                        >
                          Complete Kit
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={modalOpen} title="Create Kit / VAS Work Order" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setKitOrders((p) => [
              {
                id: `kit-${Date.now()}`,
                wo: `VAS-2026-${Math.floor(110 + Math.random() * 800)}`,
                kitSku: kitSku.toUpperCase() || 'KIT-CUSTOM-01',
                components: '2x Primary SKU + 1x Insert',
                targetQty: kitQty,
                completedQty: 0,
                vasType: 'Kitting + Compliance Label',
                status: 'IN_PROGRESS',
              },
              ...p,
            ]);
            setTab('kitting');
            setModalOpen(false);
            setKitSku('');
            notify('VAS Work Order Created (UI Demo)', 'Kitting task queued at VAS Station 2.', 'success', true);
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Target Kit SKU</label>
            <input required value={kitSku} onChange={(e) => setKitSku(e.target.value)} placeholder="KIT-HOLIDAY-PRO" className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Target Quantity</label>
            <input type="number" min={1} value={kitQty} onChange={(e) => setKitQty(Number(e.target.value))} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs">Cancel</button>
            <button type="submit" className="px-4 py-1.5 rounded bg-brand-primary text-white text-xs font-medium">Create Work Order</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Cartonization & 3D Load / Pallet Optimization                           */
/* -------------------------------------------------------------------------- */

export const WmsCartonizationLoadPage: React.FC = () => {
  const { notify } = useApp();
  const [selectedBox, setSelectedBox] = useState('BOX-M2 (14x10x8 in)');
  const [finalized, setFinalized] = useState(false);

  const boxOptions = [
    { name: 'BOX-M2 (14x10x8 in)', fillPct: 88, dimWeight: '6.8 lb', estFreight: '$11.40', recommended: true },
    { name: 'BOX-L1 (18x14x12 in)', fillPct: 51, dimWeight: '18.2 lb', estFreight: '$19.80', recommended: false },
    { name: 'POLY-XL (16x12 in)', fillPct: 92, dimWeight: '4.1 lb', estFreight: '$8.90', recommended: false },
  ];

  const pallets = [
    { palletId: 'PLT-NJ-401', orders: 'ORD-984210, ORD-984214', weightLb: 1420, cubePct: 91, position: 'Bay 1 (Nose)' },
    { palletId: 'PLT-NJ-402', orders: 'ORD-984219, ORD-984222', weightLb: 1180, cubePct: 84, position: 'Bay 2 (Mid)' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Cartonization & 3D Load Optimization"
        subtitle="Automated dim-weight box selection at pack station and LTL/FTL trailer cubing plans"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Warehouses (WMS)', to: '/warehouses' }, { label: 'Cartonization & Load' }]}
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-sm font-semibold flex items-center gap-2">
              <Box className="w-4 h-4 text-brand-primary dark:text-dark-primary" /> Order ORD-984210 Cartonization
            </h2>
            <span className="text-xs font-mono text-semantic-success">Saves $8.40 dim-weight</span>
          </div>

          <div className="space-y-2.5">
            {boxOptions.map((b) => (
              <div
                key={b.name}
                onClick={() => setSelectedBox(b.name)}
                className={`p-3 rounded border cursor-pointer text-xs ${
                  selectedBox === b.name
                    ? 'border-brand-primary bg-brand-primary/8 dark:bg-dark-primary/10'
                    : 'border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                <div className="flex justify-between font-semibold">
                  <span>{b.name} {b.recommended && <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-semantic-success/15 text-semantic-success">OPTIMAL</span>}</span>
                  <span className="font-mono">{b.estFreight}</span>
                </div>
                <div className="flex justify-between text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  <span>Cube Fill: {b.fillPct}%</span>
                  <span>Billable Dim Weight: {b.dimWeight}</span>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => notify('Carton Rule Applied (UI Demo)', `${selectedBox} assigned to pack station.`, 'success', true)}
            className="w-full py-2 rounded bg-brand-primary text-white text-xs font-medium"
          >
            Apply {selectedBox}
          </button>
        </div>

        <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-sm font-semibold flex items-center gap-2">
              <Truck className="w-4 h-4 text-brand-primary dark:text-dark-primary" /> 53ft Trailer Load Plan · TRL-4418
            </h2>
            <StatusBadge status={finalized ? 'FINALIZED' : 'DRAFT'} />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <th className="py-2 pr-3 font-semibold">Pallet ID</th>
                  <th className="py-2 pr-3 font-semibold">Orders</th>
                  <th className="py-2 pr-3 font-semibold">Weight</th>
                  <th className="py-2 pr-3 font-semibold">Cube</th>
                  <th className="py-2 font-semibold">Trailer Bay</th>
                </tr>
              </thead>
              <tbody>
                {pallets.map((p) => (
                  <tr key={p.palletId} className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <td className="py-2.5 pr-3 font-mono text-brand-primary dark:text-dark-primary">{p.palletId}</td>
                    <td className="py-2.5 pr-3 font-mono">{p.orders}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{p.weightLb} lb</td>
                    <td className="py-2.5 pr-3 tabular-nums">{p.cubePct}%</td>
                    <td className="py-2.5">{p.position}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            disabled={finalized}
            onClick={() => {
              setFinalized(true);
              notify('3D Load Plan Finalized (UI Demo)', 'Loading sequence sent to DOCK-07.', 'success', true);
            }}
            className="w-full py-2 rounded bg-brand-primary text-white text-xs font-medium disabled:opacity-50"
          >
            {finalized ? 'Load Plan Dispatched to Dock' : 'Finalize Trailer Load Plan'}
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Labor Management (LMS) & Engineered Standards                           */
/* -------------------------------------------------------------------------- */

export const WmsLaborStandardsPage: React.FC = () => {
  const { notify } = useApp();
  const [operators] = useState([
    { id: 'op-1', name: 'Marcus Vance', zone: 'Zone A · Picking', taskType: 'Cart Pick', uph: 196, stdPct: 115, tier: 'GOLD' },
    { id: 'op-2', name: 'Elena Rostova', zone: 'DOCK-04 · Receiving', taskType: 'ASN Unload', uph: 152, stdPct: 104, tier: 'SILVER' },
    { id: 'op-3', name: 'Devon Brooks', zone: 'Pack Station 3', taskType: 'Pack & Label', uph: 128, stdPct: 92, tier: 'STANDARD' },
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Labor Management (LMS) & Engineered Standards"
        subtitle="Operator performance vs. engineered labor standards (ELS), incentive tiers, and indirect time tracking"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Warehouses (WMS)', to: '/warehouses' }, { label: 'Labor Standards' }]}
        actions={
          <button
            type="button"
            onClick={() => notify('Shift Scorecard Exported (UI Demo)', 'LMS shift report generated.', 'info', true)}
            className="px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium"
          >
            Export Shift Scorecard
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard title="Facility Performance" value="106.4%" icon={<Award className="w-4 h-4" />} />
        <KpiCard title="Active Operators" value="32" icon={<Users className="w-4 h-4" />} />
        <KpiCard title="Avg Pick UPH" value="174" icon={<Layers className="w-4 h-4" />} />
        <KpiCard title="Indirect Time %" value="6.2%" icon={<PackagePlus className="w-4 h-4" />} />
      </div>

      <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-3">
        <h2 className="font-headline text-sm font-semibold">Operator Performance vs. Engineered Standard</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th className="py-2 pr-3 font-semibold">Operator</th>
                <th className="py-2 pr-3 font-semibold">Assigned Zone</th>
                <th className="py-2 pr-3 font-semibold">Primary Task</th>
                <th className="py-2 pr-3 font-semibold">Units / Hr</th>
                <th className="py-2 pr-3 font-semibold">% of Standard</th>
                <th className="py-2 font-semibold">Incentive Tier</th>
              </tr>
            </thead>
            <tbody>
              {operators.map((op) => (
                <tr key={op.id} className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  <td className="py-2.5 pr-3 font-medium">{op.name}</td>
                  <td className="py-2.5 pr-3">{op.zone}</td>
                  <td className="py-2.5 pr-3">{op.taskType}</td>
                  <td className="py-2.5 pr-3 font-mono font-semibold">{op.uph}</td>
                  <td className={`py-2.5 pr-3 font-mono font-semibold ${op.stdPct >= 100 ? 'text-semantic-success' : 'text-semantic-warning'}`}>
                    {op.stdPct}%
                  </td>
                  <td className="py-2.5"><StatusBadge status={op.tier} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Lot Recall & Quarantine Traceability                                    */
/* -------------------------------------------------------------------------- */

export const ImsLotRecallQuarantinePage: React.FC = () => {
  const { notify } = useApp();
  const [lotQuery, setLotQuery] = useState('LOT-26A');
  const [quarantined, setQuarantined] = useState(false);

  const traceRecords = useMemo(
    () => [
      { id: 'tr-1', lot: 'LOT-26A', sku: 'SKU-WH1000XM5', type: 'ON_HAND_BIN', reference: 'FP-A-01-02 (WH-NJ-01)', qty: 118, partner: 'Internal Storage', status: quarantined ? 'QUARANTINED' : 'AVAILABLE' },
      { id: 'tr-2', lot: 'LOT-26A', sku: 'SKU-WH1000XM5', type: 'SHIPPED_ORDER', reference: 'ORD-984210 (AWB 1Z999AA1)', qty: 2, partner: 'Apex Retail LLC', status: quarantined ? 'RECALL_NOTIFIED' : 'DELIVERED' },
      { id: 'tr-3', lot: 'LOT-26A', sku: 'SKU-WH1000XM5', type: 'INBOUND_ASN', reference: 'ASN-88210 · PO-2026-4419', qty: 120, partner: 'Sony Electronics Direct', status: 'RECEIVED' },
    ],
    [quarantined],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Lot Recall & Quarantine Traceability"
        subtitle="Forward & backward batch genealogy across inbound ASNs, warehouse bins, and shipped customer orders"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Inventory (IMS)', to: '/inventory' }, { label: 'Lot Recall & Quarantine' }]}
        actions={
          <button
            type="button"
            onClick={async () => {
              setQuarantined(true);
              try {
                await lotRecallApi.quarantineLot(lotQuery, { sku: 'SKU-WH1000XM5', reason: 'QA Recall Hold' });
                notify('Lot Quarantined', `${lotQuery} placed on QA Hold across all warehouses.`, 'warning', false);
              } catch {
                notify('Lot Quarantined (UI Demo)', `${lotQuery} placed on QA Hold across all warehouses.`, 'warning', true);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-semantic-error text-white text-xs font-medium"
          >
            <ShieldAlert className="w-4 h-4" /> Quarantine Entire Lot
          </button>
        }
      />

      <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-light-on-surface-variant" />
            <input
              value={lotQuery}
              onChange={(e) => setLotQuery(e.target.value)}
              placeholder="Enter Lot / Batch #..."
              className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-1.5 text-xs font-mono"
            />
          </div>
          {quarantined && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-semantic-error">
              <AlertOctagon className="w-4 h-4" /> QA HOLD ACTIVE — Allocation blocked for {lotQuery}
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th className="py-2 pr-3 font-semibold">Lot / Batch</th>
                <th className="py-2 pr-3 font-semibold">Trace Node</th>
                <th className="py-2 pr-3 font-semibold">Reference</th>
                <th className="py-2 pr-3 font-semibold">Partner / Location</th>
                <th className="py-2 pr-3 font-semibold">Qty</th>
                <th className="py-2 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {traceRecords.map((r) => (
                <tr key={r.id} className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  <td className="py-2.5 pr-3 font-mono font-semibold text-brand-primary dark:text-dark-primary">{r.lot}</td>
                  <td className="py-2.5 pr-3">{r.type}</td>
                  <td className="py-2.5 pr-3 font-mono">{r.reference}</td>
                  <td className="py-2.5 pr-3">{r.partner}</td>
                  <td className="py-2.5 pr-3 tabular-nums">{r.qty}</td>
                  <td className="py-2.5"><StatusBadge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => notify('Recall Notice Generated (UI Demo)', `Customer & supplier recall packet exported for ${lotQuery}.`, 'info', true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium"
          >
            <CheckCircle2 className="w-4 h-4" /> Export Recall Packet
          </button>
        </div>
      </div>
    </div>
  );
};

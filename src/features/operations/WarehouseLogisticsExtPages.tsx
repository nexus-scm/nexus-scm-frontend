import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  DollarSign,
  Plus,
  Sparkles,
  Truck,
  Users,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { useApp } from '../../app/AppContext';
import { logisticsExtApi, wmsExecutionApi } from '../../api/services';

/* -------------------------------------------------------------------------- */
/* 1. Yard, Dock Scheduling & Labor Execution                                 */
/* -------------------------------------------------------------------------- */

interface DockAppointment {
  id: string;
  door: string;
  trailerCarrier: string;
  directionRef: string;
  dwell: string;
  status: 'UNLOADING' | 'LOADING' | 'YARD_WAITING' | 'COMPLETED';
}

const INITIAL_DOCKS: DockAppointment[] = [
  { id: 'dk-1', door: 'DOCK-04', trailerCarrier: 'TRL-9921 · FedEx Freight', directionRef: 'INBOUND · ASN-88210', dwell: '42m', status: 'UNLOADING' },
  { id: 'dk-2', door: 'DOCK-07', trailerCarrier: 'TRL-4418 · UPS Supply', directionRef: 'OUTBOUND · WAVE-8842', dwell: '18m', status: 'LOADING' },
  { id: 'dk-3', door: 'YARD-B2', trailerCarrier: 'TRL-7710 · XPO Logistics', directionRef: 'INBOUND · PO-2026-4412', dwell: '1h 15m', status: 'YARD_WAITING' },
  { id: 'dk-4', door: 'DOCK-02', trailerCarrier: 'TRL-3105 · DHL Freight', directionRef: 'OUTBOUND · MAN-2026-119', dwell: '55m', status: 'COMPLETED' },
];

export const YardDockLaborPage: React.FC = () => {
  const { notify } = useApp();
  const [appointments, setAppointments] = useState<DockAppointment[]>(INITIAL_DOCKS);
  const [modalOpen, setModalOpen] = useState(false);
  const [trailer, setTrailer] = useState('');
  const [refCode, setRefCode] = useState('');

  const laborZones = [
    { zone: 'Inbound Receiving (Doors 1–6)', assigned: 12, target: 14, uph: 142 },
    { zone: 'Outbound Staging (Doors 7–12)', assigned: 16, target: 16, uph: 185 },
    { zone: 'Yard Jockeys & Gate', assigned: 4, target: 4, uph: 22 },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Yard, Dock Scheduling & Labor Execution"
        subtitle="Real-time dock door utilization, trailer dwell time monitoring, and shift labor allocation"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Warehouses (WMS)', to: '/warehouses' }, { label: 'Yard & Dock' }]}
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium"
          >
            <Plus className="w-4 h-4" /> Check-In Trailer
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard title="Active Dock Doors" value="8 / 12" icon={<Truck className="w-4 h-4" />} />
        <KpiCard title="Trailers in Yard" value={String(appointments.filter((a) => a.status === 'YARD_WAITING').length)} icon={<Clock className="w-4 h-4" />} />
        <KpiCard title="Avg Dock Dwell" value="44 min" icon={<Clock className="w-4 h-4" />} />
        <KpiCard title="Shift Labor Assigned" value="32 / 34" icon={<Users className="w-4 h-4" />} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-3">
          <h2 className="font-headline text-sm font-semibold">Live Dock Door & Trailer Schedule</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <th className="py-2 pr-3 font-semibold">Door</th>
                  <th className="py-2 pr-3 font-semibold">Trailer / Carrier</th>
                  <th className="py-2 pr-3 font-semibold">Direction & Ref</th>
                  <th className="py-2 pr-3 font-semibold">Dwell</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((a) => (
                  <tr key={a.id} className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <td className="py-2.5 pr-3 font-mono font-semibold text-brand-primary dark:text-dark-primary">{a.door}</td>
                    <td className="py-2.5 pr-3 font-medium">{a.trailerCarrier}</td>
                    <td className="py-2.5 pr-3 font-mono">{a.directionRef}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{a.dwell}</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={a.status} /></td>
                    <td className="py-2.5 text-right">
                      {a.status === 'YARD_WAITING' && (
                        <button
                          type="button"
                          onClick={async () => {
                            setAppointments((p) =>
                              p.map((x) => (x.id === a.id ? { ...x, door: 'DOCK-05', status: 'UNLOADING' } : x)),
                            );
                            try {
                              await wmsExecutionApi.assignDockDoor(a.id, 'DOCK-05');
                              notify('Trailer Spotted', `${a.trailerCarrier} assigned to DOCK-05.`, 'success', false);
                            } catch {
                              notify('Trailer Spotted (UI Demo)', `${a.trailerCarrier} assigned to DOCK-05.`, 'success', true);
                            }
                          }}
                          className="px-2.5 py-1 rounded bg-brand-primary text-white text-xs"
                        >
                          Assign Door
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-3">
          <h2 className="font-headline text-sm font-semibold">Shift Labor Allocation</h2>
          <div className="space-y-3">
            {laborZones.map((lz) => (
              <div key={lz.zone} className="p-3 rounded bg-light-surface-container-low dark:bg-dark-surface-container space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span>{lz.zone}</span>
                  <span className="font-mono">{lz.assigned}/{lz.target}</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-light-outline-variant/40 dark:bg-dark-outline-variant/40 overflow-hidden">
                  <div className="h-full bg-brand-primary rounded-full" style={{ width: `${Math.round((lz.assigned / lz.target) * 100)}%` }} />
                </div>
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Throughput: <span className="font-mono font-semibold">{lz.uph} UPH</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal open={modalOpen} title="Gate Check-In Trailer" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setAppointments((p) => [
              {
                id: `dk-${Date.now()}`,
                door: 'YARD-A1',
                trailerCarrier: trailer,
                directionRef: refCode || 'INBOUND · ASN-NEW',
                dwell: '1m',
                status: 'YARD_WAITING',
              },
              ...p,
            ]);
            setModalOpen(false);
            try {
              await wmsExecutionApi.checkInTrailer({ trailerCarrier: trailer, directionRef: refCode || 'INBOUND · ASN-NEW' });
              notify('Trailer Checked In', 'Trailer queued in yard for dock assignment.', 'success', false);
            } catch {
              notify('Trailer Checked In (UI Demo)', 'Trailer queued in yard for dock assignment.', 'success', true);
            }
            setTrailer('');
            setRefCode('');
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Trailer # & Carrier</label>
            <input required value={trailer} onChange={(e) => setTrailer(e.target.value)} placeholder="TRL-8820 · Estes Express" className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Direction & Reference</label>
            <input required value={refCode} onChange={(e) => setRefCode(e.target.value)} placeholder="INBOUND · ASN-88301" className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs">Cancel</button>
            <button type="submit" className="px-4 py-1.5 rounded bg-brand-primary text-white text-xs font-medium">Check In</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. WMS Replenishment & Slotting Optimizer                                  */
/* -------------------------------------------------------------------------- */

interface ReplenTask {
  id: string;
  sku: string;
  productName: string;
  fromBin: string;
  toBin: string;
  qty: number;
  minThreshold: number;
  priority: 'CRITICAL' | 'HIGH' | 'NORMAL';
  status: 'QUEUED' | 'RELEASED';
}

const INITIAL_REPLEN: ReplenTask[] = [
  { id: 'rep-1', sku: 'SKU-WH1000XM5', productName: 'Sony WH-1000XM5 Headphones', fromBin: 'RES-A-04-02', toBin: 'FP-B-01-01', qty: 48, minThreshold: 12, priority: 'CRITICAL', status: 'QUEUED' },
  { id: 'rep-2', sku: 'SKU-MXM3S-BLK', productName: 'Logitech MX Master 3S', fromBin: 'RES-C-02-01', toBin: 'FP-A-03-04', qty: 80, minThreshold: 20, priority: 'HIGH', status: 'QUEUED' },
  { id: 'rep-3', sku: 'SKU-KEYCHRON-K8', productName: 'Keychron K8 Pro Mechanical', fromBin: 'RES-B-06-03', toBin: 'FP-A-08-02', qty: 30, minThreshold: 10, priority: 'NORMAL', status: 'RELEASED' },
];

export const WmsReplenishmentSlottingPage: React.FC = () => {
  const { notify } = useApp();
  const [tasks, setTasks] = useState<ReplenTask[]>(INITIAL_REPLEN);
  const [slottingRecs, setSlottingRecs] = useState([
    { id: 'sl-1', sku: 'SKU-WH1000XM5', currentBin: 'FP-B-01-01 (Zone B)', recommendedBin: 'FP-A-01-02 (Golden Zone)', travelReduction: '-28% pick travel', velocityClass: 'A-Velocity', applied: false },
    { id: 'sl-2', sku: 'SKU-ANKER-737', currentBin: 'FP-A-02-03 (Golden Zone)', recommendedBin: 'FP-C-04-01 (Zone C)', travelReduction: 'Frees prime slot', velocityClass: 'C-Velocity', applied: false },
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="WMS Replenishment & Slotting Optimizer"
        subtitle="Min/max forward-pick replenishment queue and ABC velocity slotting recommendations"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Warehouses (WMS)', to: '/warehouses' }, { label: 'Replenishment & Slotting' }]}
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-3">
          <h2 className="font-headline text-sm font-semibold">Forward-Pick Replenishment Queue</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <th className="py-2 pr-3 font-semibold">SKU & Product</th>
                  <th className="py-2 pr-3 font-semibold">From → To Bin</th>
                  <th className="py-2 pr-3 font-semibold">Qty / Min</th>
                  <th className="py-2 pr-3 font-semibold">Priority</th>
                  <th className="py-2 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id} className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <td className="py-2.5 pr-3">
                      <div className="font-mono font-medium text-brand-primary dark:text-dark-primary">{t.sku}</div>
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">{t.productName}</div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono">
                      {t.fromBin} <ArrowRight className="inline w-3 h-3 mx-1" /> {t.toBin}
                    </td>
                    <td className="py-2.5 pr-3 tabular-nums">{t.qty} / min {t.minThreshold}</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={t.priority} /></td>
                    <td className="py-2.5 text-right">
                      {t.status === 'QUEUED' ? (
                        <button
                          type="button"
                          onClick={async () => {
                            setTasks((p) => p.map((x) => (x.id === t.id ? { ...x, status: 'RELEASED' } : x)));
                            try {
                              await wmsExecutionApi.releaseReplenishment(t.id);
                              notify('Replenishment Released', `Move task released for ${t.sku}.`, 'success', false);
                            } catch {
                              notify('Replenishment Released (UI Demo)', `Move task released for ${t.sku}.`, 'success', true);
                            }
                          }}
                          className="px-2.5 py-1 rounded bg-brand-primary text-white text-xs"
                        >
                          Release Task
                        </button>
                      ) : (
                        <StatusBadge status="RELEASED" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-3">
          <h2 className="font-headline text-sm font-semibold flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-brand-primary dark:text-dark-primary" /> AI Slotting Recommendations
          </h2>
          <div className="space-y-3">
            {slottingRecs.map((rec) => (
              <div key={rec.id} className="p-3 rounded border border-light-outline-variant dark:border-dark-outline-variant space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-mono font-semibold text-brand-primary dark:text-dark-primary">{rec.sku}</span>
                  <span className="px-2 py-0.5 rounded bg-brand-primary/10 text-brand-primary text-[11px] font-medium">{rec.velocityClass}</span>
                </div>
                <div className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {rec.currentBin} → <span className="font-medium text-light-on-surface dark:text-dark-on-surface">{rec.recommendedBin}</span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-semantic-success font-medium">{rec.travelReduction}</span>
                  <button
                    type="button"
                    disabled={rec.applied}
                    onClick={() => {
                      setSlottingRecs((p) => p.map((x) => (x.id === rec.id ? { ...x, applied: true } : x)));
                      notify('Re-slot Scheduled (UI Demo)', `${rec.sku} queued for bin move.`, 'success', true);
                    }}
                    className="px-2.5 py-1 rounded bg-brand-primary text-white text-[11px] disabled:opacity-50"
                  >
                    {rec.applied ? 'Scheduled' : 'Accept Re-slot'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. TMS Freight Audit, Rate Shopping & Claims                               */
/* -------------------------------------------------------------------------- */

interface FreightInvoice {
  id: string;
  invoiceBol: string;
  carrierLane: string;
  quotedAmount: number;
  billedAmount: number;
  auditStatus: 'MATCHED' | 'VARIANCE_DETECTED' | 'CLAIM_FILED' | 'APPROVED';
}

const INITIAL_FREIGHT_INVOICES: FreightInvoice[] = [
  { id: 'fi-1', invoiceBol: 'INV-90218 · BOL-7741', carrierLane: 'FedEx Freight · NJ → CA', quotedAmount: 1420.0, billedAmount: 1585.5, auditStatus: 'VARIANCE_DETECTED' },
  { id: 'fi-2', invoiceBol: 'INV-90215 · BOL-7738', carrierLane: 'UPS Supply · NJ → IL', quotedAmount: 840.0, billedAmount: 840.0, auditStatus: 'MATCHED' },
  { id: 'fi-3', invoiceBol: 'INV-90209 · BOL-7721', carrierLane: 'XPO Logistics · NV → WA', quotedAmount: 960.0, billedAmount: 1120.0, auditStatus: 'CLAIM_FILED' },
];

export const TmsFreightAuditClaimsPage: React.FC = () => {
  const { notify } = useApp();
  const [invoices, setInvoices] = useState<FreightInvoice[]>(INITIAL_FREIGHT_INVOICES);
  const [selectedCarrier, setSelectedCarrier] = useState('FedEx Freight LTL');

  const rateQuotes = [
    { carrier: 'FedEx Freight LTL', transit: '4 Days', cost: '$1,390.00', onTime: '98.2%' },
    { carrier: 'XPO Logistics LTL', transit: '5 Days', cost: '$1,265.00', onTime: '96.4%' },
    { carrier: 'UPS TForce Freight', transit: '3 Days', cost: '$1,540.00', onTime: '99.1%' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="TMS Freight Audit, Rate Shopping & Claims"
        subtitle="Automated freight bill variance auditing, multi-carrier LTL rate shopping, and OS&D claims"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Logistics (TMS)', to: '/logistics' }, { label: 'Freight Audit & Claims' }]}
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-3">
          <h2 className="font-headline text-sm font-semibold">Freight Invoice Audit Queue</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <th className="py-2 pr-3 font-semibold">Invoice / BOL</th>
                  <th className="py-2 pr-3 font-semibold">Carrier & Lane</th>
                  <th className="py-2 pr-3 font-semibold">Quoted / Billed</th>
                  <th className="py-2 pr-3 font-semibold">Audit Status</th>
                  <th className="py-2 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => {
                  const diff = inv.billedAmount - inv.quotedAmount;
                  return (
                    <tr key={inv.id} className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                      <td className="py-2.5 pr-3 font-mono text-brand-primary dark:text-dark-primary">{inv.invoiceBol}</td>
                      <td className="py-2.5 pr-3 font-medium">{inv.carrierLane}</td>
                      <td className="py-2.5 pr-3 tabular-nums">
                        ${inv.quotedAmount.toFixed(2)} / <span className={diff > 0 ? 'text-semantic-error font-semibold' : ''}>${inv.billedAmount.toFixed(2)}</span>
                      </td>
                      <td className="py-2.5 pr-3"><StatusBadge status={inv.auditStatus} /></td>
                      <td className="py-2.5 text-right space-x-1.5">
                        {inv.auditStatus === 'VARIANCE_DETECTED' && (
                          <button
                            type="button"
                            onClick={async () => {
                              setInvoices((p) => p.map((x) => (x.id === inv.id ? { ...x, auditStatus: 'CLAIM_FILED' } : x)));
                              try {
                                await logisticsExtApi.fileFreightClaim(inv.id);
                                notify('Dispute Claim Filed', `Overcharge claim ($${diff.toFixed(2)}) filed.`, 'warning', false);
                              } catch {
                                notify('Dispute Claim Filed (UI Demo)', `Overcharge claim ($${diff.toFixed(2)}) filed.`, 'warning', true);
                              }
                            }}
                            className="px-2.5 py-1 rounded bg-semantic-error text-white text-xs"
                          >
                            File Claim
                          </button>
                        )}
                        {inv.auditStatus === 'MATCHED' && (
                          <button
                            type="button"
                            onClick={async () => {
                              setInvoices((p) => p.map((x) => (x.id === inv.id ? { ...x, auditStatus: 'APPROVED' } : x)));
                              try {
                                await logisticsExtApi.approveFreightInvoice(inv.id);
                                notify('Freight Bill Approved', `${inv.invoiceBol} cleared for AP.`, 'success', false);
                              } catch {
                                notify('Freight Bill Approved (UI Demo)', `${inv.invoiceBol} cleared for AP.`, 'success', true);
                              }
                            }}
                            className="px-2.5 py-1 rounded bg-brand-primary text-white text-xs"
                          >
                            Approve
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-sm font-semibold">Live Rate Shop · NJ → CA (4,200 lb)</h2>
            <DollarSign className="w-4 h-4 text-brand-primary dark:text-dark-primary" />
          </div>
          <div className="space-y-2.5">
            {rateQuotes.map((q) => (
              <div
                key={q.carrier}
                onClick={() => setSelectedCarrier(q.carrier)}
                className={`p-3 rounded border cursor-pointer text-xs ${
                  selectedCarrier === q.carrier
                    ? 'border-brand-primary bg-brand-primary/8 dark:bg-dark-primary/10'
                    : 'border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                <div className="flex justify-between font-semibold">
                  <span>{q.carrier}</span>
                  <span className="font-mono text-brand-primary dark:text-dark-primary">{q.cost}</span>
                </div>
                <div className="flex justify-between text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  <span>Transit: {q.transit}</span>
                  <span>OTD: {q.onTime}</span>
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => notify('Carrier Tendered (UI Demo)', `${selectedCarrier} selected for shipment.`, 'success', true)}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded bg-brand-primary text-white text-xs font-medium"
          >
            <CheckCircle2 className="w-4 h-4" /> Tender {selectedCarrier}
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Edit3,
  PhoneCall,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  Sliders,
  Store,
  Truck,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { useApp } from '../../app/AppContext';
import { logisticsExtApi, omsIntelligenceApi } from '../../api/services';

/* -------------------------------------------------------------------------- */
/* 1. ATP Routing "What-If" Simulator & Channel Stock Buffers                 */
/* -------------------------------------------------------------------------- */

export const OmsAtpSimulatorPage: React.FC = () => {
  const { notify } = useApp();
  const [sku, setSku] = useState('SKU-WH1000XM5');
  const [qty, setQty] = useState(3);
  const [zip, setZip] = useState('10012');
  const [channel, setChannel] = useState('Amazon Prime');

  const [buffers, setBuffers] = useState([
    { channel: 'Amazon Prime', allocationPct: 45, safetyBufferUnits: 25, maxDailyCap: 400 },
    { channel: 'Shopify D2C', allocationPct: 35, safetyBufferUnits: 15, maxDailyCap: 300 },
    { channel: 'Flipkart / Marketplace', allocationPct: 20, safetyBufferUnits: 10, maxDailyCap: 200 },
  ]);

  const candidates = [
    { node: 'WH-NJ-01 · Newark FC', atp: 412, distance: '14 mi', estCost: '$7.20', eta: 'Same Day', score: 98, selected: true },
    { node: 'STR-NYC-01 · SoHo Store', atp: 14, distance: '2 mi', estCost: '$9.80', eta: '2 Hours (SFS)', score: 86, selected: false },
    { node: 'WH-NV-02 · Reno Hub', atp: 180, distance: '2,610 mi', estCost: '$18.40', eta: '4 Days', score: 54, selected: false },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="ATP Routing Simulator & Channel Stock Buffers"
        subtitle="Simulate node sourcing decisions in real time and configure per-channel inventory safety buffers"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Orders (OMS)', to: '/orders' }, { label: 'ATP Simulator' }]}
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-3">
          <h2 className="font-headline text-sm font-semibold flex items-center gap-2">
            <Compass className="w-4 h-4 text-brand-primary dark:text-dark-primary" /> Routing What-If Inputs
          </h2>
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-medium mb-1">SKU</label>
              <input value={sku} onChange={(e) => setSku(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-mono" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-medium mb-1">Order Qty</label>
                <input type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 tabular-nums" />
              </div>
              <div>
                <label className="block font-medium mb-1">Dest Zip</label>
                <input value={zip} onChange={(e) => setZip(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-mono" />
              </div>
            </div>
            <div>
              <label className="block font-medium mb-1">Sales Channel</label>
              <select value={channel} onChange={(e) => setChannel(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2">
                <option>Amazon Prime</option>
                <option>Shopify D2C</option>
                <option>B2B Wholesale</option>
              </select>
            </div>
            <button
              type="button"
              onClick={async () => {
                try {
                  await omsIntelligenceApi.simulateAtp({ sku, quantity: qty, destinationZip: zip, channel });
                  notify('ATP Simulation Complete', `Winner: WH-NJ-01 for ${qty}x ${sku} to ${zip} (${channel}).`, 'info', false);
                } catch {
                  notify('ATP Simulation Complete (UI Demo)', `Winner: WH-NJ-01 for ${qty}x ${sku} to ${zip} (${channel}).`, 'info', true);
                }
              }}
              className="w-full py-2 rounded bg-brand-primary text-white font-medium"
            >
              Run Routing Simulation
            </button>
          </div>
        </div>

        <div className="xl:col-span-2 rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-4">
          <h2 className="font-headline text-sm font-semibold">Candidate Fulfillment Nodes Evaluation</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <th className="py-2 pr-3 font-semibold">Facility Node</th>
                  <th className="py-2 pr-3 font-semibold">Net ATP</th>
                  <th className="py-2 pr-3 font-semibold">Distance</th>
                  <th className="py-2 pr-3 font-semibold">Est. Freight</th>
                  <th className="py-2 pr-3 font-semibold">Promise ETA</th>
                  <th className="py-2 pr-3 font-semibold">Score</th>
                  <th className="py-2 font-semibold">Decision</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map((c) => (
                  <tr key={c.node} className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <td className="py-2.5 pr-3 font-medium">{c.node}</td>
                    <td className="py-2.5 pr-3 font-mono">{c.atp}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{c.distance}</td>
                    <td className="py-2.5 pr-3 font-mono">{c.estCost}</td>
                    <td className="py-2.5 pr-3">{c.eta}</td>
                    <td className="py-2.5 pr-3 font-mono font-semibold">{c.score}</td>
                    <td className="py-2.5"><StatusBadge status={c.selected ? 'WINNER' : 'ELIGIBLE'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="font-headline text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant pt-2">
            Channel Safety Stock Buffers
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <th className="py-2 pr-3 font-semibold">Channel</th>
                  <th className="py-2 pr-3 font-semibold">Pool Share %</th>
                  <th className="py-2 pr-3 font-semibold">Safety Buffer (Units)</th>
                  <th className="py-2 font-semibold">Max Daily Cap</th>
                </tr>
              </thead>
              <tbody>
                {buffers.map((b) => (
                  <tr key={b.channel} className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <td className="py-2 pr-3 font-medium">{b.channel}</td>
                    <td className="py-2 pr-3 font-mono">{b.allocationPct}%</td>
                    <td className="py-2 pr-3">
                      <input
                        type="number"
                        value={b.safetyBufferUnits}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setBuffers((p) => p.map((x) => (x.channel === b.channel ? { ...x, safetyBufferUnits: v } : x)));
                        }}
                        className="w-20 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2 py-1 font-mono"
                      />
                    </td>
                    <td className="py-2 font-mono">{b.maxDailyCap}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. CSR Order Modification, Backorder & Drop-Ship Console                   */
/* -------------------------------------------------------------------------- */

export const OmsCsrExceptionsPage: React.FC = () => {
  const { notify } = useApp();
  const [editModal, setEditModal] = useState<string | null>(null);
  const [newAddress, setNewAddress] = useState('742 Evergreen Terrace, Newark, NJ 07102');
  const [exceptions, setExceptions] = useState([
    { id: 'ex-1', order: 'ORD-984231', customer: 'Claire Bennett', issue: 'BACKORDER_AGING (48h)', sku: 'SKU-ANKER-737', qty: 4, address: '188 Mercer St, NY 10012', status: 'EXCEPTION' },
    { id: 'ex-2', order: 'ORD-984228', customer: 'Apex Retail LLC', issue: 'ADDRESS_HOLD', sku: 'SKU-WH1000XM5', qty: 12, address: 'Invalid Suite #', status: 'ON_HOLD' },
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="CSR Order Exceptions, Backorders & Drop-Ship"
        subtitle="Pre-dispatch address corrections, backorder aging resolution, and automated vendor drop-ship PO routing"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Orders (OMS)', to: '/orders' }, { label: 'CSR Exceptions' }]}
      />

      <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-3">
        <h2 className="font-headline text-sm font-semibold">Active Order Exception Queue</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th className="py-2 pr-3 font-semibold">Order #</th>
                <th className="py-2 pr-3 font-semibold">Customer</th>
                <th className="py-2 pr-3 font-semibold">Exception Type</th>
                <th className="py-2 pr-3 font-semibold">SKU & Qty</th>
                <th className="py-2 pr-3 font-semibold">Shipping Address</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 text-right font-semibold">CSR Actions</th>
              </tr>
            </thead>
            <tbody>
              {exceptions.map((ex) => (
                <tr key={ex.id} className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  <td className="py-2.5 pr-3 font-mono text-brand-primary dark:text-dark-primary">{ex.order}</td>
                  <td className="py-2.5 pr-3 font-medium">{ex.customer}</td>
                  <td className="py-2.5 pr-3 font-mono">{ex.issue}</td>
                  <td className="py-2.5 pr-3 font-mono">{ex.sku} × {ex.qty}</td>
                  <td className="py-2.5 pr-3">{ex.address}</td>
                  <td className="py-2.5 pr-3"><StatusBadge status={ex.status} /></td>
                  <td className="py-2.5 text-right space-x-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setNewAddress(ex.address);
                        setEditModal(ex.id);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs"
                    >
                      <Edit3 className="w-3 h-3" /> Edit Address
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setExceptions((p) => p.map((x) => (x.id === ex.id ? { ...x, status: 'DROPSHIP_PO_SENT' } : x)));
                        try {
                          await omsIntelligenceApi.routeDropShip(ex.id);
                          notify('Drop-Ship PO Dispatched', `Supplier PO created for ${ex.order}.`, 'success', false);
                        } catch {
                          notify('Drop-Ship PO Dispatched (UI Demo)', `Supplier PO created for ${ex.order}.`, 'success', true);
                        }
                      }}
                      className="px-2.5 py-1 rounded bg-brand-primary text-white text-xs"
                    >
                      Route Drop-Ship
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={Boolean(editModal)} title="CSR Shipping Address Correction" onClose={() => setEditModal(null)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setExceptions((p) => p.map((x) => (x.id === editModal ? { ...x, address: newAddress, status: 'RELEASED' } : x)));
            setEditModal(null);
            notify('Order Address Updated (UI Demo)', 'Order released back to OMS allocation.', 'success', true);
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Verified Shipping Address</label>
            <input required value={newAddress} onChange={(e) => setNewAddress(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditModal(null)} className="px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs">Cancel</button>
            <button type="submit" className="px-4 py-1.5 rounded bg-brand-primary text-white text-xs font-medium">Save & Release</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. NDR & RTO Control Tower                                                 */
/* -------------------------------------------------------------------------- */

export const LogisticsNdrRtoPage: React.FC = () => {
  const { notify } = useApp();
  const [ndrs, setNdrs] = useState([
    { id: 'ndr-1', awb: 'DLV-8849201', order: 'ORD-984190', carrier: 'Delhivery Express', reason: 'Customer Unavailable / Door Locked', attempts: 2, phone: '+1 (973) 555-0148', status: 'NDR_OPEN' },
    { id: 'ndr-2', awb: 'BLD-4410294', order: 'ORD-984172', carrier: 'Blue Dart Air', reason: 'Incomplete Address / Landmark Missing', attempts: 1, phone: '+1 (212) 555-0192', status: 'REATTEMPT_SCHEDULED' },
    { id: 'ndr-3', awb: 'FDX-9912041', order: 'ORD-984155', carrier: 'FedEx Ground', reason: 'COD Refused at Doorstep', attempts: 3, phone: '+1 (415) 555-0183', status: 'RTO_INITIATED' },
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="NDR & RTO Control Tower"
        subtitle="Manage Non-Delivery Reports (NDR), trigger customer re-attempt confirmations, and control Return-to-Origin (RTO)"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Logistics (TMS)', to: '/logistics' }, { label: 'NDR & RTO' }]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title="Open NDRs" value={String(ndrs.filter((n) => n.status === 'NDR_OPEN').length)} icon={<PhoneCall className="w-4 h-4" />} />
        <KpiCard title="Re-Attempts Scheduled" value={String(ndrs.filter((n) => n.status === 'REATTEMPT_SCHEDULED').length)} icon={<RefreshCw className="w-4 h-4" />} />
        <KpiCard title="RTO In-Transit" value={String(ndrs.filter((n) => n.status === 'RTO_INITIATED').length)} icon={<RotateCcw className="w-4 h-4" />} />
      </div>

      <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th className="py-2 pr-3 font-semibold">AWB / Order</th>
                <th className="py-2 pr-3 font-semibold">Carrier</th>
                <th className="py-2 pr-3 font-semibold">NDR Reason</th>
                <th className="py-2 pr-3 font-semibold">Attempts</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {ndrs.map((n) => (
                <tr key={n.id} className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  <td className="py-2.5 pr-3">
                    <div className="font-mono text-brand-primary dark:text-dark-primary">{n.awb}</div>
                    <div className="text-[11px] font-mono text-light-on-surface-variant">{n.order} · {n.phone}</div>
                  </td>
                  <td className="py-2.5 pr-3 font-medium">{n.carrier}</td>
                  <td className="py-2.5 pr-3">{n.reason}</td>
                  <td className="py-2.5 pr-3 tabular-nums">{n.attempts}</td>
                  <td className="py-2.5 pr-3"><StatusBadge status={n.status} /></td>
                  <td className="py-2.5 text-right space-x-1.5">
                    {n.status !== 'RTO_INITIATED' && (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            setNdrs((p) => p.map((x) => (x.id === n.id ? { ...x, status: 'REATTEMPT_SCHEDULED' } : x)));
                            try {
                              await logisticsExtApi.scheduleNdrReattempt(n.id);
                              notify('Re-Attempt Requested', `Carrier notified to re-attempt ${n.awb}.`, 'success', false);
                            } catch {
                              notify('Re-Attempt Requested (UI Demo)', `Carrier notified to re-attempt ${n.awb}.`, 'success', true);
                            }
                          }}
                          className="px-2.5 py-1 rounded bg-brand-primary text-white text-xs"
                        >
                          Re-Attempt
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            setNdrs((p) => p.map((x) => (x.id === n.id ? { ...x, status: 'RTO_INITIATED' } : x)));
                            try {
                              await logisticsExtApi.convertNdrToRto(n.id);
                              notify('Converted to RTO', `${n.awb} returning to origin warehouse.`, 'warning', false);
                            } catch {
                              notify('Converted to RTO (UI Demo)', `${n.awb} returning to origin warehouse.`, 'warning', true);
                            }
                          }}
                          className="px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs"
                        >
                          Convert RTO
                        </button>
                      </>
                    )}
                  </td>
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
/* 4. Store Endless Aisle & BORIS (Buy Online, Return in Store)               */
/* -------------------------------------------------------------------------- */

export const StoreEndlessAisleBorisPage: React.FC = () => {
  const { notify } = useApp();
  const [tab, setTab] = useState<'endless' | 'boris'>('endless');
  const [sku, setSku] = useState('SKU-WH1000XM5');
  const [customerEmail, setCustomerEmail] = useState('');
  const [borisOrder, setBorisOrder] = useState('ORD-984210');

  return (
    <div className="space-y-5">
      <PageHeader
        title="Store Endless Aisle & BORIS"
        subtitle="Associate-assisted Endless Aisle ship-to-home ordering and instant Buy Online, Return in Store (BORIS)"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Customers & Portals', to: '/customers' }, { label: 'Endless Aisle & BORIS' }]}
      />

      <div className="flex gap-2 border-b border-light-outline-variant dark:border-dark-outline-variant pb-2">
        <button
          type="button"
          onClick={() => setTab('endless')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium ${tab === 'endless' ? 'bg-brand-primary text-white' : 'bg-light-surface-container-low dark:bg-dark-surface-container'}`}
        >
          <ShoppingBag className="w-3.5 h-3.5" /> Endless Aisle Order
        </button>
        <button
          type="button"
          onClick={() => setTab('boris')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium ${tab === 'boris' ? 'bg-brand-primary text-white' : 'bg-light-surface-container-low dark:bg-dark-surface-container'}`}
        >
          <Store className="w-3.5 h-3.5" /> BORIS Instant Return
        </button>
      </div>

      {tab === 'endless' ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            notify('Endless Aisle Order Placed (UI Demo)', `${sku} shipped from WH-NJ-01 to customer.`, 'success', true);
            setCustomerEmail('');
          }}
          className="max-w-xl rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-4 text-xs"
        >
          <h2 className="font-headline text-sm font-semibold flex items-center gap-2">
            <Truck className="w-4 h-4 text-brand-primary dark:text-dark-primary" /> Ship-to-Home from Network DC (Out-of-Stock in Store)
          </h2>
          <div>
            <label className="block font-medium mb-1">SKU</label>
            <input value={sku} onChange={(e) => setSku(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-mono" />
          </div>
          <div>
            <label className="block font-medium mb-1">Customer Email</label>
            <input required type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} placeholder="shopper@example.com" className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2" />
          </div>
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-brand-primary text-white font-medium">
            <CheckCircle2 className="w-4 h-4" /> Place Endless Aisle Order
          </button>
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            notify('BORIS Return Restocked (UI Demo)', `${borisOrder} refunded & restocked into STR-NYC-01.`, 'success', true);
          }}
          className="max-w-xl rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-4 text-xs"
        >
          <h2 className="font-headline text-sm font-semibold flex items-center gap-2">
            <Sliders className="w-4 h-4 text-brand-primary dark:text-dark-primary" /> In-Store BORIS Inspection & Instant Refund
          </h2>
          <div>
            <label className="block font-medium mb-1">Original Online Order #</label>
            <input required value={borisOrder} onChange={(e) => setBorisOrder(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-mono" />
          </div>
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-brand-primary text-white font-medium">
            <CheckCircle2 className="w-4 h-4" /> Restock to Store & Issue Refund
          </button>
        </form>
      )}
    </div>
  );
};

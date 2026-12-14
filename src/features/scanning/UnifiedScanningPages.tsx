import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  AlertTriangle,
  Barcode,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  PackageCheck,
  Plus,
  ScanLine,
  Sliders,
  Truck,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { useApp } from '../../app/AppContext';
import { scanningApi } from '../../api/services';

const SCAN_TABS = [
  { to: '/scanning', label: 'Scan Workstation', end: true },
  { to: '/scanning/receiving', label: 'Inbound Receiving' },
  { to: '/scanning/put-away', label: 'Put-away' },
  { to: '/scanning/pick-pack', label: 'Pick & Pack' },
  { to: '/scanning/cycle-count', label: 'Cycle Counting' },
  { to: '/scanning/devices', label: 'Device Mgmt' },
];

const ScanSubNav: React.FC = () => (
  <div className="flex flex-wrap gap-1.5 border-b border-light-outline-variant dark:border-dark-outline-variant pb-3">
    {SCAN_TABS.map((t) => (
      <NavLink
        key={t.to}
        to={t.to}
        end={t.end}
        className={({ isActive }) =>
          `px-3 py-1.5 rounded text-xs font-medium transition-colors ${
            isActive
              ? 'bg-brand-primary text-white'
              : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
          }`
        }
      >
        {t.label}
      </NavLink>
    ))}
  </div>
);

/* -------------------------------------------------------------------------- */
/* 1. Unified Scan Workstation                                                */
/* -------------------------------------------------------------------------- */

export const ScanWorkstationPage: React.FC = () => {
  const { notify } = useApp();
  const [barcode, setBarcode] = useState('0190199384712');
  const [cameraActive, setCameraActive] = useState(false);
  const [history, setHistory] = useState([
    { id: 'sc-1', ts: '00:12:41', barcode: '0190199384712', sku: 'SKU-WH1000XM5 · Sony WH-1000XM5', loc: 'FP-A-01-02', device: 'Zebra DS3678', status: 'VERIFIED' },
    { id: 'sc-2', ts: '00:10:18', barcode: '003849102948571204', sku: 'LPN-88210 · Master Carton', loc: 'DOCK-04', device: 'Honeywell CT47', status: 'VERIFIED' },
    { id: 'sc-3', ts: '00:07:05', barcode: '097855178921', sku: 'SKU-MXM3S-BLK · Logitech MX Master 3S', loc: 'FP-A-03-04', device: 'Zebra DS3678', status: 'VERIFIED' },
  ]);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = barcode.trim();
    if (!code) return;
    setHistory((p) => [
      {
        id: `sc-${Date.now()}`,
        ts: new Date().toTimeString().slice(0, 8),
        barcode: code,
        sku: code.startsWith('003') ? 'LPN-PALLET · Inbound SSCC-18' : 'SKU-WH1000XM5 · Sony WH-1000XM5',
        loc: 'WH-NJ-01 · STAGE-01',
        device: 'Zebra DS3678 (HID)',
        status: 'VERIFIED',
      },
      ...p,
    ]);
    try {
      await scanningApi.recordScan({ barcode: code, workflowMode: 'WORKSTATION', deviceCode: 'Zebra DS3678' });
      notify('Barcode Scanned', `Decoded ${code} on Zebra DS3678.`, 'success', false);
    } catch {
      notify('Barcode Scanned (UI Demo)', `Decoded ${code} on Zebra DS3678.`, 'success', true);
    }
    setBarcode('');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Unified Scan Workstation"
        subtitle="Multi-modal HID/Bluetooth/Optical barcode, GTIN-14, and GS1 SSCC-18 scan station"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Unified Scanning' }]}
      />
      <ScanSubNav />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-4">
          <h2 className="font-headline text-sm font-semibold flex items-center gap-2">
            <Barcode className="w-4 h-4 text-brand-primary dark:text-dark-primary" /> Active Barcode / GTIN / LPN Input
          </h2>
          <form onSubmit={handleScan} className="flex flex-wrap gap-2">
            <input
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="Scan or type GTIN / LPN / SKU barcode and press Enter..."
              className="flex-1 min-w-[240px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono"
            />
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium">
              <ScanLine className="w-4 h-4" /> Process Scan
            </button>
          </form>

          <div className="p-3.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
            <div className="text-[11px] font-mono text-brand-primary dark:text-dark-primary">LAST MATCHED ITEM</div>
            <h3 className="font-headline text-sm font-semibold mt-0.5">
              Sony WH-1000XM5 Wireless Noise-Canceling Headphones (Midnight Black)
            </h3>
            <div className="grid grid-cols-3 gap-3 mt-2 text-xs">
              <div><span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">SKU:</span> <span className="font-mono">SKU-WH1000XM5</span></div>
              <div><span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Bin:</span> <span className="font-mono">FP-A-01-02</span></div>
              <div><span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">On Hand:</span> <span className="font-mono font-semibold">412 units</span></div>
            </div>
          </div>

          <div>
            <h3 className="font-headline text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">
              Recent Scan History
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <th className="py-2 pr-3 font-semibold">Timestamp</th>
                    <th className="py-2 pr-3 font-semibold">Scanned Barcode</th>
                    <th className="py-2 pr-3 font-semibold">SKU & Product</th>
                    <th className="py-2 pr-3 font-semibold">Location</th>
                    <th className="py-2 pr-3 font-semibold">Device</th>
                    <th className="py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.id} className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                      <td className="py-2 pr-3 font-mono">{h.ts}</td>
                      <td className="py-2 pr-3 font-mono text-brand-primary dark:text-dark-primary">{h.barcode}</td>
                      <td className="py-2 pr-3">{h.sku}</td>
                      <td className="py-2 pr-3 font-mono">{h.loc}</td>
                      <td className="py-2 pr-3">{h.device}</td>
                      <td className="py-2"><StatusBadge status={h.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-2">
            <h2 className="font-headline text-sm font-semibold flex items-center gap-2">
              <Cpu className="w-4 h-4 text-semantic-success" /> Connected Scanner
            </h2>
            <div className="text-xs space-y-1">
              <div className="font-medium">Zebra DS3678 Ultra-Rugged (Bluetooth HID)</div>
              <div className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Battery: 92% · Suffix: CR/LF · Latency: 12ms</div>
            </div>
          </div>

          <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-3">
            <h2 className="font-headline text-sm font-semibold flex items-center gap-2">
              <Camera className="w-4 h-4 text-brand-primary dark:text-dark-primary" /> Optical Camera Scanner
            </h2>
            <div className="h-32 rounded border border-dashed border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {cameraActive ? 'Optical Viewfinder Active (1D / QR / DataMatrix)' : 'Camera Standby'}
            </div>
            <button
              type="button"
              onClick={() => {
                setCameraActive((v) => !v);
                notify('Optical Scanner Toggled (UI Demo)', !cameraActive ? 'Camera viewfinder enabled.' : 'Camera paused.', 'info', true);
              }}
              className="w-full py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium"
            >
              {cameraActive ? 'Stop Camera' : 'Enable Camera Viewfinder'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Inbound Receiving (Unified Scanning)                                    */
/* -------------------------------------------------------------------------- */

export const ScanInboundReceivingPage: React.FC = () => {
  const { notify } = useApp();
  const [scanInput, setScanInput] = useState('');
  const [lines, setLines] = useState([
    { id: 'rl-1', sku: 'SKU-WH1000XM5', name: 'Sony WH-1000XM5', gtinBatch: '0190199384712 · LOT-26A', expected: 40, received: 38, damaged: 1, rejected: 0, exception: '1 carton crushed' },
    { id: 'rl-2', sku: 'SKU-MXM3S-BLK', name: 'Logitech MX Master 3S', gtinBatch: '097855178921 · LOT-26B', expected: 60, received: 60, damaged: 0, rejected: 0, exception: '—' },
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Inbound Receiving & GRN Verification"
        subtitle="Scan Carton LPN or Product Barcode against ASN-88210 before confirming Goods Receipt Note"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Unified Scanning', to: '/scanning' }, { label: 'Inbound Receiving' }]}
      />
      <ScanSubNav />

      <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-headline text-sm font-semibold flex items-center gap-2">
            <Truck className="w-4 h-4 text-brand-primary dark:text-dark-primary" /> Scan Carton LPN or Product Barcode
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setLines((p) => p.map((l, idx) => (idx === 0 && l.received < l.expected ? { ...l, received: l.received + 1 } : l)));
              notify('Unit Scanned (UI Demo)', `Incremented received count (${scanInput || '0190199384712'}).`, 'info', true);
              setScanInput('');
            }}
            className="flex gap-2"
          >
            <input
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder="Scan LPN or GTIN..."
              className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-1.5 text-xs font-mono"
            />
            <button type="submit" className="px-3 py-1.5 rounded bg-brand-primary text-white text-xs font-medium">Scan +1</button>
          </form>
        </div>

        <h3 className="font-headline text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
          ASN Line Items — Expected vs. Received
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th className="py-2 pr-3 font-semibold">SKU & Product</th>
                <th className="py-2 pr-3 font-semibold">GTIN / Batch</th>
                <th className="py-2 pr-3 font-semibold">Expected</th>
                <th className="py-2 pr-3 font-semibold">Received</th>
                <th className="py-2 pr-3 font-semibold">Damaged</th>
                <th className="py-2 pr-3 font-semibold">Rejected</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 font-semibold">Exception</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => {
                const status = l.received + l.damaged >= l.expected ? 'MATCHED' : 'IN_PROGRESS';
                return (
                  <tr key={l.id} className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <td className="py-2.5 pr-3">
                      <div className="font-mono font-medium text-brand-primary dark:text-dark-primary">{l.sku}</div>
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">{l.name}</div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono">{l.gtinBatch}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{l.expected}</td>
                    <td className="py-2.5 pr-3 tabular-nums font-semibold">{l.received}</td>
                    <td className="py-2.5 pr-3 tabular-nums text-semantic-warning">{l.damaged}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{l.rejected}</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={status} /></td>
                    <td className="py-2.5 text-light-on-surface-variant dark:text-dark-on-surface-variant">{l.exception}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => notify('GRN Confirmed (UI Demo)', 'Goods Receipt Note posted to WMS & IMS.', 'success', true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium"
          >
            <CheckCircle2 className="w-4 h-4" /> Confirm Goods Receipt Note
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Directed Put-away Scanning                                              */
/* -------------------------------------------------------------------------- */

export const ScanPutawayPage: React.FC = () => {
  const { notify } = useApp();
  const [lpnScan, setLpnScan] = useState('LPN-9012');
  const [binScan, setBinScan] = useState('FP-A-01-02');
  const [queue, setQueue] = useState([
    { id: 'pa-1', lpn: 'LPN-9012', sku: 'SKU-WH1000XM5 · Sony WH-1000XM5', qty: 24, suggestedBin: 'FP-A-01-02', scannedBin: '—', status: 'PENDING' },
    { id: 'pa-2', lpn: 'LPN-9013', sku: 'SKU-MXM3S-BLK · Logitech MX Master 3S', qty: 40, suggestedBin: 'FP-A-03-04', scannedBin: 'FP-A-03-04', status: 'COMPLETED' },
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Directed Put-away Scanning"
        subtitle="2-Step Rapid Put-away Verification: scan LPN then confirm suggested storage bin"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Unified Scanning', to: '/scanning' }, { label: 'Put-away' }]}
      />
      <ScanSubNav />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-3">
          <h2 className="font-headline text-sm font-semibold">2-Step Rapid Put-away Verification</h2>
          <div className="p-3 rounded bg-brand-primary/10 text-xs">
            <div className="text-[11px] font-semibold uppercase text-brand-primary dark:text-dark-primary">Suggested Storage Location</div>
            <div className="font-mono text-base font-bold mt-0.5">FP-A-01-02 · Golden Zone</div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Step 1: Scan LPN / Carton</label>
            <input value={lpnScan} onChange={(e) => setLpnScan(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Step 2: Scan Destination Bin</label>
            <input value={binScan} onChange={(e) => setBinScan(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs font-mono" />
          </div>
          <button
            type="button"
            onClick={() => {
              const lpn = lpnScan.trim().toUpperCase();
              const bin = binScan.trim().toUpperCase();
              if (!lpn || !bin) {
                notify('Scan Required', 'Please scan both LPN and destination bin.', 'warning', true);
                return;
              }
              setQueue((p) => p.map((q) => (q.lpn === lpn ? { ...q, scannedBin: bin, status: 'COMPLETED' } : q)));
              notify('Put-away Confirmed (UI Demo)', `${lpn} placed into ${bin}.`, 'success', true);
            }}
            className="w-full py-2 rounded bg-brand-primary text-white text-xs font-medium"
          >
            Confirm Put-away
          </button>
        </div>

        <div className="xl:col-span-2 rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-3">
          <h2 className="font-headline text-sm font-semibold">Staging-to-Bin Put-away Queue</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <th className="py-2 pr-3 font-semibold">LPN / Carton</th>
                  <th className="py-2 pr-3 font-semibold">SKU & Product</th>
                  <th className="py-2 pr-3 font-semibold">Qty</th>
                  <th className="py-2 pr-3 font-semibold">Suggested Bin</th>
                  <th className="py-2 pr-3 font-semibold">Scanned Bin</th>
                  <th className="py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {queue.map((q) => (
                  <tr key={q.id} className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <td className="py-2.5 pr-3 font-mono font-medium text-brand-primary dark:text-dark-primary">{q.lpn}</td>
                    <td className="py-2.5 pr-3">{q.sku}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{q.qty}</td>
                    <td className="py-2.5 pr-3 font-mono">{q.suggestedBin}</td>
                    <td className="py-2.5 pr-3 font-mono">{q.scannedBin}</td>
                    <td className="py-2.5"><StatusBadge status={q.status} /></td>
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
/* 4. Picking & Packing Verification                                          */
/* -------------------------------------------------------------------------- */

export const ScanPickingPackingPage: React.FC = () => {
  const { notify } = useApp();
  const [pickLines, setPickLines] = useState([
    { id: 'pk-1', bin: 'FP-A-01-02', sku: 'SKU-WH1000XM5 · Sony WH-1000XM5', gtin: '0190199384712', required: 2, scanned: 2 },
    { id: 'pk-2', bin: 'FP-A-03-04', sku: 'SKU-MXM3S-BLK · Logitech MX Master 3S', gtin: '097855178921', required: 3, scanned: 1 },
  ]);

  const totalReq = pickLines.reduce((s, l) => s + l.required, 0);
  const totalScanned = pickLines.reduce((s, l) => s + l.scanned, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Picking & Packing Verification"
        subtitle="Wave WAVE-8842 · Order ORD-984210 — real-time GTIN pick confirmation and carton readiness"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Unified Scanning', to: '/scanning' }, { label: 'Pick & Pack' }]}
      />
      <ScanSubNav />

      <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-sm font-semibold">Wave WAVE-8842 · Order ORD-984210</h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Packing Readiness: <span className="font-mono font-semibold">{totalScanned} / {totalReq} units verified</span>
            </p>
          </div>
          <button
            type="button"
            disabled={totalScanned < totalReq}
            onClick={() => notify('Carton Sealed & Label Printed (UI Demo)', 'ORD-984210 ready for carrier manifest.', 'success', true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-brand-primary text-white text-xs font-medium disabled:opacity-50"
          >
            <PackageCheck className="w-4 h-4" /> Complete Packing & Print Label
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th className="py-2 pr-3 font-semibold">Bin Location</th>
                <th className="py-2 pr-3 font-semibold">SKU & Product</th>
                <th className="py-2 pr-3 font-semibold">GTIN</th>
                <th className="py-2 pr-3 font-semibold">Required</th>
                <th className="py-2 pr-3 font-semibold">Scanned</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 text-right font-semibold">Scan</th>
              </tr>
            </thead>
            <tbody>
              {pickLines.map((l) => {
                const done = l.scanned >= l.required;
                return (
                  <tr key={l.id} className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <td className="py-2.5 pr-3 font-mono font-semibold text-brand-primary dark:text-dark-primary">{l.bin}</td>
                    <td className="py-2.5 pr-3">{l.sku}</td>
                    <td className="py-2.5 pr-3 font-mono">{l.gtin}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{l.required}</td>
                    <td className="py-2.5 pr-3 tabular-nums font-semibold">{l.scanned}</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={done ? 'PICKED' : 'IN_PROGRESS'} /></td>
                    <td className="py-2.5 text-right">
                      {!done && (
                        <button
                          type="button"
                          onClick={() => setPickLines((p) => p.map((x) => (x.id === l.id ? { ...x, scanned: x.scanned + 1 } : x)))}
                          className="px-2.5 py-1 rounded bg-brand-primary text-white text-xs"
                        >
                          Scan +1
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
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. Cycle Counting & Audit                                                  */
/* -------------------------------------------------------------------------- */

export const ScanCycleCountingPage: React.FC = () => {
  const { notify } = useApp();
  const [counts, setCounts] = useState([
    { id: 'cc-1', bin: 'FP-A-01-02', sku: 'SKU-WH1000XM5 · Sony WH-1000XM5', expected: 120, actual: 118, status: 'VARIANCE' },
    { id: 'cc-2', bin: 'FP-A-03-04', sku: 'SKU-MXM3S-BLK · Logitech MX Master 3S', expected: 85, actual: 85, status: 'MATCHED' },
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Cycle Counting & Audit"
        subtitle="Expected vs. Actual Stock Count verification with variance reconciliation"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Unified Scanning', to: '/scanning' }, { label: 'Cycle Counting' }]}
      />
      <ScanSubNav />

      <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-sm font-semibold flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-brand-primary dark:text-dark-primary" /> Expected vs. Actual Stock Count
          </h2>
          <button
            type="button"
            onClick={() => notify('Cycle Count Submitted (UI Demo)', 'Variance adjustments queued for Inventory Controller approval.', 'success', true)}
            className="px-3.5 py-1.5 rounded bg-brand-primary text-white text-xs font-medium"
          >
            Submit Audit Variance
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th className="py-2 pr-3 font-semibold">Bin Location</th>
                <th className="py-2 pr-3 font-semibold">SKU & Product</th>
                <th className="py-2 pr-3 font-semibold">Expected</th>
                <th className="py-2 pr-3 font-semibold">Actual</th>
                <th className="py-2 pr-3 font-semibold">Variance</th>
                <th className="py-2 font-semibold">Audit Status</th>
              </tr>
            </thead>
            <tbody>
              {counts.map((c) => {
                const variance = c.actual - c.expected;
                return (
                  <tr key={c.id} className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <td className="py-2.5 pr-3 font-mono font-semibold text-brand-primary dark:text-dark-primary">{c.bin}</td>
                    <td className="py-2.5 pr-3">{c.sku}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{c.expected}</td>
                    <td className="py-2.5 pr-3">
                      <input
                        type="number"
                        min={0}
                        value={c.actual}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value));
                          setCounts((p) =>
                            p.map((x) =>
                              x.id === c.id ? { ...x, actual: val, status: val === x.expected ? 'MATCHED' : 'VARIANCE' } : x,
                            ),
                          );
                        }}
                        className="w-20 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2 py-1 text-xs font-mono tabular-nums"
                      />
                    </td>
                    <td className={`py-2.5 pr-3 font-mono font-semibold ${variance !== 0 ? 'text-semantic-error' : 'text-semantic-success'}`}>
                      {variance > 0 ? `+${variance}` : variance}
                    </td>
                    <td className="py-2.5">
                      {variance !== 0 ? (
                        <span className="inline-flex items-center gap-1 text-semantic-warning font-medium">
                          <AlertTriangle className="w-3.5 h-3.5" /> VARIANCE
                        </span>
                      ) : (
                        <StatusBadge status="MATCHED" />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. Scan Device & Hardware Management                                       */
/* -------------------------------------------------------------------------- */

export const ScanDeviceManagementPage: React.FC = () => {
  const { notify } = useApp();
  const [devices, setDevices] = useState([
    { id: 'SCN-NJ-001', model: 'Zebra DS3678-SR', category: 'Rugged 2D Handheld', warehouse: 'WH-NJ-01', lastActivity: '2 mins ago', status: 'ONLINE', autoEnter: true, beepVolume: 'High' },
    { id: 'SCN-NJ-002', model: 'Honeywell CT47', category: 'Android Mobile Computer', warehouse: 'WH-NJ-01', lastActivity: '14 mins ago', status: 'ONLINE', autoEnter: true, beepVolume: 'Medium' },
    { id: 'SCN-NV-004', model: 'Zebra MC9300', category: 'Long-Range Forklift Mount', warehouse: 'WH-NV-02', lastActivity: '3 hrs ago', status: 'OFFLINE', autoEnter: false, beepVolume: 'High' },
  ]);
  const [selectedId, setSelectedId] = useState('SCN-NJ-001');
  const [modalOpen, setModalOpen] = useState(false);
  const [newModel, setNewModel] = useState('');

  const selected = devices.find((d) => d.id === selectedId) ?? devices[0];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Scan Device & Hardware Management"
        subtitle="Manage connected Zebra/Honeywell RF scanners, optical terminals, and firmware profiles"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Unified Scanning', to: '/scanning' }, { label: 'Device Management' }]}
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium"
          >
            <Plus className="w-4 h-4" /> Pair Scanner
          </button>
        }
      />
      <ScanSubNav />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-3">
          <h2 className="font-headline text-sm font-semibold">Connected Hardware Fleet</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <th className="py-2 pr-3 font-semibold">Device ID & Model</th>
                  <th className="py-2 pr-3 font-semibold">Category</th>
                  <th className="py-2 pr-3 font-semibold">Assigned Warehouse</th>
                  <th className="py-2 pr-3 font-semibold">Last Activity</th>
                  <th className="py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((d) => (
                  <tr
                    key={d.id}
                    onClick={() => setSelectedId(d.id)}
                    className={`border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 cursor-pointer ${
                      selected?.id === d.id
                        ? 'bg-brand-primary/8 dark:bg-dark-primary/10'
                        : 'hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                    }`}
                  >
                    <td className="py-2.5 pr-3">
                      <div className="font-mono font-semibold text-brand-primary dark:text-dark-primary">{d.id}</div>
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">{d.model}</div>
                    </td>
                    <td className="py-2.5 pr-3">{d.category}</td>
                    <td className="py-2.5 pr-3 font-mono">{d.warehouse}</td>
                    <td className="py-2.5 pr-3">{d.lastActivity}</td>
                    <td className="py-2.5"><StatusBadge status={d.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {selected && (
          <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 space-y-4">
            <h2 className="font-headline text-sm font-semibold flex items-center gap-2">
              <Sliders className="w-4 h-4 text-brand-primary dark:text-dark-primary" /> Configure Device · {selected.id}
            </h2>
            <div className="space-y-3 text-xs">
              <label className="flex items-center justify-between">
                <span>Append Auto-Enter (CR/LF)</span>
                <input
                  type="checkbox"
                  checked={selected.autoEnter}
                  onChange={() =>
                    setDevices((p) => p.map((d) => (d.id === selected.id ? { ...d, autoEnter: !d.autoEnter } : d)))
                  }
                />
              </label>
              <div>
                <label className="block mb-1">Audio Feedback Volume</label>
                <select
                  value={selected.beepVolume}
                  onChange={(e) =>
                    setDevices((p) => p.map((d) => (d.id === selected.id ? { ...d, beepVolume: e.target.value } : d)))
                  }
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1.5 text-xs"
                >
                  <option>High</option>
                  <option>Medium</option>
                  <option>Low</option>
                  <option>Mute</option>
                </select>
              </div>
            </div>
            <button
              type="button"
              onClick={() => notify('Device Profile Pushed (UI Demo)', `Configuration synced to ${selected.id}.`, 'success', true)}
              className="w-full py-2 rounded bg-brand-primary text-white text-xs font-medium"
            >
              Push Configuration
            </button>
          </div>
        )}
      </div>

      <Modal open={modalOpen} title="Pair New Scan Device" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const id = `SCN-NJ-${Math.floor(100 + Math.random() * 899)}`;
            setDevices((p) => [
              { id, model: newModel || 'Zebra DS3678', category: 'Rugged 2D Handheld', warehouse: 'WH-NJ-01', lastActivity: 'Just now', status: 'ONLINE', autoEnter: true, beepVolume: 'High' },
              ...p,
            ]);
            setSelectedId(id);
            setModalOpen(false);
            try {
              await scanningApi.pairDevice({ model: newModel || 'Zebra DS3678', warehouseCode: 'WH-NJ-01' });
              notify('Scanner Paired', `${id} registered to WH-NJ-01.`, 'success', false);
            } catch {
              notify('Scanner Paired (UI Demo)', `${id} registered to WH-NJ-01.`, 'success', true);
            }
            setNewModel('');
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Hardware Model</label>
            <input required value={newModel} onChange={(e) => setNewModel(e.target.value)} placeholder="Zebra DS3678-ER" className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs">Cancel</button>
            <button type="submit" className="px-4 py-1.5 rounded bg-brand-primary text-white text-xs font-medium">Register Device</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

import React from 'react';
import { Printer, X } from 'lucide-react';
import type { PickingWave, SalesOrder, ShipmentRecord } from '../../types/domain';

export type PrintDocPayload =
  | { kind: 'AWB_LABEL'; order?: SalesOrder; shipment: ShipmentRecord }
  | { kind: 'INVOICE'; order: SalesOrder }
  | { kind: 'PICK_LIST'; wave: PickingWave; orders: SalesOrder[] }
  | { kind: 'MANIFEST'; manifestCode: string; shipments: ShipmentRecord[] };

interface PrintDocumentModalProps {
  doc: PrintDocPayload | null;
  onClose: () => void;
}

const BarcodeSvg: React.FC<{ value: string; height?: number }> = ({ value, height = 46 }) => {
  const bars: Array<{ x: number; w: number }> = [];
  let x = 2;
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    const w1 = (code % 3) + 1;
    const g1 = ((code >> 2) % 2) + 1;
    const w2 = ((code >> 3) % 2) + 1;
    bars.push({ x, w: w1 });
    x += w1 + g1;
    bars.push({ x, w: w2 });
    x += w2 + 2;
  }
  return (
    <div className="inline-flex flex-col items-center">
      <svg width={Math.min(340, x + 4)} height={height} viewBox={`0 0 ${x + 4} ${height}`} aria-label={`Barcode ${value}`}>
        {bars.map((b, idx) => (
          <rect key={idx} x={b.x} y={0} width={b.w} height={height} fill="#0F172A" />
        ))}
      </svg>
      <div className="font-mono text-[11px] tracking-[0.22em] text-slate-900 mt-1">{value}</div>
    </div>
  );
};

export const PrintDocumentModal: React.FC<PrintDocumentModalProps> = ({ doc, onClose }) => {
  if (!doc) return null;

  const titleMap: Record<PrintDocPayload['kind'], string> = {
    AWB_LABEL: '4×6 Carrier Shipping Label (AWB)',
    INVOICE: 'Packing Slip & Commercial GST Tax Invoice',
    PICK_LIST: 'Warehouse RF Pick List',
    MANIFEST: 'Carrier Dispatch Handover Manifest',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3">
          <div>
            <h3 className="font-headline text-sm font-semibold">{titleMap[doc.kind]}</h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Print-ready operational template — uses clean @media print layout
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Document
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close print preview"
              className="p-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto bg-slate-100 dark:bg-slate-900/70">
          <div
            id="nexus-print-surface"
            className="mx-auto bg-white text-slate-900 border border-slate-300 rounded shadow-sm p-6 max-w-2xl"
          >
            {doc.kind === 'AWB_LABEL' && (
              <div className="border-2 border-slate-900 p-4 space-y-4 max-w-md mx-auto">
                <div className="flex items-start justify-between border-b-2 border-slate-900 pb-3">
                  <div>
                    <div className="text-xl font-bold tracking-tight">{doc.shipment.carrier}</div>
                    <div className="text-xs font-semibold">{doc.shipment.service}</div>
                  </div>
                  <div className="text-right font-mono text-xs">
                    <div className="font-bold text-base">PREPAID</div>
                    <div>WT: {doc.shipment.weightKg.toFixed(1)} KG</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs border-b border-slate-300 pb-3">
                  <div>
                    <div className="font-bold text-[10px] text-slate-500">SHIP FROM</div>
                    <div className="font-semibold">{doc.order?.warehouse ?? 'Newark FC-02'}</div>
                    <div>Nexus SCM Fulfillment Park</div>
                    <div>Dock D-02, Gate 4</div>
                  </div>
                  <div>
                    <div className="font-bold text-[10px] text-slate-500">SHIP TO</div>
                    <div className="font-semibold">{doc.order?.customer ?? 'Enterprise Consignee'}</div>
                    <div>{doc.shipment.destination}</div>
                    <div>Order: {doc.shipment.orderNumber}</div>
                  </div>
                </div>

                <div className="text-center py-2 border-b border-slate-300">
                  <BarcodeSvg value={doc.shipment.awb} height={58} />
                </div>

                <div className="flex items-center justify-between text-xs font-mono">
                  <span>MNF: {doc.shipment.manifest}</span>
                  <span>BOX: {doc.order?.boxType ?? 'Std Carton'}</span>
                </div>
              </div>
            )}

            {doc.kind === 'INVOICE' && (
              <div className="space-y-5 text-xs">
                <div className="flex items-start justify-between border-b border-slate-300 pb-4">
                  <div>
                    <div className="text-lg font-bold text-slate-900">TAX INVOICE &amp; PACKING SLIP</div>
                    <div className="text-slate-600 mt-0.5">Global Retail Corp · GSTIN/EIN: 27AABCG4821K1Z5</div>
                    <div className="text-slate-600">Fulfillment Node: {doc.order.warehouse}</div>
                  </div>
                  <div className="text-right">
                    <BarcodeSvg value={doc.order.orderNumber} height={36} />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 border-b border-slate-200 pb-3">
                  <div>
                    <div className="font-semibold text-slate-500">Bill / Ship To</div>
                    <div className="font-semibold text-slate-900 mt-0.5">{doc.order.customer}</div>
                    <div className="text-slate-600">Channel: {doc.order.channel}</div>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-500">Order &amp; SLA</div>
                    <div className="font-mono mt-0.5">{doc.order.orderNumber}</div>
                    <div className="text-slate-600">Priority: {doc.order.priority}</div>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-500">Carrier Dispatch</div>
                    <div className="font-mono mt-0.5">{doc.order.awb ?? 'Pending Dispatch'}</div>
                    <div className="text-slate-600">{doc.order.carrier ?? 'Carrier Unassigned'}</div>
                  </div>
                </div>

                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-900 text-[11px] font-semibold">
                      <th className="py-2">SKU</th>
                      <th className="py-2">Description</th>
                      <th className="py-2 text-right">Qty</th>
                      <th className="py-2 text-right">Unit Price</th>
                      <th className="py-2 text-right">Tax (18%)</th>
                      <th className="py-2 text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {doc.order.lines.map((line) => {
                      const sub = line.qty * line.price;
                      const tax = sub * 0.18;
                      return (
                        <tr key={line.sku}>
                          <td className="py-2 font-mono">{line.sku}</td>
                          <td className="py-2">{line.name}</td>
                          <td className="py-2 text-right tabular-nums">{line.qty}</td>
                          <td className="py-2 text-right tabular-nums">${line.price.toFixed(2)}</td>
                          <td className="py-2 text-right tabular-nums">${tax.toFixed(2)}</td>
                          <td className="py-2 text-right tabular-nums font-medium">${(sub + tax).toFixed(2)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                <div className="flex justify-end pt-2 border-t border-slate-300">
                  <div className="w-60 space-y-1 tabular-nums">
                    <div className="flex justify-between">
                      <span>Subtotal:</span>
                      <span>${doc.order.totalAmount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>GST / Sales Tax (18%):</span>
                      <span>${(doc.order.totalAmount * 0.18).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-sm pt-1 border-t border-slate-900">
                      <span>Grand Total:</span>
                      <span>${(doc.order.totalAmount * 1.18).toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {doc.kind === 'PICK_LIST' && (
              <div className="space-y-4 text-xs">
                <div className="flex items-start justify-between border-b border-slate-900 pb-3">
                  <div>
                    <div className="text-lg font-bold">WAREHOUSE WAVE PICK LIST</div>
                    <div className="text-slate-600">
                      {doc.wave.warehouse} · {doc.wave.zone} · Strategy: {doc.wave.strategy}
                    </div>
                    <div className="text-slate-600">Picker Team: {doc.wave.pickerTeam}</div>
                  </div>
                  <BarcodeSvg value={doc.wave.waveNumber} height={38} />
                </div>

                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-900 font-semibold">
                      <th className="py-2">Order #</th>
                      <th className="py-2">SKU</th>
                      <th className="py-2">Item Name</th>
                      <th className="py-2 text-right">Pick Qty</th>
                      <th className="py-2 text-right">Picked Check</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {doc.orders.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-4 text-center text-slate-500">
                          Batch summary: {doc.wave.orders} orders · {doc.wave.units} total units in {doc.wave.zone}
                        </td>
                      </tr>
                    ) : (
                      doc.orders.flatMap((o) =>
                        o.lines.map((l) => (
                          <tr key={`${o.id}-${l.sku}`}>
                            <td className="py-2 font-mono">{o.orderNumber}</td>
                            <td className="py-2 font-mono font-medium">{l.sku}</td>
                            <td className="py-2">{l.name}</td>
                            <td className="py-2 text-right tabular-nums font-bold">{l.qty}</td>
                            <td className="py-2 text-right font-mono">[   ]</td>
                          </tr>
                        ))
                      )
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {doc.kind === 'MANIFEST' && (
              <div className="space-y-4 text-xs">
                <div className="flex items-start justify-between border-b border-slate-900 pb-3">
                  <div>
                    <div className="text-lg font-bold">CARRIER DISPATCH MANIFEST</div>
                    <div className="text-slate-600">
                      Total Parcels: {doc.shipments.length} · Total Weight:{' '}
                      {doc.shipments.reduce((s, sh) => s + sh.weightKg, 0).toFixed(1)} kg
                    </div>
                  </div>
                  <BarcodeSvg value={doc.manifestCode} height={38} />
                </div>
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-900 font-semibold">
                      <th className="py-2">AWB</th>
                      <th className="py-2">Order #</th>
                      <th className="py-2">Carrier</th>
                      <th className="py-2">Destination</th>
                      <th className="py-2 text-right">Weight (kg)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {doc.shipments.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2 font-mono">{s.awb}</td>
                        <td className="py-2 font-mono">{s.orderNumber}</td>
                        <td className="py-2">{s.carrier}</td>
                        <td className="py-2">{s.destination}</td>
                        <td className="py-2 text-right tabular-nums">{s.weightKg.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="grid grid-cols-2 gap-8 pt-8 text-xs">
                  <div className="border-t border-slate-900 pt-1">Warehouse Dispatch Supervisor Signature</div>
                  <div className="border-t border-slate-900 pt-1">Carrier Driver Handover Signature &amp; Time</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

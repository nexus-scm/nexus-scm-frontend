import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Barcode,
  Box,
  CheckCircle2,
  Lock,
  PackageCheck,
  Printer,
  RotateCcw,
  Scale,
  ScanLine,
  Truck,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Tabs } from '../../components/common/Tabs';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PrintDocumentModal, PrintDocPayload } from '../../components/common/PrintDocumentModal';
import { rfApi } from '../../api/services';
import { extractApiErrorInfo } from '../../api/client';
import type { CarrierQuote } from '../../types/api';
import type { SalesOrder } from '../../types/domain';
import { useApp } from '../../app/AppContext';

type StationMode = 'PACK_SHIP' | 'PICK_RF' | 'RECEIVE_GRN';

interface ScanEvent {
  id: string;
  ts: string;
  barcode: string;
  result: 'OK' | 'ERR';
  message: string;
}

const BOX_RECOMMENDATIONS = [
  { id: 'SM', label: 'Small Mailer (28×20×10cm)', maxWeight: 2.5 },
  { id: 'MD', label: 'Medium Corrugated (40×30×20cm)', maxWeight: 10 },
  { id: 'LG', label: 'Heavy-Duty Crate (60×40×35cm)', maxWeight: 40 },
];

export const RfStationPage: React.FC = () => {
  const {
    orders,
    grns,
    waves,
    hasPermission,
    rfPackAndShipOrder,
    completeGrnPutaway,
    advanceWave,
    notify,
    notifyApiError,
  } = useApp();

  const canExecuteRf = hasPermission('WMS.RF.EXECUTE');

  const [mode, setMode] = useState<StationMode>('PACK_SHIP');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [scanLog, setScanLog] = useState<ScanEvent[]>([]);
  const [printDoc, setPrintDoc] = useState<PrintDocPayload | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Live RF Queue & Session
  const [queueOrders, setQueueOrders] = useState<SalesOrder[] | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [quotedCarriers, setQuotedCarriers] = useState<CarrierQuote[]>([]);
  const [quotingRates, setQuotingRates] = useState(false);
  const [sealing, setSealing] = useState(false);

  const loadRfQueue = async () => {
    try {
      const res = await rfApi.getQueue('PACK_SHIP');
      const list = Array.isArray(res) ? res : Array.isArray(res?.orders) ? res.orders : null;
      if (list) setQueueOrders(list);
    } catch {
      // Fallback seamlessly to hydrated workspace orders if queue endpoint returns empty
    }
  };

  useEffect(() => {
    void loadRfQueue();
  }, [orders.length]);

  const packableOrders = useMemo(() => {
    if (queueOrders && queueOrders.length > 0) return queueOrders;
    return orders.filter((o) => o.status === 'ALLOCATED' || o.status === 'PICKING');
  }, [queueOrders, orders]);

  const [activeOrderId, setActiveOrderId] = useState<string>('');
  const activeOrder = useMemo(
    () => packableOrders.find((o) => o.id === activeOrderId) ?? packableOrders[0] ?? null,
    [packableOrders, activeOrderId]
  );
  const [scannedCounts, setScannedCounts] = useState<Record<string, number>>({});
  const [weightKg, setWeightKg] = useState<number>(4.8);
  const [boxType, setBoxType] = useState<string>(BOX_RECOMMENDATIONS[1].label);
  const [carrierIdx, setCarrierIdx] = useState<number>(0);
  const [destination, setDestination] = useState<string>('New York, NY');

  // Inbound GRN state
  const openGrns = useMemo(() => grns.filter((g) => g.status !== 'COMPLETED'), [grns]);
  const [activeGrnId, setActiveGrnId] = useState<string>(openGrns[0]?.id ?? '');
  const activeGrn = useMemo(
    () => openGrns.find((g) => g.id === activeGrnId) ?? openGrns[0] ?? null,
    [openGrns, activeGrnId]
  );
  const [inboundScanned, setInboundScanned] = useState<number>(0);
  const [putawayBin, setPutawayBin] = useState<string>('Z1-R04-B12');

  // Wave Pick state
  const activeWaves = useMemo(() => waves.filter((w) => w.status !== 'COMPLETED'), [waves]);

  const appendLog = (barcode: string, result: 'OK' | 'ERR', message: string) => {
    setScanLog((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        ts: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        barcode,
        result,
        message,
      },
      ...prev,
    ].slice(0, 25));
  };

  // Start or refresh live RF session whenever activeOrder changes
  useEffect(() => {
    if (!activeOrder || !canExecuteRf || mode !== 'PACK_SHIP') {
      setSessionId(null);
      return;
    }
    let cancelled = false;
    rfApi
      .createSession({
        mode: 'PACK_SHIP',
        referenceId: activeOrder.id,
        orderId: activeOrder.id,
      })
      .then((sess) => {
        if (cancelled) return;
        const sid = sess?.id || sess?.sessionId || null;
        setSessionId(sid);
        if (sess?.scannedCounts) {
          setScannedCounts(sess.scannedCounts);
        } else {
          setScannedCounts({});
        }
      })
      .catch(() => {
        if (!cancelled) setSessionId(null);
      });
    return () => {
      cancelled = true;
    };
  }, [activeOrder?.id, canExecuteRf, mode]);

  // Quote carrier rates live from POST /wms/rf/quote-rates
  useEffect(() => {
    if (mode !== 'PACK_SHIP') return;
    let cancelled = false;
    setQuotingRates(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await rfApi.quoteRates({
          weightKg: Math.max(0.5, weightKg || 1),
          originWarehouse: activeOrder?.warehouse,
          destination,
        });
        const list: CarrierQuote[] = Array.isArray(res)
          ? res
          : Array.isArray(res?.quotes)
            ? res.quotes
            : Array.isArray(res?.rates)
              ? res.rates
              : [];
        if (!cancelled) {
          const normalized = list
            .map((q) => ({
              ...q,
              cost: q.cost ?? q.totalCost ?? q.rate ?? 0,
              totalCost: q.totalCost ?? q.cost ?? q.rate ?? 0,
            }))
            .sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0));
          setQuotedCarriers(normalized);
          setCarrierIdx(0);
        }
      } catch {
        if (!cancelled) setQuotedCarriers([]);
      } finally {
        if (!cancelled) setQuotingRates(false);
      }
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [weightKg, destination, activeOrder?.warehouse, mode]);

  const ensureSession = async (): Promise<string | null> => {
    if (sessionId) return sessionId;
    if (!activeOrder) return null;
    try {
      const sess = await rfApi.createSession({
        mode: 'PACK_SHIP',
        referenceId: activeOrder.id,
        orderId: activeOrder.id,
      });
      const sid = sess?.id || sess?.sessionId || null;
      setSessionId(sid);
      return sid;
    } catch (err) {
      notifyApiError(err, 'RF Session Failed');
      return null;
    }
  };

  const allLinesVerified = useMemo(() => {
    if (!activeOrder) return false;
    return activeOrder.lines.every((l) => (scannedCounts[l.sku] ?? 0) >= l.qty);
  }, [activeOrder, scannedCounts]);

  const handleScanSubmit = async (rawCode: string, qtyOverride?: number) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return;

    if (!canExecuteRf) {
      appendLog(code, 'ERR', 'Blocked by RBAC — role lacks WMS.RF.EXECUTE permission');
      notify('Permission Denied', 'Your role does not have WMS.RF.EXECUTE permission.', 'error');
      setBarcodeInput('');
      return;
    }

    if (mode === 'PACK_SHIP') {
      if (!activeOrder) {
        appendLog(code, 'ERR', 'No active order loaded at pack bench');
        setBarcodeInput('');
        return;
      }
      // Check if user scanned an order barcode to switch active order
      const matchedOrder = packableOrders.find((o) => o.orderNumber.toUpperCase() === code);
      if (matchedOrder) {
        setActiveOrderId(matchedOrder.id);
        setScannedCounts({});
        appendLog(code, 'OK', `Loaded order ${matchedOrder.orderNumber} (${matchedOrder.customer}) onto Pack Bench`);
        setBarcodeInput('');
        return;
      }

      const sid = await ensureSession();
      if (!sid) {
        setBarcodeInput('');
        return;
      }

      try {
        const res = await rfApi.scan(sid, { barcode: code, qty: qtyOverride ?? 1 });
        if (res?.scannedCounts) {
          setScannedCounts(res.scannedCounts);
        } else {
          const skuKey = res?.sku || code;
          setScannedCounts((prev) => ({
            ...prev,
            [skuKey]: res?.scannedQty ?? (prev[skuKey] ?? 0) + (qtyOverride ?? 1),
          }));
        }
        const matchedLine = activeOrder.lines.find((l) => l.sku.toUpperCase() === (res?.sku || code).toUpperCase());
        const newCount =
          res?.scannedQty ??
          res?.scannedCounts?.[res?.sku || code] ??
          (scannedCounts[code] ?? 0) + (qtyOverride ?? 1);
        appendLog(
          code,
          'OK',
          res?.message || `Verified ${res?.sku || code} → ${newCount}/${res?.requiredQty ?? matchedLine?.qty ?? '?'}`
        );
      } catch (err) {
        const info = extractApiErrorInfo(err);
        appendLog(code, 'ERR', info.code ? `[${info.code}] ${info.message}` : info.message);
        notifyApiError(err, 'RF Scan Rejected');
      }
    } else if (mode === 'RECEIVE_GRN') {
      if (!activeGrn) {
        appendLog(code, 'ERR', 'No open inbound GRN selected');
        setBarcodeInput('');
        return;
      }
      if (code === activeGrn.sku.toUpperCase() || code === activeGrn.grnNumber.toUpperCase()) {
        const remaining = Math.max(0, activeGrn.expectedQty - activeGrn.receivedQty - inboundScanned);
        const step = Math.min(remaining, Math.max(10, Math.ceil(activeGrn.expectedQty / 4)));
        if (step <= 0) {
          appendLog(code, 'OK', `${activeGrn.grnNumber} fully scanned — ready for directed put-away`);
        } else {
          setInboundScanned((v) => v + step);
          appendLog(code, 'OK', `Received +${step} units of ${activeGrn.sku} at ${activeGrn.dock}`);
        }
      } else {
        appendLog(code, 'ERR', `Barcode "${code}" does not match expected SKU ${activeGrn.sku}`);
      }
    } else if (mode === 'PICK_RF') {
      const targetWave = activeWaves.find((w) => w.waveNumber.toUpperCase() === code) ?? activeWaves[0];
      if (!targetWave) {
        appendLog(code, 'ERR', 'No active picking waves in queue');
      } else {
        const ok = await advanceWave(targetWave.id);
        if (ok) {
          appendLog(code, 'OK', `Confirmed RF bin pick on wave ${targetWave.waveNumber}`);
        }
      }
    }

    setBarcodeInput('');
    inputRef.current?.focus();
  };

  const recommendedBox = useMemo(
    () => BOX_RECOMMENDATIONS.find((b) => weightKg <= b.maxWeight) ?? BOX_RECOMMENDATIONS[2],
    [weightKg]
  );

  const handleSealAndShip = async () => {
    if (!activeOrder || !canExecuteRf) return;
    const carrier = quotedCarriers[carrierIdx] ?? quotedCarriers[0] ?? {
      carrier: 'FedEx Priority',
      service: '2-Day Air',
      cost: 24.5,
      transitDays: 2,
    };
    const sid = await ensureSession();
    setSealing(true);
    const shp = await rfPackAndShipOrder({
      sessionId: sid ?? undefined,
      orderId: activeOrder.id,
      weightKg,
      boxType,
      carrier: carrier.carrier,
      service: carrier.service,
      cost: carrier.cost ?? carrier.totalCost ?? 0,
      destination,
    });
    setSealing(false);
    if (shp) {
      setScannedCounts({});
      setSessionId(null);
      await loadRfQueue();
      appendLog(shp.awb, 'OK', `Sealed carton (${weightKg}kg) & generated ${carrier.carrier} AWB ${shp.awb}`);
      notify('Carton Sealed & Shipped', `AWB ${shp.awb} generated and inventory deducted.`, 'success');
      setPrintDoc({
        kind: 'AWB_LABEL',
        shipment: shp,
        order: { ...activeOrder, awb: shp.awb, carrier: shp.carrier, boxType, packedWeightKg: weightKg },
      });
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Warehouse Floor RF & Scan-to-Pack Station"
        subtitle="Live RF session scanning, server-validated SKU verification, carrier rate quotes, and idempotent AWB seal-ship"
        breadcrumbs={[{ label: 'Warehouses (WMS)', to: '/warehouses' }, { label: 'RF & Pack Station' }]}
        actions={
          <div className="flex items-center gap-2">
            {activeOrder && (
              <button
                type="button"
                onClick={() => setPrintDoc({ kind: 'INVOICE', order: activeOrder })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" /> Packing Slip / Invoice
              </button>
            )}
          </div>
        }
      />

      {!canExecuteRf && (
        <div className="p-3.5 rounded-lg border border-amber-500/40 bg-[#FEF7E0] dark:bg-amber-950/35 text-xs flex items-center gap-2 text-[#9A5500] dark:text-amber-300">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            Read-only mode: Your active role does not have <span className="font-mono font-semibold">WMS.RF.EXECUTE</span> permission.
          </span>
        </div>
      )}

      <Tabs
        activeTab={mode}
        onChange={(id) => {
          setMode(id as StationMode);
          setTimeout(() => inputRef.current?.focus(), 20);
        }}
        tabs={[
          { id: 'PACK_SHIP', label: 'Scan-to-Pack & Ship', count: packableOrders.length },
          { id: 'RECEIVE_GRN', label: 'Scan-to-Receive (GRN)', count: openGrns.length },
          { id: 'PICK_RF', label: 'RF Wave Pick Queue', count: activeWaves.length },
        ]}
      />

      {/* Persistent High-Contrast Barcode Scanner Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleScanSubmit(barcodeInput);
        }}
        className="bg-slate-900 dark:bg-dark-surface-container-lowest text-slate-100 rounded-lg border border-slate-700 p-4 space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-300 shrink-0">
            <ScanLine className="w-4 h-4" />
            <span>RF Scanner Input</span>
          </div>
          <div className="relative flex-1">
            <Barcode className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              ref={inputRef}
              autoFocus
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder={
                mode === 'PACK_SHIP'
                  ? 'Scan SKU barcode or Order # (e.g. NX-PRO-400) and press Enter...'
                  : mode === 'RECEIVE_GRN'
                  ? 'Scan inbound carton SKU or GRN # and press Enter...'
                  : 'Scan Wave # or bin location barcode to confirm RF pick...'
              }
              className="w-full rounded-md border border-slate-700 bg-slate-950 pl-9 pr-3 py-2 font-mono text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-400"
            />
          </div>
          <button
            type="submit"
            disabled={!canExecuteRf}
            className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-semibold hover:bg-brand-secondary disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            Submit Scan ↵
          </button>
        </div>

        {/* Quick-Scan Test Barcodes */}
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
          <span>Quick scan:</span>
          {mode === 'PACK_SHIP' && activeOrder &&
            activeOrder.lines.map((l) => (
              <button
                key={l.sku}
                type="button"
                onClick={() => void handleScanSubmit(l.sku, 1)}
                className="font-mono px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
              >
                {l.sku} ({scannedCounts[l.sku] ?? 0}/{l.qty})
              </button>
            ))}
          {mode === 'RECEIVE_GRN' && activeGrn && (
            <button
              type="button"
              onClick={() => void handleScanSubmit(activeGrn.sku)}
              className="font-mono px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
            >
              {activeGrn.sku} ({activeGrn.grnNumber})
            </button>
          )}
          {mode === 'PICK_RF' &&
            activeWaves.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => void handleScanSubmit(w.waveNumber)}
                className="font-mono px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
              >
                {w.waveNumber} ({w.progressPct}%)
              </button>
            ))}
        </div>
      </form>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Main Station Workbench */}
        <div className="xl:col-span-2 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5 space-y-5">
          {mode === 'PACK_SHIP' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
                <div>
                  <h3 className="font-headline text-sm font-semibold">
                    Pack Bench Verification {sessionId ? <span className="font-mono text-[11px] font-normal text-light-on-surface-variant ml-1">({sessionId.slice(0, 8)})</span> : null}
                  </h3>
                  <p className="text-xs text-light-on-surface-variant">
                    Scan every line item against the live RF session, capture scale weight, and seal carton
                  </p>
                </div>
                <select
                  value={activeOrder?.id ?? ''}
                  onChange={(e) => {
                    setActiveOrderId(e.target.value);
                    setScannedCounts({});
                  }}
                  className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-1.5 text-xs font-mono"
                >
                  {packableOrders.length === 0 ? (
                    <option value="">No allocated/picking orders in queue</option>
                  ) : (
                    packableOrders.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.orderNumber} — {o.customer} ({o.warehouse})
                      </option>
                    ))
                  )}
                </select>
              </div>

              {!activeOrder ? (
                <div className="py-10 text-center text-xs text-light-on-surface-variant">
                  All allocated orders have been packed and shipped. Allocate new orders in OMS to replenish the pack bench.
                </div>
              ) : (
                <>
                  <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant border border-light-outline-variant dark:border-dark-outline-variant rounded-lg">
                    {activeOrder.lines.map((line) => {
                      const scanned = scannedCounts[line.sku] ?? 0;
                      const done = scanned >= line.qty;
                      return (
                        <div key={line.sku} className="p-3.5 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-brand-primary dark:text-dark-primary">
                                {line.sku}
                              </span>
                              <span className="text-xs text-light-on-surface-variant">{line.name}</span>
                            </div>
                            <div className="mt-1.5 w-48 h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                              <div
                                className={`h-full ${done ? 'bg-[#16A34A]' : 'bg-brand-primary'}`}
                                style={{ width: `${Math.min(100, (scanned / line.qty) * 100)}%` }}
                              />
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-sm font-bold tabular-nums">
                              {scanned} / {line.qty}
                            </span>
                            {!done ? (
                              <button
                                type="button"
                                disabled={!canExecuteRf}
                                onClick={() => void handleScanSubmit(line.sku, Math.max(1, line.qty - scanned))}
                                className="px-2.5 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low disabled:opacity-40 whitespace-nowrap"
                              >
                                Scan Remaining
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#137333] dark:text-emerald-400">
                                <CheckCircle2 className="w-4 h-4" /> Verified
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Scale Weight, Cartonization & Carrier Dispatch */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                    <div>
                      <label className="flex items-center gap-1 text-xs font-medium mb-1">
                        <Scale className="w-3.5 h-3.5 text-brand-primary" /> Scale Weight (kg)
                      </label>
                      <input
                        type="number"
                        step="0.2"
                        min={0.5}
                        value={weightKg}
                        onChange={(e) => {
                          const w = Number(e.target.value);
                          setWeightKg(w);
                          const rec = BOX_RECOMMENDATIONS.find((b) => w <= b.maxWeight) ?? BOX_RECOMMENDATIONS[2];
                          setBoxType(rec.label);
                        }}
                        className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-1 text-xs font-medium mb-1">
                        <Box className="w-3.5 h-3.5 text-brand-primary" /> Cartonization Box
                      </label>
                      <select
                        value={boxType}
                        onChange={(e) => setBoxType(e.target.value)}
                        className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs"
                      >
                        {BOX_RECOMMENDATIONS.map((b) => (
                          <option key={b.id} value={b.label}>
                            {b.label} {b.id === recommendedBox.id ? '(Recommended)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="flex items-center gap-1 text-xs font-medium mb-1">
                        <Truck className="w-3.5 h-3.5 text-brand-primary" /> Live Carrier Quote
                      </label>
                      <select
                        value={carrierIdx}
                        onChange={(e) => setCarrierIdx(Number(e.target.value))}
                        className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs"
                      >
                        {quotingRates && quotedCarriers.length === 0 ? (
                          <option value={0}>Fetching live quotes...</option>
                        ) : quotedCarriers.length === 0 ? (
                          <option value={0}>FedEx Priority · 2-Day Air</option>
                        ) : (
                          quotedCarriers.map((c, idx) => (
                            <option key={`${c.carrier}-${c.service}-${idx}`} value={idx}>
                              {c.carrier} · ${(c.cost ?? c.totalCost ?? 0).toFixed(2)} ({c.transitDays}d)
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-light-on-surface-variant">Destination:</label>
                      <input
                        value={destination}
                        onChange={(e) => setDestination(e.target.value)}
                        className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1 text-xs w-44"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setScannedCounts({});
                          setSessionId(null);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Reset Session
                      </button>
                      <button
                        type="button"
                        disabled={!allLinesVerified || !canExecuteRf || sealing}
                        onClick={() => void handleSealAndShip()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#16A34A] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-40 whitespace-nowrap"
                      >
                        <PackageCheck className="w-4 h-4" />
                        {sealing ? 'Sealing & Booking...' : 'Seal Carton, Generate AWB & Print Label'}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {mode === 'RECEIVE_GRN' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
                <div>
                  <h3 className="font-headline text-sm font-semibold">Dock Scan-to-Receive &amp; Directed Put-Away</h3>
                  <p className="text-xs text-light-on-surface-variant">Scan inbound pallets against open POs and confirm target slotting bin</p>
                </div>
                <select
                  value={activeGrn?.id ?? ''}
                  onChange={(e) => {
                    setActiveGrnId(e.target.value);
                    setInboundScanned(0);
                  }}
                  className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-1.5 text-xs font-mono"
                >
                  {openGrns.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.grnNumber} ({g.sku} · {g.dock})
                    </option>
                  ))}
                </select>
              </div>
              {!activeGrn ? (
                <div className="py-10 text-center text-xs text-light-on-surface-variant">All inbound GRNs have been stowed.</div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <div className="text-light-on-surface-variant">PO / Supplier</div>
                      <div className="font-semibold mt-0.5">{activeGrn.poNumber}</div>
                      <div className="text-light-on-surface-variant">{activeGrn.supplier}</div>
                    </div>
                    <div>
                      <div className="text-light-on-surface-variant">Expected SKU</div>
                      <div className="font-mono font-semibold mt-0.5 text-brand-primary dark:text-dark-primary">{activeGrn.sku}</div>
                      <div className="text-light-on-surface-variant">{activeGrn.warehouse}</div>
                    </div>
                    <div>
                      <div className="text-light-on-surface-variant">Scanned Count</div>
                      <div className="font-mono font-bold text-base tabular-nums mt-0.5">
                        {Math.min(activeGrn.expectedQty, activeGrn.receivedQty + inboundScanned)} / {activeGrn.expectedQty}
                      </div>
                    </div>
                    <div>
                      <label className="block text-light-on-surface-variant mb-1">Put-Away Bin</label>
                      <input
                        value={putawayBin}
                        onChange={(e) => setPutawayBin(e.target.value.toUpperCase())}
                        className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1.5 font-mono text-xs"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={!canExecuteRf}
                      onClick={async () => {
                        const ok = await completeGrnPutaway(
                          activeGrn.id,
                          putawayBin,
                          Math.min(activeGrn.expectedQty, activeGrn.receivedQty + inboundScanned) || activeGrn.expectedQty
                        );
                        if (ok) {
                          setInboundScanned(0);
                          appendLog(activeGrn.grnNumber, 'OK', `Completed directed put-away into ${putawayBin}`);
                          notify('Put-Away Confirmed', `${activeGrn.grnNumber} stowed in ${putawayBin} and added to IMS.`, 'success');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-semibold hover:bg-brand-secondary disabled:opacity-40"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Confirm Directed Put-Away
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {mode === 'PICK_RF' && (
            <div className="space-y-3">
              <div className="pb-2 border-b border-light-outline-variant dark:border-dark-outline-variant">
                <h3 className="font-headline text-sm font-semibold">Active RF Wave Pick Queue</h3>
                <p className="text-xs text-light-on-surface-variant">Scan wave barcodes or tap confirm to update live floor pick progress and print pick lists</p>
              </div>
              {activeWaves.length === 0 ? (
                <div className="py-10 text-center text-xs text-light-on-surface-variant">No active picking waves.</div>
              ) : (
                <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant border border-light-outline-variant dark:border-dark-outline-variant rounded-lg">
                  {activeWaves.map((w) => (
                    <div key={w.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-brand-primary dark:text-dark-primary">{w.waveNumber}</span>
                          <span>{w.warehouse}</span>
                          <span className="text-light-on-surface-variant">· {w.zone} ({w.strategy})</span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-3">
                          <StatusBadge status={w.status} />
                          <span className="tabular-nums font-mono">{w.progressPct}% picked ({w.units} u)</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setPrintDoc({
                              kind: 'PICK_LIST',
                              wave: w,
                              orders: orders.filter((o) => w.orderIds.includes(o.id)),
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-medium hover:bg-light-surface-container-low whitespace-nowrap"
                        >
                          <Printer className="w-3.5 h-3.5" /> Pick List
                        </button>
                        <button
                          type="button"
                          disabled={!canExecuteRf}
                          onClick={() => void handleScanSubmit(w.waveNumber)}
                          className="px-3 py-1.5 rounded-md bg-brand-primary text-white font-medium hover:bg-brand-secondary disabled:opacity-40 whitespace-nowrap"
                        >
                          Confirm RF Pick
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Live Scan Audit Stream */}
        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
            <h3 className="font-headline text-sm font-semibold">Live RF Scan Feed</h3>
            <span className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">{scanLog.length} events</span>
          </div>
          <div className="flex-1 divide-y divide-light-outline-variant dark:divide-dark-outline-variant mt-2 max-h-[380px] overflow-y-auto text-xs">
            {scanLog.length === 0 ? (
              <div className="py-10 text-center text-light-on-surface-variant">
                Ready for barcode scan. Type a SKU above or click a quick-scan barcode to begin.
              </div>
            ) : (
              scanLog.map((ev) => (
                <div key={ev.id} className="py-2.5 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-mono font-semibold ${ev.result === 'OK' ? 'text-[#137333] dark:text-emerald-400' : 'text-[#B91C1C] dark:text-rose-400'}`}>
                      {ev.result === 'OK' ? 'PASS' : 'ERROR'} · {ev.barcode}
                    </span>
                    <span className="font-mono text-[10px] text-light-on-surface-variant tabular-nums">{ev.ts}</span>
                  </div>
                  <div className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">{ev.message}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <PrintDocumentModal doc={printDoc} onClose={() => setPrintDoc(null)} />
    </div>
  );
};

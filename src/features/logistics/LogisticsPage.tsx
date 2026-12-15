import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FileCheck2, Lock, Plus, Printer, RotateCcw, Truck } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { Tabs } from '../../components/common/Tabs';
import { PrintDocumentModal, PrintDocPayload } from '../../components/common/PrintDocumentModal';
import { logisticsApi } from '../../api/services';
import type { CarrierQuote } from '../../types/api';
import type { ShipmentRecord } from '../../types/domain';
import { useApp } from '../../app/AppContext';
import { downloadCsv } from '../../services/csvExport';

export const LogisticsPage: React.FC = () => {
  const { shipments, orders, hasPermission, createShipment, resolveNdr, closeManifest, notify, notifyApiError } = useApp();
  const canDispatch = hasPermission('TMS.DISPATCH');
  const [activeTab, setActiveTab] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [printDoc, setPrintDoc] = useState<PrintDocPayload | null>(null);

  const shippableOrders = useMemo(
    () => orders.filter((o) => ['ALLOCATED', 'PICKING', 'NEW'].includes(o.status)),
    [orders]
  );

  const [orderNumber, setOrderNumber] = useState(shippableOrders[0]?.orderNumber ?? '');
  const [destination, setDestination] = useState('New York, NY');
  const [weightKg, setWeightKg] = useState(6.5);
  const [selectedCarrierIdx, setSelectedCarrierIdx] = useState(0);
  const [quotedRates, setQuotedRates] = useState<CarrierQuote[]>([]);
  const [loadingRates, setLoadingRates] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;
    let cancelled = false;
    setLoadingRates(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await logisticsApi.rateShop({
          destination,
          weightKg: Math.max(0.5, weightKg || 1),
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
            .map((r) => ({
              ...r,
              totalCost: r.totalCost ?? r.cost ?? r.rate ?? 0,
              cost: r.cost ?? r.totalCost ?? r.rate ?? 0,
            }))
            .sort((a, b) => (a.totalCost ?? 0) - (b.totalCost ?? 0));
          setQuotedRates(normalized);
          setSelectedCarrierIdx(0);
        }
      } catch (err) {
        if (!cancelled) {
          setQuotedRates([]);
          notifyApiError(err, 'Rate Shopping Failed');
        }
      } finally {
        if (!cancelled) setLoadingRates(false);
      }
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [modalOpen, destination, weightKg]);

  const filtered = useMemo(() => {
    if (activeTab === 'ALL') return shipments;
    return shipments.filter((s) => s.status === activeTab);
  }, [shipments, activeTab]);

  const avgCost = useMemo(() => {
    if (shipments.length === 0) return 0;
    return shipments.reduce((sum, s) => sum + s.cost, 0) / shipments.length;
  }, [shipments]);

  const columns: ColumnDef<ShipmentRecord>[] = [
    { key: 'awb', header: 'AWB Number', render: (r) => <span className="font-mono text-xs font-medium text-brand-primary dark:text-dark-primary">{r.awb}</span> },
    { key: 'order', header: 'Order #', render: (r) => <span className="font-mono text-xs">{r.orderNumber}</span> },
    {
      key: 'carrier',
      header: 'Carrier & Service',
      render: (r) => (
        <span>
          <span className="font-medium">{r.carrier}</span>{' '}
          <span className="text-xs text-light-on-surface-variant">· {r.service}</span>
        </span>
      ),
    },
    {
      key: 'manifest',
      header: 'Manifest',
      render: (r) => (
        <button
          type="button"
          onClick={() =>
            setPrintDoc({
              kind: 'MANIFEST',
              manifestCode: r.manifest,
              shipments: shipments.filter((s) => s.manifest === r.manifest),
            })
          }
          className="font-mono text-xs text-brand-primary dark:text-dark-primary hover:underline"
        >
          {r.manifest}
          {r.manifestClosed ? ' (Closed)' : ''}
        </button>
      ),
    },
    { key: 'dest', header: 'Destination', render: (r) => r.destination },
    { key: 'cost', header: 'Freight', align: 'right', render: (r) => <span className="tabular-nums font-medium">${r.cost.toFixed(2)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Labels & Actions',
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={async () => {
              try {
                const labelRes = await logisticsApi.getLabel(r.id);
                setPrintDoc({
                  kind: 'AWB_LABEL',
                  shipment: labelRes?.shipment ? { ...r, ...labelRes.shipment } : r,
                  order: labelRes?.order ?? orders.find((o) => o.orderNumber === r.orderNumber),
                });
              } catch {
                setPrintDoc({
                  kind: 'AWB_LABEL',
                  shipment: r,
                  order: orders.find((o) => o.orderNumber === r.orderNumber),
                });
              }
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap"
          >
            <Printer className="w-3 h-3" /> AWB
          </button>
          {r.status === 'NDR' && (
            <>
              <button
                type="button"
                disabled={!canDispatch}
                onClick={async () => {
                  const ok = await resolveNdr(r.id, 'REATTEMPT');
                  if (ok) {
                    notify('Re-Attempt Scheduled', `${r.awb} queued for next-day carrier delivery.`, 'info');
                  }
                }}
                className="px-2 py-1 rounded-md bg-brand-primary text-white text-xs font-medium disabled:opacity-40 whitespace-nowrap"
              >
                Re-Attempt
              </button>
              <button
                type="button"
                disabled={!canDispatch}
                onClick={async () => {
                  const ok = await resolveNdr(r.id, 'CONVERT_RTO');
                  if (ok) {
                    notify('RTO Initiated & RMA Created', `${r.awb} converted to Return-to-Origin and logged in Returns.`, 'warning');
                  }
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-error/40 text-error text-xs font-medium disabled:opacity-40 whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" /> RTO
              </button>
            </>
          )}
          {r.status === 'IN_TRANSIT' && (
            <button
              type="button"
              disabled={!canDispatch}
              onClick={async () => {
                const ok = await resolveNdr(r.id, 'DELIVERED');
                if (ok) {
                  notify('POD Confirmed', `${r.awb} marked Delivered and synced to OMS order ${r.orderNumber}.`, 'success');
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low disabled:opacity-40 whitespace-nowrap"
            >
              <CheckCircle2 className="w-3 h-3" /> Delivered
            </button>
          )}
          {!r.manifestClosed && r.status === 'IN_TRANSIT' && (
            <button
              type="button"
              disabled={!canDispatch}
              onClick={async () => {
                const ok = await closeManifest(r.manifest);
                if (ok) {
                  notify('Manifest Handed Over', `Closed ${r.manifest} for carrier pickup scan.`, 'success');
                }
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low disabled:opacity-40 whitespace-nowrap"
            >
              <FileCheck2 className="w-3 h-3" /> Close MNF
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Logistics, Carrier Rate Shopping & NDR Desk (TMS)"
        subtitle="Multi-carrier live rate shopping, idempotent AWB generation, manifest handover, and automated NDR-to-RTO resolution"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Logistics (TMS)' }]}
        actions={
          <button
            type="button"
            disabled={!canDispatch}
            onClick={() => {
              if (shippableOrders[0]) setOrderNumber(shippableOrders[0].orderNumber);
              else if (orders[0]) setOrderNumber(orders[0].orderNumber);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            {canDispatch ? <Plus className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
            Rate Shop &amp; Generate AWB
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard title="Tracked Shipments" value={String(shipments.length)} subtitle="FedEx · UPS · DHL · BlueDart" icon={<Truck className="w-4 h-4" />} />
        <KpiCard title="On-Time Carrier SLA" value="98.1%" delta="+0.4%" trend="up" />
        <KpiCard title="Avg. Freight Cost / Parcel" value={`$${avgCost.toFixed(2)}`} subtitle="Live carrier rate shopping" />
        <KpiCard title="Active NDR Exceptions" value={String(shipments.filter((s) => s.status === 'NDR').length)} subtitle="Actionable below" />
      </div>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'ALL', label: 'All Shipments', count: shipments.length },
          { id: 'IN_TRANSIT', label: 'In Transit', count: shipments.filter((s) => s.status === 'IN_TRANSIT').length },
          { id: 'NDR', label: 'NDR Exceptions', count: shipments.filter((s) => s.status === 'NDR').length },
          { id: 'DELIVERED', label: 'Delivered', count: shipments.filter((s) => s.status === 'DELIVERED').length },
          { id: 'RTO', label: 'RTO', count: shipments.filter((s) => s.status === 'RTO').length },
        ]}
      />

      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search AWB, order, carrier, manifest, or destination..."
        searchFilter={(r, q) =>
          r.awb.toLowerCase().includes(q) ||
          r.orderNumber.toLowerCase().includes(q) ||
          r.carrier.toLowerCase().includes(q) ||
          r.manifest.toLowerCase().includes(q) ||
          r.destination.toLowerCase().includes(q)
        }
        onExportCsv={(rows) => {
          downloadCsv('nexus-tms-shipments.csv', rows as unknown as Record<string, unknown>[]);
          notify('Shipments Exported', `Downloaded ${rows.length} shipment records.`, 'success');
        }}
      />

      <Modal
        open={modalOpen}
        title="Multi-Carrier Rate Shopping & AWB Generation"
        subtitle="Compare live carrier freight rates and transit SLAs before booking dispatch"
        onClose={() => setModalOpen(false)}
        size="lg"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const chosen = quotedRates[selectedCarrierIdx] ?? quotedRates[0];
            if (!chosen) {
              notify('No Carrier Quote', 'Wait for carrier quotes to load before booking.', 'warning');
              return;
            }
            const matchedOrder = orders.find((o) => o.orderNumber === orderNumber);
            const shp = await createShipment({
              orderId: matchedOrder?.id,
              orderNumber,
              carrier: chosen.carrier,
              service: chosen.service,
              destination,
              weightKg,
              cost: chosen.totalCost ?? chosen.cost ?? 0,
            });
            if (shp) {
              setModalOpen(false);
              notify(
                'AWB Generated & Synced',
                `Tracking ${shp.awb} booked with ${chosen.carrier} ($${(chosen.totalCost ?? chosen.cost ?? 0).toFixed(2)}).`,
                'success'
              );
            }
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">OMS Order #</label>
              <select
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono"
              >
                {orders.map((o) => (
                  <option key={o.id} value={o.orderNumber}>
                    {o.orderNumber} ({o.status})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Destination City</label>
              <input required value={destination} onChange={(e) => setDestination(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Parcel Weight (kg)</label>
              <input type="number" step="0.5" min={0.5} required value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-light-on-surface-variant">
              Select Best Carrier Quote {loadingRates ? '(Refreshing...)' : ''}
            </div>
            <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
              {quotedRates.length === 0 ? (
                <div className="p-4 text-center text-xs text-light-on-surface-variant">
                  {loadingRates ? 'Fetching live carrier quotes...' : 'Enter weight and destination to fetch carrier rates.'}
                </div>
              ) : (
                quotedRates.map((rate, idx) => (
                  <label
                    key={`${rate.carrier}-${rate.service}-${idx}`}
                    className={`flex items-center justify-between gap-3 p-3 cursor-pointer text-xs ${
                      idx === selectedCarrierIdx
                        ? 'bg-light-primary-container/50 dark:bg-dark-primary-container/40'
                        : 'hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="carrierQuote"
                        checked={idx === selectedCarrierIdx}
                        onChange={() => setSelectedCarrierIdx(idx)}
                      />
                      <div>
                        <div className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                          {rate.carrier} {idx === 0 ? '— Lowest Cost' : ''}
                        </div>
                        <div className="text-light-on-surface-variant">
                          {rate.service} · {rate.transitDays}d transit{rate.slaPct ? ` · ${rate.slaPct}% on-time SLA` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono text-sm font-bold tabular-nums">${(rate.totalCost ?? rate.cost ?? 0).toFixed(2)}</div>
                  </label>
                ))
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
            <button type="submit" disabled={quotedRates.length === 0} className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-40">Book Carrier &amp; Generate AWB</button>
          </div>
        </form>
      </Modal>
      <PrintDocumentModal doc={printDoc} onClose={() => setPrintDoc(null)} />
    </div>
  );
};

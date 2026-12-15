import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Lock, Play, Plus, Printer, ScanLine, Truck } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { Tabs } from '../../components/common/Tabs';
import { PrintDocumentModal, PrintDocPayload } from '../../components/common/PrintDocumentModal';
import type { BinLocation, InboundGrn, PickingWave, WarehouseNode, YardAppointment } from '../../types/domain';
import { useApp } from '../../app/AppContext';
import { wmsApi } from '../../api/services';

export const WmsControlTowerPage: React.FC = () => {
  const { warehouses, waves, grns, yardAppointments, advanceYardAppointment, addYardAppointment, notify } = useApp();
  const [tab, setTab] = useState<'SITES' | 'YARD'>('SITES');
  const [yardModalOpen, setYardModalOpen] = useState(false);
  const [carrier, setCarrier] = useState('JB Hunt Freight');
  const [trailerId, setTrailerId] = useState('TRL-9920');
  const [warehouse, setWarehouse] = useState('Newark FC-02');
  const [dock, setDock] = useState('Dock A-04');
  const [apptType, setApptType] = useState<'INBOUND' | 'OUTBOUND'>('INBOUND');
  const [poOrManifest, setPoOrManifest] = useState('PO-90412');

  const avgUtil = useMemo(
    () => (warehouses.reduce((sum, w) => sum + w.utilizationPct, 0) / Math.max(1, warehouses.length)).toFixed(1),
    [warehouses]
  );

  const siteColumns: ColumnDef<WarehouseNode>[] = [
    { key: 'code', header: 'Facility Code', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.code}</span> },
    { key: 'name', header: 'Warehouse', render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'region', header: 'Region', render: (r) => r.region },
    {
      key: 'util',
      header: 'Capacity Util.',
      render: (r) => (
        <div className="flex items-center gap-2">
          <div className="w-16 h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
            <div
              className={`h-full ${r.utilizationPct >= 90 ? 'bg-error' : 'bg-brand-primary'}`}
              style={{ width: `${r.utilizationPct}%` }}
            />
          </div>
          <span className="tabular-nums text-xs">{r.utilizationPct}%</span>
        </div>
      ),
    },
    { key: 'docks', header: 'Active Docks', render: (r) => <span className="tabular-nums text-xs">{r.dockDoorsActive}/{r.dockDoorsTotal}</span> },
    { key: 'pickRate', header: 'Pick Rate', render: (r) => <span className="tabular-nums">{r.pickRatePerHr}/hr</span> },
    { key: 'status', header: 'Health', render: (r) => <StatusBadge status={r.status} /> },
  ];

  const yardColumns: ColumnDef<YardAppointment>[] = [
    { key: 'num', header: 'Appt #', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.appointmentNumber}</span> },
    { key: 'carrier', header: 'Carrier & Trailer', render: (r) => <span>{r.carrier} · <span className="font-mono text-xs">{r.trailerId}</span></span> },
    { key: 'wh', header: 'Facility & Dock', render: (r) => <span>{r.warehouse} · <strong>{r.dock}</strong></span> },
    { key: 'type', header: 'Flow', render: (r) => <span className="text-xs font-medium">{r.type}</span> },
    { key: 'ref', header: 'Ref #', render: (r) => <span className="font-mono text-xs">{r.poOrManifest}</span> },
    { key: 'time', header: 'Slot', render: (r) => <span className="text-xs tabular-nums">{r.scheduledTime}</span> },
    { key: 'status', header: 'Yard Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      align: 'right',
      render: (r) =>
        r.status !== 'DEPARTED' ? (
          <button
            type="button"
            onClick={async () => {
              const ok = await advanceYardAppointment(r.id);
              if (ok) {
                notify('Yard Gate Updated', `Trailer ${r.trailerId} advanced to next dock stage.`, 'success');
              }
            }}
            className="px-2.5 py-1 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap"
          >
            {r.status === 'SCHEDULED' ? 'Check In' : r.status === 'CHECKED_IN' ? 'Assign Dock' : 'Depart Trailer'}
          </button>
        ) : (
          <span className="text-xs text-light-on-surface-variant">Completed</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="WMS Control Tower & Yard Management"
        subtitle="Multi-site warehouse capacity, dock door utilization, yard scheduling, and floor execution"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Warehouses (WMS)' }]}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/warehouses/rf-station" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-brand-primary/40 bg-light-primary-container/40 dark:bg-dark-primary-container/30 text-brand-primary dark:text-dark-primary text-xs font-semibold hover:opacity-90 whitespace-nowrap">
              <ScanLine className="w-3.5 h-3.5" /> RF Scan-to-Pack
            </Link>
            <Link to="/warehouses/receiving" className="px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap">
              Inbound &amp; GRN
            </Link>
            <Link to="/warehouses/waves" className="px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap">
              Wave Picking
            </Link>
            <Link to="/warehouses/locations" className="px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap">
              Locations &amp; Bins
            </Link>
            <button
              type="button"
              onClick={() => setYardModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap"
            >
              <Truck className="w-3.5 h-3.5" /> Book Dock Slot
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard title="Active Fulfillment Nodes" value={String(warehouses.length)} subtitle={`${warehouses.filter((w) => w.status === 'HEALTHY').length} healthy · ${warehouses.filter((w) => w.status !== 'HEALTHY').length} congested`} />
        <KpiCard title="Avg. Space Utilization" value={`${avgUtil}%`} delta="+2.1%" trend="up" />
        <KpiCard title="Active Picking Waves" value={String(waves.filter((w) => w.status !== 'COMPLETED').length)} subtitle={`${waves.length} total waves`} />
        <KpiCard title="Open Inbound GRNs" value={String(grns.filter((g) => g.status !== 'COMPLETED').length)} subtitle={`${yardAppointments.filter((y) => y.status !== 'DEPARTED').length} active yard trailers`} />
      </div>

      <Tabs
        activeTab={tab}
        onChange={(t) => setTab(t as 'SITES' | 'YARD')}
        tabs={[
          { id: 'SITES', label: 'Facility Network', count: warehouses.length },
          { id: 'YARD', label: 'Yard & Dock Appointments', count: yardAppointments.length },
        ]}
      />

      {tab === 'SITES' ? (
        <DataTable
          data={warehouses}
          columns={siteColumns}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search warehouse code, name, or region..."
          searchFilter={(r, q) => r.code.toLowerCase().includes(q) || r.name.toLowerCase().includes(q) || r.region.toLowerCase().includes(q)}
        />
      ) : (
        <DataTable
          data={yardAppointments}
          columns={yardColumns}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search appointment, carrier, trailer, or dock..."
          searchFilter={(r, q) =>
            r.appointmentNumber.toLowerCase().includes(q) ||
            r.carrier.toLowerCase().includes(q) ||
            r.trailerId.toLowerCase().includes(q) ||
            r.dock.toLowerCase().includes(q)
          }
        />
      )}

      <Modal open={yardModalOpen} title="Book Yard & Dock Appointment" onClose={() => setYardModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await addYardAppointment({
              carrier,
              trailerId: trailerId.toUpperCase(),
              warehouse,
              dock,
              type: apptType,
              scheduledTime: 'Today 16:30',
              poOrManifest,
            });
            if (ok) {
              setYardModalOpen(false);
              setTab('YARD');
              notify('Dock Slot Booked', `Scheduled ${carrier} (${trailerId}) at ${warehouse} ${dock}.`, 'success');
            }
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Carrier</label>
              <input required value={carrier} onChange={(e) => setCarrier(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Trailer ID</label>
              <input required value={trailerId} onChange={(e) => setTrailerId(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Warehouse</label>
              <select value={warehouse} onChange={(e) => setWarehouse(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
                {warehouses.map((w) => (
                  <option key={w.id} value={w.name}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Dock Door</label>
              <input required value={dock} onChange={(e) => setDock(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Flow Type</label>
              <select value={apptType} onChange={(e) => setApptType(e.target.value as 'INBOUND' | 'OUTBOUND')} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
                <option value="INBOUND">Inbound</option>
                <option value="OUTBOUND">Outbound</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Reference (PO or Manifest #)</label>
            <input required value={poOrManifest} onChange={(e) => setPoOrManifest(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setYardModalOpen(false)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">Confirm Slot</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const WmsInboundGrnPage: React.FC = () => {
  const { grns, purchaseOrders, completeGrnPutaway, createGrnFromPo, notify } = useApp();
  const [asnOpen, setAsnOpen] = useState(false);
  const approvedPos = useMemo(() => purchaseOrders.filter((p) => p.status === 'APPROVED'), [purchaseOrders]);
  const [selectedPoId, setSelectedPoId] = useState(approvedPos[0]?.id ?? '');
  const [dock, setDock] = useState('Dock B-02');

  const columns: ColumnDef<InboundGrn>[] = [
    { key: 'grn', header: 'GRN #', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.grnNumber}</span> },
    { key: 'po', header: 'PO #', render: (r) => <span className="font-mono text-xs">{r.poNumber}</span> },
    { key: 'sku', header: 'SKU', render: (r) => <span className="font-mono text-xs">{r.sku}</span> },
    { key: 'supplier', header: 'Supplier', render: (r) => r.supplier },
    { key: 'wh', header: 'Warehouse & Dock', render: (r) => <span>{r.warehouse} · {r.dock}</span> },
    { key: 'bin', header: 'Put-Away Bin', render: (r) => <span className="font-mono text-xs">{r.putawayBin}</span> },
    { key: 'qty', header: 'Received / Expected', align: 'right', render: (r) => <span className="tabular-nums">{r.receivedQty} / {r.expectedQty}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      align: 'right',
      render: (r) =>
        r.status !== 'COMPLETED' ? (
          <button
            type="button"
            onClick={async () => {
              const targetBin = r.putawayBin === 'Pending' ? 'Z2-R04-B08' : r.putawayBin;
              const ok = await completeGrnPutaway(r.id, targetBin);
              if (ok) {
                notify('GRN Put-Away Completed', `${r.grnNumber} stowed in ${targetBin}. IMS stock incremented.`, 'success');
              }
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap"
          >
            <CheckCircle2 className="w-3 h-3" /> Complete Put-Away
          </button>
        ) : (
          <span className="text-xs text-light-on-surface-variant">Stowed</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Inbound Receiving, GRN & Directed Put-Away"
        subtitle="Receive approved POs at dock doors and automatically increment IMS inventory upon put-away"
        breadcrumbs={[{ label: 'Warehouses', to: '/warehouses' }, { label: 'Inbound & GRN' }]}
        actions={
          <button
            type="button"
            disabled={approvedPos.length === 0}
            onClick={() => {
              setSelectedPoId(approvedPos[0]?.id ?? '');
              setAsnOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-40 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Schedule ASN from PO ({approvedPos.length})
          </button>
        }
      />
      <DataTable
        data={grns}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search GRN, PO, SKU, or supplier..."
        searchFilter={(r, q) =>
          r.grnNumber.toLowerCase().includes(q) ||
          r.poNumber.toLowerCase().includes(q) ||
          r.sku.toLowerCase().includes(q) ||
          r.supplier.toLowerCase().includes(q)
        }
      />

      <Modal open={asnOpen} title="Schedule Inbound ASN from Approved PO" onClose={() => setAsnOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!selectedPoId) return;
            const ok = await createGrnFromPo(selectedPoId, dock);
            if (ok) {
              setAsnOpen(false);
              notify('Inbound ASN Scheduled', `Created dock receiving ticket at ${dock}.`, 'success');
            }
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Approved Purchase Order</label>
            <select value={selectedPoId} onChange={(e) => setSelectedPoId(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
              {approvedPos.map((po) => (
                <option key={po.id} value={po.id}>
                  {po.poNumber} — {po.supplier} ({po.qty}× {po.sku} → {po.warehouse})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Receiving Dock</label>
            <input required value={dock} onChange={(e) => setDock(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAsnOpen(false)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">Create GRN</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const WmsWavePickingPage: React.FC = () => {
  const { waves, orders, warehouses, hasPermission, createWave, advanceWave, notify } = useApp();
  const canReleaseWave = hasPermission('WMS.WAVE.RELEASE');
  const [modalOpen, setModalOpen] = useState(false);
  const [printDoc, setPrintDoc] = useState<PrintDocPayload | null>(null);
  const [warehouse, setWarehouse] = useState('Newark FC-02');
  const [zone, setZone] = useState('Zone A (Fast-Move)');
  const [pickerTeam, setPickerTeam] = useState('Alpha Shift');
  const [strategy, setStrategy] = useState<PickingWave['strategy']>('Batch Pick');

  const allocatedOrders = useMemo(
    () => orders.filter((o) => o.status === 'ALLOCATED'),
    [orders]
  );

  const columns: ColumnDef<PickingWave>[] = [
    { key: 'wave', header: 'Wave #', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.waveNumber}</span> },
    { key: 'wh', header: 'Warehouse', render: (r) => r.warehouse },
    { key: 'zone', header: 'Zone & Strategy', render: (r) => <span>{r.zone} <span className="text-xs text-light-on-surface-variant">· {r.strategy}</span></span> },
    { key: 'orders', header: 'Orders / Units', render: (r) => <span className="tabular-nums">{r.orders} ({r.units} u)</span> },
    {
      key: 'progress',
      header: 'RF Progress',
      render: (r) => (
        <div className="flex items-center gap-2">
          <div className="w-20 h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
            <div className="h-full bg-brand-primary" style={{ width: `${r.progressPct}%` }} />
          </div>
          <span className="tabular-nums text-xs font-medium">{r.progressPct}%</span>
        </div>
      ),
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'RF Execution & Print',
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={async () => {
              try {
                const res = await wmsApi.getPickList(r.id);
                setPrintDoc({
                  kind: 'PICK_LIST',
                  wave: res?.wave ? { ...r, ...res.wave } : r,
                  orders:
                    res?.orders && res.orders.length > 0
                      ? res.orders
                      : orders.filter((o) => r.orderIds.includes(o.id)),
                });
              } catch {
                setPrintDoc({
                  kind: 'PICK_LIST',
                  wave: r,
                  orders: orders.filter((o) => r.orderIds.includes(o.id)),
                });
              }
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap"
          >
            <Printer className="w-3 h-3" /> Pick List
          </button>
          {r.status !== 'COMPLETED' ? (
            <button
              type="button"
              disabled={!canReleaseWave}
              onClick={async () => {
                const ok = await advanceWave(r.id);
                if (ok) {
                  notify(
                    r.status === 'NEW' ? 'Wave Released to RF' : 'RF Pick Progress Updated',
                    `${r.waveNumber} updated on floor scanners.`,
                    'success'
                  );
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-40 whitespace-nowrap"
            >
              <Play className="w-3 h-3" /> {r.status === 'NEW' ? 'Release Wave' : r.progressPct < 80 ? 'Scan Picks (+50%)' : 'Complete Wave'}
            </button>
          ) : (
            <span className="text-xs text-light-on-surface-variant">Ready to Pack</span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Wave & Waveless Picking Execution"
        subtitle="Plan batch, zone, or waveless picking waves from allocated OMS orders, print pick lists, and track RF progress"
        breadcrumbs={[{ label: 'Warehouses', to: '/warehouses' }, { label: 'Wave Picking' }]}
        actions={
          <div className="flex items-center gap-2">
            <Link
              to="/warehouses/rf-station"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap"
            >
              <ScanLine className="w-3.5 h-3.5" /> Open RF Station
            </Link>
            <button
              type="button"
              disabled={!canReleaseWave}
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-40 whitespace-nowrap"
            >
              {canReleaseWave ? <Plus className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
              Plan Wave ({allocatedOrders.length} Allocated)
            </button>
          </div>
        }
      />

      <DataTable
        data={waves}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search wave #, warehouse, strategy, or zone..."
        searchFilter={(r, q) =>
          r.waveNumber.toLowerCase().includes(q) ||
          r.warehouse.toLowerCase().includes(q) ||
          r.zone.toLowerCase().includes(q) ||
          r.strategy.toLowerCase().includes(q)
        }
      />
      <PrintDocumentModal doc={printDoc} onClose={() => setPrintDoc(null)} />

      <Modal open={modalOpen} title="Plan New Picking Wave" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const matchingOrderIds = allocatedOrders.filter((o) => o.warehouse === warehouse).map((o) => o.id);
            const fallbackIds = matchingOrderIds.length > 0 ? matchingOrderIds : allocatedOrders.slice(0, 2).map((o) => o.id);
            const ok = await createWave(warehouse, zone, pickerTeam, strategy, fallbackIds);
            if (ok) {
              setModalOpen(false);
              notify('Picking Wave Created', `Wave planned for ${warehouse} (${strategy}).`, 'success');
            }
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Warehouse</label>
              <select value={warehouse} onChange={(e) => setWarehouse(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
                {warehouses.map((w) => (
                  <option key={w.id} value={w.name}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Picking Strategy</label>
              <select value={strategy} onChange={(e) => setStrategy(e.target.value as PickingWave['strategy'])} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
                <option value="Batch Pick">Batch Pick</option>
                <option value="Zone Pick">Zone Pick</option>
                <option value="Waveless Continuous">Waveless Continuous</option>
                <option value="Single-Line Express">Single-Line Express</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Pick Zone</label>
              <input required value={zone} onChange={(e) => setZone(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Picker Team</label>
              <input required value={pickerTeam} onChange={(e) => setPickerTeam(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="text-xs text-light-on-surface-variant">
            Will automatically group allocated orders queued at <strong>{warehouse}</strong> and transition them to PICKING.
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">Create Wave</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const WarehouseLocationsPage: React.FC = () => {
  const { binLocations, warehouses, addBinLocation, notify } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [warehouse, setWarehouse] = useState('Newark FC-02');
  const [zone, setZone] = useState('Zone A');
  const [aisle, setAisle] = useState('A-09');
  const [binCode, setBinCode] = useState('');
  const [storageType, setStorageType] = useState<BinLocation['type']>('Pickable');

  return (
    <div className="space-y-5">
      <PageHeader
        title="Warehouse Slotting & Bin Locations"
        subtitle="Configure zones, aisles, pickable bins, bulk reserves, and cold-storage occupancy"
        breadcrumbs={[{ label: 'Warehouses', to: '/warehouses' }, { label: 'Locations & Bins' }]}
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Add Bin Location
          </button>
        }
      />
      <DataTable
        data={binLocations}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search warehouse, zone, bin, or SKU..."
        searchFilter={(r, q) =>
          r.warehouse.toLowerCase().includes(q) ||
          r.zone.toLowerCase().includes(q) ||
          r.bin.toLowerCase().includes(q) ||
          (r.skuAssigned?.toLowerCase().includes(q) ?? false)
        }
        columns={[
          { key: 'wh', header: 'Warehouse', render: (r) => r.warehouse },
          { key: 'zone', header: 'Zone', render: (r) => r.zone },
          { key: 'aisle', header: 'Aisle', render: (r) => <span className="font-mono text-xs">{r.aisle}</span> },
          { key: 'bin', header: 'Bin Code', render: (r) => <span className="font-mono text-xs font-medium text-brand-primary dark:text-dark-primary">{r.bin}</span> },
          { key: 'type', header: 'Storage Type', render: (r) => r.type },
          { key: 'sku', header: 'Slotted SKU', render: (r) => <span className="font-mono text-xs">{r.skuAssigned ?? 'Open'}</span> },
          {
            key: 'cap',
            header: 'Occupancy',
            render: (r) => (
              <div className="flex items-center gap-2">
                <div className="w-16 h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                  <div className="h-full bg-brand-primary" style={{ width: `${r.capacityPct}%` }} />
                </div>
                <span className="tabular-nums text-xs">{r.capacityPct}%</span>
              </div>
            ),
          },
        ]}
      />
      <Modal open={modalOpen} title="Add Warehouse Bin Location" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await addBinLocation({
              warehouse,
              zone,
              aisle: aisle.toUpperCase(),
              bin: binCode.toUpperCase(),
              type: storageType,
              capacityPct: 0,
            });
            if (ok) {
              setModalOpen(false);
              setBinCode('');
              notify('Bin Location Registered', `Bin ${binCode.toUpperCase()} added to ${warehouse}.`, 'success');
            }
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Warehouse</label>
              <select value={warehouse} onChange={(e) => setWarehouse(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
                {warehouses.map((w) => (
                  <option key={w.id} value={w.name}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Storage Type</label>
              <select value={storageType} onChange={(e) => setStorageType(e.target.value as BinLocation['type'])} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
                <option value="Pickable">Pickable</option>
                <option value="Cold Storage">Cold Storage</option>
                <option value="Bulk Reserve">Bulk Reserve</option>
                <option value="Staging">Staging</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Zone</label>
              <input required value={zone} onChange={(e) => setZone(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Aisle</label>
              <input required value={aisle} onChange={(e) => setAisle(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Bin Code</label>
              <input required value={binCode} onChange={(e) => setBinCode(e.target.value)} placeholder="Z1-R09-B04" className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">Save Location</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

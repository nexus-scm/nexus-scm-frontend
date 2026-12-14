import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Plus } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { MOCK_GRNS, MOCK_WAREHOUSES, MOCK_WAVES } from '../../mocks/scmData';
import type { InboundGrn, PickingWave, WarehouseNode } from '../../types/domain';
import { useApp } from '../../app/AppContext';
import { warehouseApi } from '../../api/services';

export const WmsControlTowerPage: React.FC = () => {
  const [warehouses, setWarehouses] = useState<WarehouseNode[]>(MOCK_WAREHOUSES);

  useEffect(() => {
    warehouseApi.list(0, 50)
      .then((res) => {
        if (res.content?.length) {
          setWarehouses(res.content.map((w) => ({
            id: w.id,
            code: w.code,
            name: w.name,
            region: 'US-East',
            utilizationPct: 78,
            activeWaves: 4,
            openGrns: 0,
            pickRatePerHr: 165,
            status: 'HEALTHY',
          })));
        }
      })
      .catch(() => {});
  }, []);

  const columns: ColumnDef<WarehouseNode>[] = [
    { key: 'code', header: 'Facility Code', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.code}</span> },
    { key: 'name', header: 'Warehouse', render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'region', header: 'Region', render: (r) => r.region },
    { key: 'util', header: 'Capacity Util.', render: (r) => <span className="tabular-nums">{r.utilizationPct}%</span> },
    { key: 'waves', header: 'Active Waves', render: (r) => <span className="tabular-nums">{r.activeWaves}</span> },
    { key: 'pickRate', header: 'Pick Rate', render: (r) => <span className="tabular-nums">{r.pickRatePerHr}/hr</span> },
    { key: 'status', header: 'Health', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="WMS Control Tower"
        subtitle="Multi-site warehouse capacity, dock throughput, and floor execution visibility"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Warehouses (WMS)' }]}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/warehouses/receiving" className="px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low">
              Inbound & GRN
            </Link>
            <Link to="/warehouses/waves" className="px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low">
              Wave Picking
            </Link>
            <Link to="/warehouses/locations" className="px-3 py-1.5 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary">
              Locations & Bins
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard title="Active Fulfillment Nodes" value="4" subtitle="3 Healthy • 1 Congested" />
        <KpiCard title="Avg. Space Utilization" value="80.3%" delta="+2.1%" trend="up" />
        <KpiCard title="Open Picking Waves" value="21" subtitle="866 orders queued" />
        <KpiCard title="Inbound Dock Queue" value="14 GRNs" subtitle="2 awaiting put-away" />
      </div>

      <DataTable
        data={warehouses}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search warehouse code or region..."
        searchFilter={(r, q) => r.code.toLowerCase().includes(q) || r.name.toLowerCase().includes(q) || r.region.toLowerCase().includes(q)}
      />
    </div>
  );
};

export const WmsInboundGrnPage: React.FC = () => {
  const { notify } = useApp();
  const [grns, setGrns] = useState<InboundGrn[]>(MOCK_GRNS);

  const columns: ColumnDef<InboundGrn>[] = [
    { key: 'grn', header: 'GRN #', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.grnNumber}</span> },
    { key: 'po', header: 'PO #', render: (r) => <span className="font-mono text-xs">{r.poNumber}</span> },
    { key: 'supplier', header: 'Supplier', render: (r) => r.supplier },
    { key: 'dock', header: 'Dock', render: (r) => r.dock },
    { key: 'bin', header: 'Put-Away Bin', render: (r) => <span className="font-mono text-xs">{r.putawayBin}</span> },
    { key: 'qty', header: 'Received / Expected', render: (r) => <span className="tabular-nums">{r.receivedQty} / {r.expectedQty}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      align: 'right',
      render: (r) =>
        r.status !== 'COMPLETED' ? (
          <button
            type="button"
            onClick={() => {
              setGrns((prev) => prev.map((g) => (g.id === r.id ? { ...g, status: 'COMPLETED', receivedQty: g.expectedQty, putawayBin: 'Z2-R01-B08' } : g)));
              notify('Put-Away Completed (UI Demo)', `${r.grnNumber} moved to bin Z2-R01-B08.`, 'success', true);
            }}
            className="px-2.5 py-1 rounded bg-light-primary-container text-light-on-primary-container text-xs font-medium"
          >
            Complete Put-Away
          </button>
        ) : (
          <span className="text-xs text-light-on-surface-variant">Done</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Inbound Receiving, GRN & Put-Away"
        subtitle="Dock scheduling, goods receipt note verification, and directed bin put-away"
        breadcrumbs={[{ label: 'Warehouses', to: '/warehouses' }, { label: 'Inbound & GRN' }]}
      />
      <DataTable data={grns} columns={columns} keyExtractor={(r) => r.id} searchPlaceholder="Search GRN, PO, or supplier..." searchFilter={(r, q) => r.grnNumber.toLowerCase().includes(q) || r.poNumber.toLowerCase().includes(q)} />
    </div>
  );
};

export const WmsWavePickingPage: React.FC = () => {
  const { notify } = useApp();
  const [waves, setWaves] = useState<PickingWave[]>(MOCK_WAVES);

  const columns: ColumnDef<PickingWave>[] = [
    { key: 'wave', header: 'Wave #', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.waveNumber}</span> },
    { key: 'wh', header: 'Warehouse', render: (r) => r.warehouse },
    { key: 'zone', header: 'Pick Zone', render: (r) => r.zone },
    { key: 'orders', header: 'Orders / Units', render: (r) => <span className="tabular-nums">{r.orders} ({r.units} u)</span> },
    { key: 'progress', header: 'Progress', render: (r) => <span className="tabular-nums font-medium">{r.progressPct}%</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      align: 'right',
      render: (r) =>
        r.status === 'NEW' ? (
          <button
            type="button"
            onClick={async () => {
              setWaves((prev) => prev.map((w) => (w.id === r.id ? { ...w, status: 'PICKING', progressPct: 15 } : w)));
              try {
                await warehouseApi.releaseWave(r.warehouse, r.id);
                notify('Wave Released', `${r.waveNumber} dispatched to RF scanners.`, 'success', false);
              } catch {
                notify('Wave Released (UI Demo)', `${r.waveNumber} dispatched to RF scanners.`, 'success', true);
              }
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-brand-primary text-white text-xs font-medium"
          >
            <Play className="w-3 h-3" /> Release Wave
          </button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Wave Picking, Packing & Dispatch"
        subtitle="Release picking waves, monitor RF picker progress, and stage outbound packs"
        breadcrumbs={[{ label: 'Warehouses', to: '/warehouses' }, { label: 'Wave Picking' }]}
      />
      <DataTable data={waves} columns={columns} keyExtractor={(r) => r.id} searchPlaceholder="Search wave or zone..." searchFilter={(r, q) => r.waveNumber.toLowerCase().includes(q) || r.zone.toLowerCase().includes(q)} />
    </div>
  );
};

export const WarehouseLocationsPage: React.FC = () => {
  const { notify } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [locations, setLocations] = useState([
    { id: 'loc-1', warehouse: 'Newark FC-02', zone: 'Zone A', aisle: 'A-04', bin: 'Z1-R04-B12', type: 'Pickable', capacity: '92%' },
    { id: 'loc-2', warehouse: 'Chicago Hub-01', zone: 'Zone C (Cold)', aisle: 'C-01', bin: 'Z3-R02-B05', type: 'Cold Storage', capacity: '64%' },
    { id: 'loc-3', warehouse: 'LA West-03', zone: 'Zone B', aisle: 'B-11', bin: 'Z2-R11-B01', type: 'Bulk Reserve', capacity: '98%' },
  ]);
  const [binCode, setBinCode] = useState('');

  return (
    <div className="space-y-5">
      <PageHeader
        title="Warehouse & Location Management"
        subtitle="Configure zones, aisles, pickable bins, and cold-storage locations"
        breadcrumbs={[{ label: 'Warehouses', to: '/warehouses' }, { label: 'Locations & Bins' }]}
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">
            <Plus className="w-4 h-4" /> Add Bin Location
          </button>
        }
      />
      <DataTable
        data={locations}
        keyExtractor={(r) => r.id}
        columns={[
          { key: 'wh', header: 'Warehouse', render: (r) => r.warehouse },
          { key: 'zone', header: 'Zone', render: (r) => r.zone },
          { key: 'aisle', header: 'Aisle', render: (r) => <span className="font-mono text-xs">{r.aisle}</span> },
          { key: 'bin', header: 'Bin Code', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.bin}</span> },
          { key: 'type', header: 'Storage Type', render: (r) => r.type },
          { key: 'cap', header: 'Occupancy', render: (r) => r.capacity },
        ]}
      />
      <Modal open={modalOpen} title="Add Warehouse Bin Location" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setLocations((p) => [...p, { id: `loc-${Date.now()}`, warehouse: 'Newark FC-02', zone: 'Zone A', aisle: 'A-09', bin: binCode.toUpperCase(), type: 'Pickable', capacity: '0%' }]);
            setModalOpen(false);
            setBinCode('');
            notify('Location Added (UI Demo)', `Bin ${binCode.toUpperCase()} registered.`, 'success', true);
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Bin Code</label>
            <input required value={binCode} onChange={(e) => setBinCode(e.target.value)} placeholder="Z1-R09-B04" className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded border border-light-outline-variant text-xs">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium">Save Location</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

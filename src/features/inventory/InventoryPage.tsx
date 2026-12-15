import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  CheckCircle2,
  ClipboardCheck,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShoppingCart,
  Upload,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { Tabs } from '../../components/common/Tabs';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { Drawer } from '../../components/common/Drawer';
import type { CycleCountTask, InventoryRecord, LotBatchRecord, ProductBundle, StockMovement } from '../../types/domain';
import { useApp } from '../../app/AppContext';
import { downloadCsv } from '../../services/csvExport';

const SAMPLE_INV_CSV = `sku,name,warehouse,binLocation,onHand,reorderPoint,unitCost,batch,expiryDate
NX-PRO-400,Enterprise Edge Gateway,Chicago Hub-01,Z1-R08-B02,120,40,780,BCH-2612Z,
NX-BTY-510,Cold-Chain Lithium Pack,Newark FC-02,Z3-R04-B01,350,80,42,BCH-2612M,2028-03-31
NX-RFID-88,UHF Pallet RFID Tag (100pk),Dallas DC-04,Z2-R02-B09,500,100,19,BCH-2612R,`;

export const InventoryPage: React.FC = () => {
  const {
    inventory,
    lotBatches,
    bundles,
    cycleCounts,
    stockMovements,
    warehouses,
    hasPermission,
    notify,
    adjustInventory,
    transferStock,
    updateChannelBuffers,
    bulkImportInventory,
    addLotBatch,
    toggleLotQuarantine,
    createBundle,
    createCycleCount,
    submitBlindCycleCount,
    approveCycleCountVariance,
    recountCycleCount,
    draftReorderPo,
  } = useApp();

  const canAdjust = hasPermission('IMS.INVENTORY.ADJUST');

  const [viewTab, setViewTab] = useState('ALL');
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [lotModalOpen, setLotModalOpen] = useState(false);
  const [bundleModalOpen, setBundleModalOpen] = useState(false);
  const [cycleModalOpen, setCycleModalOpen] = useState(false);
  const [bufferModalItem, setBufferModalItem] = useState<InventoryRecord | null>(null);
  const [selectedLot, setSelectedLot] = useState<LotBatchRecord | null>(null);
  const [blindCountTask, setBlindCountTask] = useState<CycleCountTask | null>(null);
  const [blindQty, setBlindQty] = useState<number>(0);

  const [selectedId, setSelectedId] = useState(inventory[0]?.id ?? '');
  const [delta, setDelta] = useState(25);
  const [reason, setReason] = useState('Cycle Count Variance');

  const [trfSku, setTrfSku] = useState('NX-MED-900');
  const [trfFrom, setTrfFrom] = useState('Chicago Hub-01');
  const [trfTo, setTrfTo] = useState('Newark FC-02');
  const [trfQty, setTrfQty] = useState(20);

  const [bufShopify, setBufShopify] = useState(10);
  const [bufAmazon, setBufAmazon] = useState(10);
  const [bufEdi, setBufEdi] = useState(15);

  const [csvText, setCsvText] = useState(SAMPLE_INV_CSV);

  // New Lot Form
  const [newLotNo, setNewLotNo] = useState('LOT-MED-2612K');
  const [newLotSku, setNewLotSku] = useState('NX-MED-900');
  const [newLotWh, setNewLotWh] = useState('Newark FC-02');
  const [newLotBin, setNewLotBin] = useState('Z3-R01-B04');
  const [newLotExpiry, setNewLotExpiry] = useState('2027-08-30');
  const [newLotQty, setNewLotQty] = useState(60);
  const [newLotSerials, setNewLotSerials] = useState('SN-MED-909001, SN-MED-909002, SN-MED-909003');

  // New Bundle Form
  const [kitSku, setKitSku] = useState('KIT-PHARMA-PRO');
  const [kitName, setKitName] = useState('Pharma Express Cold-Chain Kit');
  const [kitWh, setKitWh] = useState('Chicago Hub-01');
  const [kitPrice, setKitPrice] = useState(1820);
  const [comp1Sku, setComp1Sku] = useState('NX-MED-900');
  const [comp1Qty, setComp1Qty] = useState(1);
  const [comp2Sku, setComp2Sku] = useState('NX-SEN-210');
  const [comp2Qty, setComp2Qty] = useState(2);

  // New Cycle Count Form
  const [ccInvId, setCcInvId] = useState(inventory[0]?.id ?? '');
  const [ccAssignee, setCcAssignee] = useState('M. Alvarez (Zone A)');

  const kpis = useMemo(() => {
    const totalOnHand = inventory.reduce((s, i) => s + i.onHand, 0);
    const totalReserved = inventory.reduce((s, i) => s + i.reserved, 0);
    const totalValue = inventory.reduce((s, i) => s + i.onHand * i.unitCost, 0);
    const alertCount = inventory.filter((i) => i.status !== 'IN_STOCK').length;
    return { totalOnHand, totalReserved, totalValue, alertCount };
  }, [inventory]);

  const filtered = useMemo(() => {
    if (viewTab === 'ALL') return inventory;
    if (viewTab === 'LOW') return inventory.filter((i) => i.status !== 'IN_STOCK');
    if (viewTab === 'A') return inventory.filter((i) => i.abcClass === 'A');
    return inventory;
  }, [inventory, viewTab]);

  const sortedFefoLots = useMemo(
    () => [...lotBatches].sort((a, b) => a.expiryDate.localeCompare(b.expiryDate)),
    [lotBatches]
  );

  const uniqueSkus = useMemo(() => Array.from(new Set(inventory.map((i) => i.sku))), [inventory]);

  const computeVirtualBundleAtp = (bundle: ProductBundle): number => {
    if (bundle.components.length === 0) return 0;
    const limits = bundle.components.map((comp) => {
      const inv = inventory.find((i) => i.sku === comp.sku && i.warehouse === bundle.warehouse);
      const avail = inv?.available ?? 0;
      return Math.floor(avail / Math.max(1, comp.qtyPerKit));
    });
    return Math.max(0, Math.min(...limits));
  };

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    const safeDelta = Number.isFinite(delta) ? delta : 0;
    const target = inventory.find((i) => i.id === selectedId) ?? inventory[0];
    if (!target || safeDelta === 0) {
      setAdjustOpen(false);
      return;
    }
    const ok = await adjustInventory(target.id, safeDelta, reason);
    if (ok) {
      setAdjustOpen(false);
      notify(
        'Cycle Count Applied',
        `Updated ${target.sku} (${target.warehouse}) by ${safeDelta > 0 ? `+${safeDelta}` : safeDelta} units.`,
        'success'
      );
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await transferStock(trfSku, trfFrom, trfTo, trfQty);
    if (!ok) return;
    setTransferOpen(false);
    notify('Inter-Warehouse STO Executed', `Moved ${trfQty} units of ${trfSku} from ${trfFrom} → ${trfTo}.`, 'success');
  };

  const handleCsvImport = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      notify('Invalid CSV', 'Provide a header row and at least one SKU data row.', 'error');
      return;
    }
    const parsed = lines.slice(1).map((line) => {
      const cols = line.split(',').map((c) => c.trim());
      return {
        sku: cols[0] || 'NX-IMP-01',
        name: cols[1] || 'Imported Item',
        warehouse: cols[2] || 'Newark FC-02',
        binLocation: cols[3] || 'Z1-R01-B01',
        onHand: Math.max(0, Number(cols[4]) || 0),
        reorderPoint: Math.max(0, Number(cols[5]) || 25),
        unitCost: Math.max(1, Number(cols[6]) || 50),
        batch: cols[7] || undefined,
        expiryDate: cols[8] || undefined,
      };
    });
    const count = await bulkImportInventory(csvText, parsed);
    if (count > 0) {
      setImportOpen(false);
      notify('Bulk SKU CSV Imported', `Ingested ${count} inventory rows into the unified ledger.`, 'success');
    }
  };

  const openBufferModal = (item: InventoryRecord) => {
    setBufferModalItem(item);
    setBufShopify(item.channelBuffers.shopify);
    setBufAmazon(item.channelBuffers.amazon);
    setBufEdi(item.channelBuffers.edi);
  };

  const stockColumns: ColumnDef<InventoryRecord>[] = [
    {
      key: 'sku',
      header: 'SKU & Bin',
      sortable: true,
      sortValue: (r) => r.sku,
      render: (r) => (
        <div>
          <div className="font-mono text-xs font-medium text-brand-primary dark:text-dark-primary">{r.sku}</div>
          <div className="font-mono text-[11px] text-light-on-surface-variant">{r.binLocation}</div>
        </div>
      ),
    },
    {
      key: 'name',
      header: 'Product',
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <div className="font-medium">{r.name}</div>
          <div className="text-[11px] text-light-on-surface-variant">
            Batch {r.batch}
            {r.expiryDate ? ` · Exp ${r.expiryDate}` : ''}
          </div>
        </div>
      ),
    },
    { key: 'warehouse', header: 'Node', sortable: true, sortValue: (r) => r.warehouse, render: (r) => r.warehouse },
    { key: 'abc', header: 'ABC', render: (r) => <span className="font-mono text-xs font-semibold">{r.abcClass}</span> },
    { key: 'onHand', header: 'On Hand', align: 'right', sortable: true, sortValue: (r) => r.onHand, render: (r) => <span className="tabular-nums">{r.onHand}</span> },
    { key: 'reserved', header: 'Reserved', align: 'right', render: (r) => <span className="tabular-nums text-[#9A5500] dark:text-amber-400">{r.reserved}</span> },
    { key: 'available', header: 'ATP Avail.', align: 'right', sortable: true, sortValue: (r) => r.available, render: (r) => <span className="tabular-nums font-semibold">{r.available}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1.5">
          {r.status !== 'IN_STOCK' && (
            <button
              type="button"
              onClick={async () => {
                const po = await draftReorderPo(r.id);
                if (po) {
                  notify('Replenishment PO Drafted', `${po.poNumber} drafted for ${r.sku}.`, 'success');
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap"
            >
              <ShoppingCart className="w-3 h-3" /> Reorder PO
            </button>
          )}
          <button
            type="button"
            onClick={() => openBufferModal(r)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high whitespace-nowrap"
          >
            <RefreshCw className="w-3 h-3" /> Sync ATP
          </button>
        </div>
      ),
    },
  ];

  const lotColumns: ColumnDef<LotBatchRecord>[] = [
    {
      key: 'fefo',
      header: 'FEFO Priority',
      render: (r) => {
        const idx = sortedFefoLots.findIndex((x) => x.id === r.id) + 1;
        return <span className="font-mono text-xs font-semibold">#{idx}</span>;
      },
    },
    { key: 'lot', header: 'Lot / Batch #', render: (r) => <span className="font-mono text-xs font-medium text-brand-primary dark:text-dark-primary">{r.lotNumber}</span> },
    {
      key: 'sku',
      header: 'SKU & Product',
      render: (r) => (
        <div>
          <span className="font-mono text-xs font-medium">{r.sku}</span>
          <div className="text-[11px] text-light-on-surface-variant">{r.productName}</div>
        </div>
      ),
    },
    { key: 'loc', header: 'Node & Bin', render: (r) => <span>{r.warehouse} · <span className="font-mono text-xs">{r.binLocation}</span></span> },
    {
      key: 'exp',
      header: 'Expiry (FEFO)',
      sortable: true,
      sortValue: (r) => r.expiryDate,
      render: (r) => (
        <span className={`font-mono text-xs tabular-nums ${r.status === 'EXPIRING_SOON' ? 'font-bold text-[#9A5500] dark:text-amber-400' : ''}`}>
          {r.expiryDate}
        </span>
      ),
    },
    {
      key: 'serials',
      header: 'Serial / IMEI',
      render: (r) =>
        r.serialTracking ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedLot(r);
            }}
            className="font-mono text-xs text-brand-primary dark:text-dark-primary hover:underline"
          >
            {r.serials.length} tracked →
          </button>
        ) : (
          <span className="text-xs text-light-on-surface-variant">Lot only</span>
        ),
    },
    { key: 'qty', header: 'Qty', align: 'right', render: (r) => <span className="tabular-nums font-semibold">{r.qtyOnHand}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status === 'EXPIRING_SOON' ? 'LOW_STOCK' : r.status} /> },
    {
      key: 'act',
      header: 'Control',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          disabled={!canAdjust}
          onClick={async (e) => {
            e.stopPropagation();
            const ok = await toggleLotQuarantine(r);
            if (ok) {
              notify('Lot Hold Updated', `${r.lotNumber} status updated.`, 'warning');
            }
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low disabled:opacity-40 whitespace-nowrap"
        >
          <ShieldAlert className="w-3 h-3" /> {r.status === 'QUARANTINED' ? 'Release' : 'Quarantine'}
        </button>
      ),
    },
  ];

  const cycleColumns: ColumnDef<CycleCountTask>[] = [
    { key: 'num', header: 'Task #', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.taskNumber}</span> },
    { key: 'bin', header: 'Warehouse & Bin', render: (r) => <span>{r.warehouse} · <span className="font-mono text-xs">{r.binLocation}</span></span> },
    { key: 'sku', header: 'SKU', render: (r) => <span className="font-mono text-xs">{r.sku}</span> },
    { key: 'assignee', header: 'Counter', render: (r) => r.assignedTo },
    {
      key: 'sys',
      header: 'System Qty',
      align: 'right',
      render: (r) =>
        r.systemQty === null || r.systemQty === undefined || r.status === 'PENDING' ? (
          <span className="text-xs text-light-on-surface-variant italic">Hidden (Blind)</span>
        ) : (
          <span className="tabular-nums font-mono text-xs">{r.systemQty}</span>
        ),
    },
    {
      key: 'cnt',
      header: 'Counted',
      align: 'right',
      render: (r) => <span className="tabular-nums font-mono text-xs font-semibold">{r.countedQty ?? '—'}</span>,
    },
    {
      key: 'var',
      header: 'Variance',
      align: 'right',
      render: (r) => {
        if (r.countedQty === undefined || r.countedQty === null || r.systemQty === null || r.systemQty === undefined) {
          return <span className="text-xs text-light-on-surface-variant">—</span>;
        }
        const diff = r.countedQty - r.systemQty;
        return (
          <span className={`font-mono text-xs font-semibold tabular-nums ${diff === 0 ? 'text-[#137333] dark:text-emerald-400' : 'text-[#B91C1C] dark:text-rose-400'}`}>
            {diff > 0 ? `+${diff}` : diff}
          </span>
        );
      },
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status === 'VARIANCE' ? 'DISPUTED' : r.status} /> },
    {
      key: 'act',
      header: 'Action',
      align: 'right',
      render: (r) => (
        <div className="flex justify-end gap-1.5">
          {r.status === 'PENDING' && (
            <button
              type="button"
              onClick={() => {
                setBlindCountTask(r);
                setBlindQty(0);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-brand-primary text-white text-xs font-medium whitespace-nowrap"
            >
              <ClipboardCheck className="w-3 h-3" /> Enter Blind Count
            </button>
          )}
          {r.status === 'VARIANCE' && (
            <>
              <button
                type="button"
                disabled={!canAdjust}
                onClick={async () => {
                  const ok = await recountCycleCount(r.id);
                  if (ok) {
                    notify('Recount Requested', `${r.taskNumber} reset for floor recount.`, 'info');
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium disabled:opacity-40 whitespace-nowrap"
              >
                Recount
              </button>
              <button
                type="button"
                disabled={!canAdjust}
                onClick={async () => {
                  const ok = await approveCycleCountVariance(r.id);
                  if (ok) {
                    notify('Variance Reconciled', `${r.taskNumber} approved and IMS stock updated.`, 'success');
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#16A34A] text-white text-xs font-medium disabled:opacity-40 whitespace-nowrap"
              >
                <CheckCircle2 className="w-3 h-3" /> Approve &amp; Post
              </button>
            </>
          )}
          {r.status === 'APPROVED' && <span className="text-xs text-light-on-surface-variant">Posted</span>}
        </div>
      ),
    },
  ];

  const movementColumns: ColumnDef<StockMovement>[] = [
    { key: 'ts', header: 'Timestamp', render: (r) => <span className="font-mono text-xs tabular-nums">{r.timestamp}</span> },
    { key: 'sku', header: 'SKU', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.sku}</span> },
    { key: 'wh', header: 'Warehouse', render: (r) => r.warehouse },
    { key: 'type', header: 'Event Type', render: (r) => <span className="font-mono text-xs">{r.type}</span> },
    {
      key: 'delta',
      header: 'Qty Delta',
      align: 'right',
      render: (r) => (
        <span className={`font-mono text-xs font-semibold tabular-nums ${r.delta > 0 ? 'text-[#137333] dark:text-emerald-400' : 'text-[#B91C1C] dark:text-rose-400'}`}>
          {r.delta > 0 ? `+${r.delta}` : r.delta}
        </span>
      ),
    },
    { key: 'ref', header: 'Reference', render: (r) => <span className="font-mono text-xs">{r.reference}</span> },
    { key: 'actor', header: 'Actor', render: (r) => <span className="text-xs text-light-on-surface-variant">{r.actor}</span> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Unified Inventory Ledger (IMS)"
        subtitle="Multi-node ATP, FEFO lot/serial expiry control, virtual BOM kits, blind cycle counts, and bulk CSV ingestion"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Inventory (IMS)' }]}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              disabled={!canAdjust}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs font-medium hover:bg-light-surface-container-low disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              Bulk CSV
            </button>
            <button
              type="button"
              onClick={() => setTransferOpen(true)}
              disabled={!canAdjust}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs font-medium hover:bg-light-surface-container-low disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              Transfer (STO)
            </button>
            <button
              type="button"
              onClick={() => setAdjustOpen(true)}
              disabled={!canAdjust}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              {canAdjust ? <Plus className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
              Cycle Adjust
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard title="Total On-Hand Units" value={kpis.totalOnHand.toLocaleString()} subtitle={`Across ${warehouses.length} facilities`} />
        <KpiCard title="Allocated / Reserved" value={kpis.totalReserved.toLocaleString()} subtitle="Locked for active OMS orders" />
        <KpiCard title="Inventory Valuation" value={`$${(kpis.totalValue / 1000).toFixed(1)}K`} subtitle="Weighted average FEFO/FIFO cost" />
        <KpiCard title="Replenishment & Expiry Alerts" value={`${kpis.alertCount + lotBatches.filter((l) => l.status === 'EXPIRING_SOON').length}`} subtitle={`${kpis.alertCount} low stock · ${lotBatches.filter((l) => l.status === 'EXPIRING_SOON').length} expiring lot`} />
      </div>

      <Tabs
        activeTab={viewTab}
        onChange={setViewTab}
        tabs={[
          { id: 'ALL', label: 'All SKUs', count: inventory.length },
          { id: 'LOW', label: 'Low & Out of Stock', count: kpis.alertCount },
          { id: 'LOTS', label: 'Lots, Serials & FEFO', count: lotBatches.length },
          { id: 'BUNDLES', label: 'Kits & Bundles (BOM)', count: bundles.length },
          { id: 'CYCLE', label: 'Blind Cycle Counts', count: cycleCounts.length },
          { id: 'LEDGER', label: 'Movement Ledger', count: stockMovements.length },
        ]}
      />

      {viewTab === 'LOTS' ? (
        <DataTable
          data={sortedFefoLots}
          columns={lotColumns}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search lot #, SKU, warehouse, or expiry date..."
          searchFilter={(r, q) =>
            r.lotNumber.toLowerCase().includes(q) ||
            r.sku.toLowerCase().includes(q) ||
            r.warehouse.toLowerCase().includes(q) ||
            r.expiryDate.includes(q)
          }
          toolbarExtra={
            <button
              type="button"
              disabled={!canAdjust}
              onClick={() => setLotModalOpen(true)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-brand-primary text-white text-xs font-medium disabled:opacity-40 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> Register Lot / Serial Batch
            </button>
          }
        />
      ) : viewTab === 'BUNDLES' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-light-on-surface-variant">
              Virtual kit ATP is dynamically calculated from real-time component stock — zero pre-kitting stock lock required.
            </p>
            <button
              type="button"
              disabled={!canAdjust}
              onClick={() => setBundleModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-brand-primary text-white text-xs font-medium disabled:opacity-40 whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" /> Create Virtual Bundle
            </button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {bundles.map((b) => {
              const virtualAtp = computeVirtualBundleAtp(b);
              return (
                <div
                  key={b.id}
                  className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-mono text-xs font-semibold text-brand-primary dark:text-dark-primary">{b.kitSku}</div>
                      <h4 className="font-headline text-sm font-semibold mt-0.5">{b.name}</h4>
                      <div className="text-xs text-light-on-surface-variant">
                        {b.warehouse} · Channel Price <span className="font-mono font-medium tabular-nums">${b.channelPrice.toFixed(2)}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-light-on-surface-variant">Virtual Kit ATP</div>
                      <div className="font-headline text-2xl font-bold tabular-nums text-[#137333] dark:text-emerald-400">
                        {virtualAtp}
                      </div>
                    </div>
                  </div>
                  <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-3 space-y-1.5 text-xs">
                    <div className="font-semibold text-light-on-surface-variant">Bill of Materials (BOM)</div>
                    {b.components.map((comp) => {
                      const inv = inventory.find((i) => i.sku === comp.sku && i.warehouse === b.warehouse);
                      const avail = inv?.available ?? 0;
                      return (
                        <div key={comp.sku} className="flex items-center justify-between">
                          <span>
                            <span className="font-mono font-medium">{comp.qtyPerKit}× {comp.sku}</span> — {comp.name}
                          </span>
                          <span className="font-mono tabular-nums text-light-on-surface-variant">{avail} avail</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : viewTab === 'CYCLE' ? (
        <DataTable
          data={cycleCounts}
          columns={cycleColumns}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search task #, bin, SKU, or counter..."
          searchFilter={(r, q) =>
            r.taskNumber.toLowerCase().includes(q) ||
            r.binLocation.toLowerCase().includes(q) ||
            r.sku.toLowerCase().includes(q) ||
            r.assignedTo.toLowerCase().includes(q)
          }
          toolbarExtra={
            <button
              type="button"
              onClick={() => setCycleModalOpen(true)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-brand-primary text-white text-xs font-medium whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> Assign Blind Count
            </button>
          }
        />
      ) : viewTab === 'LEDGER' ? (
        <DataTable
          data={stockMovements}
          columns={movementColumns}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search SKU, warehouse, or reference..."
          searchFilter={(r, q) =>
            r.sku.toLowerCase().includes(q) ||
            r.warehouse.toLowerCase().includes(q) ||
            r.reference.toLowerCase().includes(q) ||
            r.type.toLowerCase().includes(q)
          }
          onExportCsv={(rows) => {
            downloadCsv('nexus-inventory-ledger.csv', rows as unknown as Record<string, unknown>[]);
            notify('Ledger Exported', `Exported ${rows.length} stock movements.`, 'success');
          }}
        />
      ) : (
        <DataTable
          data={filtered}
          columns={stockColumns}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search SKU, product, bin, batch, or warehouse..."
          searchFilter={(r, q) =>
            r.sku.toLowerCase().includes(q) ||
            r.name.toLowerCase().includes(q) ||
            r.batch.toLowerCase().includes(q) ||
            r.binLocation.toLowerCase().includes(q) ||
            r.warehouse.toLowerCase().includes(q)
          }
          onExportCsv={(rows) => {
            downloadCsv(
              'nexus-inventory-stock.csv',
              rows.map((r) => ({
                sku: r.sku,
                name: r.name,
                warehouse: r.warehouse,
                binLocation: r.binLocation,
                onHand: r.onHand,
                reserved: r.reserved,
                available: r.available,
                status: r.status,
              }))
            );
            notify('Inventory Exported', `Exported ${rows.length} SKU records.`, 'success');
          }}
        />
      )}

      {/* Serial / IMEI Inspection Drawer */}
      <Drawer
        open={Boolean(selectedLot)}
        title={selectedLot ? `Lot ${selectedLot.lotNumber} — Serial / IMEI Registry` : ''}
        subtitle={selectedLot ? `${selectedLot.sku} · ${selectedLot.warehouse} · Exp ${selectedLot.expiryDate}` : ''}
        onClose={() => setSelectedLot(null)}
      >
        {selectedLot && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 pb-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <div>
                <div className="text-light-on-surface-variant">Manufacture Date</div>
                <div className="font-mono font-semibold mt-0.5">{selectedLot.mfgDate}</div>
              </div>
              <div>
                <div className="text-light-on-surface-variant">FEFO Expiry Date</div>
                <div className="font-mono font-semibold mt-0.5">{selectedLot.expiryDate}</div>
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Tracked Serial / IMEI Numbers ({selectedLot.serials.length})</h4>
              <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant border border-light-outline-variant dark:border-dark-outline-variant rounded-lg">
                {selectedLot.serials.map((sn) => (
                  <div key={sn} className="px-3 py-2 flex items-center justify-between font-mono">
                    <span>{sn}</span>
                    <span className="text-[#137333] dark:text-emerald-400">IN BIN {selectedLot.binLocation}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* Blind Cycle Count Submission Modal */}
      <Modal open={Boolean(blindCountTask)} title={blindCountTask ? `Blind Cycle Count — ${blindCountTask.taskNumber}` : ''} onClose={() => setBlindCountTask(null)}>
        {blindCountTask && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await submitBlindCycleCount(blindCountTask.id, blindQty);
              if (ok) {
                setBlindCountTask(null);
                notify('Blind Count Recorded', `Submitted physical count of ${blindQty} units for ${blindCountTask.binLocation}.`, 'info');
              }
            }}
            className="space-y-4"
          >
            <div className="text-xs text-light-on-surface-variant">
              Count physical stock in bin <strong className="font-mono">{blindCountTask.binLocation}</strong> ({blindCountTask.warehouse}) for{' '}
              <strong className="font-mono">{blindCountTask.sku}</strong>. System quantity is intentionally masked to prevent anchoring bias.
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Physical Counted Quantity</label>
              <input
                type="number"
                min={0}
                required
                value={blindQty}
                onChange={(e) => setBlindQty(Number(e.target.value))}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setBlindCountTask(null)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">Submit Blind Count</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Register Lot / Serial Modal */}
      <Modal open={lotModalOpen} title="Register FEFO Lot & Serial Batch" onClose={() => setLotModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const prod = inventory.find((i) => i.sku === newLotSku);
            const serialList = newLotSerials
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
            const ok = await addLotBatch({
              lotNumber: newLotNo.toUpperCase(),
              sku: newLotSku,
              productName: prod?.name ?? newLotSku,
              warehouse: newLotWh,
              binLocation: newLotBin.toUpperCase(),
              mfgDate: '2026-12-10',
              expiryDate: newLotExpiry,
              qtyOnHand: newLotQty,
              serialTracking: serialList.length > 0,
              serials: serialList,
              status: 'ACTIVE',
            });
            if (ok) {
              setLotModalOpen(false);
              notify('FEFO Lot Registered', `Added ${newLotNo.toUpperCase()} (${newLotQty} units) to FEFO queue.`, 'success');
            }
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Lot / Batch #</label>
              <input required value={newLotNo} onChange={(e) => setNewLotNo(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">SKU</label>
              <select value={newLotSku} onChange={(e) => setNewLotSku(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono">
                {uniqueSkus.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Warehouse</label>
              <select value={newLotWh} onChange={(e) => setNewLotWh(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs">
                {warehouses.map((w) => <option key={w.id} value={w.name}>{w.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Bin Code</label>
              <input required value={newLotBin} onChange={(e) => setNewLotBin(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Expiry Date</label>
              <input type="date" required value={newLotExpiry} onChange={(e) => setNewLotExpiry(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs font-mono" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Qty</label>
              <input type="number" min={1} required value={newLotQty} onChange={(e) => setNewLotQty(Number(e.target.value))} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums" />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium mb-1">Serial / IMEI List (comma-separated)</label>
              <input value={newLotSerials} onChange={(e) => setNewLotSerials(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs font-mono" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setLotModalOpen(false)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">Save Lot</button>
          </div>
        </form>
      </Modal>

      {/* Create Virtual BOM Bundle Modal */}
      <Modal open={bundleModalOpen} title="Create Virtual Kit / BOM Bundle" onClose={() => setBundleModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const p1 = inventory.find((i) => i.sku === comp1Sku);
            const p2 = inventory.find((i) => i.sku === comp2Sku);
            const ok = await createBundle({
              kitSku: kitSku.toUpperCase(),
              name: kitName,
              warehouse: kitWh,
              channelPrice: kitPrice,
              components: [
                { sku: comp1Sku, name: p1?.name ?? comp1Sku, qtyPerKit: comp1Qty },
                { sku: comp2Sku, name: p2?.name ?? comp2Sku, qtyPerKit: comp2Qty },
              ],
              status: 'ACTIVE',
            });
            if (ok) {
              setBundleModalOpen(false);
              notify('Virtual Bundle Created', `Published ${kitSku.toUpperCase()} with dynamic BOM ATP.`, 'success');
            }
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Kit SKU</label>
              <input required value={kitSku} onChange={(e) => setKitSku(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Channel Price ($)</label>
              <input type="number" min={1} required value={kitPrice} onChange={(e) => setKitPrice(Number(e.target.value))} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Bundle Name</label>
              <input required value={kitName} onChange={(e) => setKitName(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Fulfillment Warehouse</label>
              <select value={kitWh} onChange={(e) => setKitWh(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
                {warehouses.map((w) => <option key={w.id} value={w.name}>{w.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium mb-1">Component 1 SKU</label>
              <select value={comp1Sku} onChange={(e) => setComp1Sku(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs font-mono">
                {uniqueSkus.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Qty / Kit</label>
              <input type="number" min={1} value={comp1Qty} onChange={(e) => setComp1Qty(Number(e.target.value))} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium mb-1">Component 2 SKU</label>
              <select value={comp2Sku} onChange={(e) => setComp2Sku(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs font-mono">
                {uniqueSkus.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Qty / Kit</label>
              <input type="number" min={1} value={comp2Qty} onChange={(e) => setComp2Qty(Number(e.target.value))} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setBundleModalOpen(false)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">Save Bundle</button>
          </div>
        </form>
      </Modal>

      {/* Assign New Blind Cycle Count */}
      <Modal open={cycleModalOpen} title="Assign Blind Cycle Count Task" onClose={() => setCycleModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const item = inventory.find((i) => i.id === ccInvId) ?? inventory[0];
            if (!item) return;
            const ok = await createCycleCount({
              warehouse: item.warehouse,
              binLocation: item.binLocation,
              sku: item.sku,
              productName: item.name,
              assignedTo: ccAssignee,
            });
            if (ok) {
              setCycleModalOpen(false);
              notify('Blind Count Assigned', `Assigned ${item.binLocation} (${item.sku}) to ${ccAssignee}.`, 'success');
            }
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Bin &amp; SKU</label>
            <select value={ccInvId} onChange={(e) => setCcInvId(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
              {inventory.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.warehouse} · {i.binLocation} — {i.sku}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Assign Floor Counter</label>
            <input required value={ccAssignee} onChange={(e) => setCcAssignee(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCycleModalOpen(false)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">Create Task</button>
          </div>
        </form>
      </Modal>

      {/* Bulk CSV Import Modal */}
      <Modal
        open={importOpen}
        title="Bulk CSV Inventory Import"
        subtitle="Upload a .csv file or paste comma-separated SKU rows to upsert stock across warehouses"
        onClose={() => setImportOpen(false)}
        size="lg"
      >
        <form onSubmit={handleCsvImport} className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => setCsvText(String(reader.result ?? ''));
                reader.readAsText(file);
              }}
              className="text-xs"
            />
            <button
              type="button"
              onClick={() => setCsvText(SAMPLE_INV_CSV)}
              className="text-xs text-brand-primary dark:text-dark-primary font-medium hover:underline"
            >
              Load Sample CSV
            </button>
          </div>
          <textarea
            rows={7}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-3 font-mono text-xs"
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-light-on-surface-variant tabular-nums">
              Ready to ingest {Math.max(0, csvText.split(/\r?\n/).filter((l) => l.trim()).length - 1)} rows
            </span>
            <div className="flex gap-2">
              <button type="button" onClick={() => setImportOpen(false)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">Import SKUs</button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Cycle Count Adjustment Modal */}
      <Modal open={adjustOpen} title="Cycle Count & Stock Adjustment" onClose={() => setAdjustOpen(false)}>
        <form onSubmit={handleAdjust} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Target SKU &amp; Facility</label>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
            >
              {inventory.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.sku} — {i.name} ({i.warehouse} · Avail: {i.available})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Quantity Delta (+/-)</label>
              <input
                type="number"
                value={Number.isFinite(delta) ? delta : 0}
                onChange={(e) => setDelta(e.target.value === '' ? 0 : Number(e.target.value))}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Reason Code</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
              >
                <option value="Cycle Count Variance">Cycle Count Variance</option>
                <option value="Damaged Write-Off">Damaged Write-Off</option>
                <option value="Found Unscanned Pallet">Found Unscanned Pallet</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAdjustOpen(false)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">
              Apply Adjustment
            </button>
          </div>
        </form>
      </Modal>

      {/* Inter-Warehouse Stock Transfer Modal */}
      <Modal
        open={transferOpen}
        title="Inter-Warehouse Stock Transfer (STO)"
        subtitle="Rebalance inventory across DCs and automatically clear blocked order exceptions"
        onClose={() => setTransferOpen(false)}
      >
        <form onSubmit={handleTransfer} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">SKU to Transfer</label>
            <select
              value={trfSku}
              onChange={(e) => setTrfSku(e.target.value)}
              className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono"
            >
              {uniqueSkus.map((sku) => (
                <option key={sku} value={sku}>
                  {sku}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Source Facility</label>
              <select
                value={trfFrom}
                onChange={(e) => setTrfFrom(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.name}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Destination Facility</label>
              <select
                value={trfTo}
                onChange={(e) => setTrfTo(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.name}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Transfer Quantity</label>
            <input
              type="number"
              min={1}
              required
              value={trfQty}
              onChange={(e) => setTrfQty(Number(e.target.value))}
              className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setTransferOpen(false)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">
              Execute Transfer
            </button>
          </div>
        </form>
      </Modal>

      {/* Channel ATP Safety Buffer Sync Modal */}
      <Modal
        open={Boolean(bufferModalItem)}
        title={bufferModalItem ? `Channel ATP Sync — ${bufferModalItem.sku}` : ''}
        subtitle="Configure marketplace buffer rules to prevent overselling across channels"
        onClose={() => setBufferModalItem(null)}
      >
        {bufferModalItem && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await updateChannelBuffers(bufferModalItem.id, {
                shopify: bufShopify,
                amazon: bufAmazon,
                edi: bufEdi,
              });
              if (ok) {
                notify(
                  'Channel ATP Synced',
                  `Published updated buffer rules for ${bufferModalItem.sku} to Shopify, Amazon, and EDI.`,
                  'success'
                );
                setBufferModalItem(null);
              }
            }}
            className="space-y-4"
          >
            <div className="text-xs text-light-on-surface-variant">
              Available in <strong>{bufferModalItem.warehouse}</strong>:{' '}
              <span className="font-mono font-semibold text-light-on-surface dark:text-dark-on-surface">{bufferModalItem.available} units</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Shopify Buffer</label>
                <input
                  type="number"
                  min={0}
                  value={bufShopify}
                  onChange={(e) => setBufShopify(Number(e.target.value))}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums"
                />
                <div className="text-[11px] text-light-on-surface-variant mt-1 tabular-nums">
                  Published: {Math.max(0, bufferModalItem.available - bufShopify)}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Amazon Buffer</label>
                <input
                  type="number"
                  min={0}
                  value={bufAmazon}
                  onChange={(e) => setBufAmazon(Number(e.target.value))}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums"
                />
                <div className="text-[11px] text-light-on-surface-variant mt-1 tabular-nums">
                  Published: {Math.max(0, bufferModalItem.available - bufAmazon)}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">B2B EDI Buffer</label>
                <input
                  type="number"
                  min={0}
                  value={bufEdi}
                  onChange={(e) => setBufEdi(Number(e.target.value))}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums"
                />
                <div className="text-[11px] text-light-on-surface-variant mt-1 tabular-nums">
                  Published: {Math.max(0, bufferModalItem.available - bufEdi)}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setBufferModalItem(null)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">
                Publish ATP Sync
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

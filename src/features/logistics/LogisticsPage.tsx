import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { MOCK_SHIPMENTS } from '../../mocks/scmData';
import type { ShipmentRecord } from '../../types/domain';
import { useApp } from '../../app/AppContext';
import { logisticsApi } from '../../api/services';

export const LogisticsPage: React.FC = () => {
  const { notify } = useApp();
  const [shipments, setShipments] = useState<ShipmentRecord[]>(MOCK_SHIPMENTS);
  const [modalOpen, setModalOpen] = useState(false);
  const [orderNumber, setOrderNumber] = useState('ORD-2026-88412');
  const [carrier, setCarrier] = useState('FedEx Priority');

  useEffect(() => {
    logisticsApi.listShipments(undefined, undefined, 50)
      .then((res) => {
        if (res.content?.length) {
          setShipments(res.content.map((s) => ({
            id: s.id,
            awb: s.awbNumber,
            orderNumber: s.orderId,
            carrier: s.carrierId,
            service: 'Express',
            manifest: s.manifestNumber || 'MNF-2026',
            destination: 'US-East',
            eta: 'Tomorrow',
            status: (s.status as ShipmentRecord['status']) || 'IN_TRANSIT',
          })));
        }
      })
      .catch(() => {});
  }, []);

  const columns: ColumnDef<ShipmentRecord>[] = [
    { key: 'awb', header: 'AWB Number', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.awb}</span> },
    { key: 'order', header: 'Order #', render: (r) => <span className="font-mono text-xs">{r.orderNumber}</span> },
    { key: 'carrier', header: 'Carrier & Service', render: (r) => <span>{r.carrier} <span className="text-xs text-light-on-surface-variant">({r.service})</span></span> },
    { key: 'manifest', header: 'Manifest', render: (r) => <span className="font-mono text-xs">{r.manifest}</span> },
    { key: 'dest', header: 'Destination', render: (r) => r.destination },
    { key: 'eta', header: 'ETA', render: (r) => r.eta },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Logistics, Carriers & Manifests (TMS)"
        subtitle="Rate shopping, AWB generation, dispatch manifests, and NDR exception resolution"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Logistics (TMS)' }]}
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">
            <Plus className="w-4 h-4" /> Generate AWB
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title="Active Shipments" value={String(shipments.length)} subtitle="Across FedEx, UPS, DHL" />
        <KpiCard title="On-Time Carrier SLA" value="97.8%" delta="+0.4%" trend="up" />
        <KpiCard title="NDR Exceptions" value={String(shipments.filter((s) => s.status === 'NDR').length)} subtitle="Requires address verification" />
      </div>

      <DataTable
        data={shipments}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search AWB, order, carrier, or destination..."
        searchFilter={(r, q) => r.awb.toLowerCase().includes(q) || r.orderNumber.toLowerCase().includes(q) || r.carrier.toLowerCase().includes(q)}
      />

      <Modal open={modalOpen} title="Generate Carrier AWB & Manifest" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const awb = `FX-${Math.floor(8800000000 + Math.random() * 99999999)}`;
            setShipments((p) => [{ id: `shp-${Date.now()}`, awb, orderNumber, carrier, service: 'Express', manifest: 'MNF-2026-110', destination: 'New York, NY', eta: 'Tomorrow 14:00', status: 'IN_TRANSIT' }, ...p]);
            setModalOpen(false);
            try {
              await logisticsApi.createShipment({ orderId: orderNumber, carrierId: carrier, awbNumber: awb });
              notify('AWB Generated', `Tracking ${awb} manifested with ${carrier}.`, 'success', false);
            } catch {
              notify('AWB Generated (UI Demo)', `Tracking ${awb} manifested with ${carrier}.`, 'success', true);
            }
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Order Number</label>
            <input required value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Carrier</label>
            <select value={carrier} onChange={(e) => setCarrier(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
              <option value="FedEx Priority">FedEx Priority</option>
              <option value="UPS Ground">UPS Ground</option>
              <option value="DHL Express">DHL Express</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded border border-light-outline-variant text-xs">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium">Create Shipment</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

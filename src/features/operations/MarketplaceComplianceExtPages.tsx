import React, { useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  FileText,
  Globe2,
  Plus,
  RefreshCw,
  Tag,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { useApp } from '../../app/AppContext';
import { logisticsExtApi, marketplaceListingsApi, threePlRateCardsApi } from '../../api/services';

/* -------------------------------------------------------------------------- */
/* 1. Marketplace Listing Health & Price/Catalog Sync                         */
/* -------------------------------------------------------------------------- */

export const MarketplaceCatalogHealthPage: React.FC = () => {
  const { notify } = useApp();
  const [listings, setListings] = useState([
    { id: 'ml-1', sku: 'SKU-WH1000XM5', channel: 'Amazon US', listingId: 'B09XS7JWHH', price: '$348.00', errorMsg: '—', status: 'SYNCED' },
    { id: 'ml-2', sku: 'SKU-MXM3S-BLK', channel: 'Flipkart Marketplace', listingId: 'FK-MXM3S-91', price: '$99.00', errorMsg: 'Missing mandatory HSN/Country of Origin attribute', status: 'SYNC_ERROR' },
    { id: 'ml-3', sku: 'SKU-KEYCHRON-K8', channel: 'Shopify D2C', listingId: 'SHP-884120', price: '$89.00', errorMsg: '—', status: 'SYNCED' },
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Marketplace Listing Health & Price Sync"
        subtitle="Monitor per-channel SKU syndication status, resolve catalog validation errors, and push bulk prices"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Catalog (PIM)', to: '/catalog' }, { label: 'Marketplace Health' }]}
        actions={
          <button
            type="button"
            onClick={() => notify('Bulk Price & Stock Pushed (UI Demo)', 'Synced 3 channels via Marketplace Hub.', 'success', true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium"
          >
            <RefreshCw className="w-4 h-4" /> Push All Prices & Stock
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title="Synced Listings" value={String(listings.filter((l) => l.status === 'SYNCED').length)} icon={<Tag className="w-4 h-4" />} />
        <KpiCard title="Catalog Errors" value={String(listings.filter((l) => l.status === 'SYNC_ERROR').length)} icon={<FileText className="w-4 h-4" />} />
        <KpiCard title="Connected Channels" value="3" icon={<Globe2 className="w-4 h-4" />} />
      </div>

      <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th className="py-2 pr-3 font-semibold">SKU</th>
                <th className="py-2 pr-3 font-semibold">Channel</th>
                <th className="py-2 pr-3 font-semibold">Listing ID</th>
                <th className="py-2 pr-3 font-semibold">Price</th>
                <th className="py-2 pr-3 font-semibold">Validation Message</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {listings.map((l) => (
                <tr key={l.id} className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  <td className="py-2.5 pr-3 font-mono text-brand-primary dark:text-dark-primary">{l.sku}</td>
                  <td className="py-2.5 pr-3 font-medium">{l.channel}</td>
                  <td className="py-2.5 pr-3 font-mono">{l.listingId}</td>
                  <td className="py-2.5 pr-3 font-mono">{l.price}</td>
                  <td className="py-2.5 pr-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">{l.errorMsg}</td>
                  <td className="py-2.5 pr-3"><StatusBadge status={l.status} /></td>
                  <td className="py-2.5 text-right">
                    {l.status === 'SYNC_ERROR' && (
                      <button
                        type="button"
                        onClick={async () => {
                          setListings((p) => p.map((x) => (x.id === l.id ? { ...x, errorMsg: '—', status: 'SYNCED' } : x)));
                          try {
                            await marketplaceListingsApi.resync(l.id);
                            notify('Listing Re-Synced', `${l.sku} published to ${l.channel}.`, 'success', false);
                          } catch {
                            notify('Listing Re-Synced (UI Demo)', `${l.sku} published to ${l.channel}.`, 'success', true);
                          }
                        }}
                        className="px-2.5 py-1 rounded bg-brand-primary text-white text-xs"
                      >
                        Fix & Re-Sync
                      </button>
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
/* 2. 3PL Rate Card Builder & Activity Billing Ledger                         */
/* -------------------------------------------------------------------------- */

export const ThreePlRateCardsPage: React.FC = () => {
  const { notify } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [clientName, setClientName] = useState('');
  const [rateCards, setRateCards] = useState([
    { id: 'rc-1', client: 'Vanguard Apparel Co.', storagePalletDay: 1.25, inboundPerCarton: 0.85, pickPackOrder: 2.1, vasLabel: 0.35, accruedMonth: 4820.5, status: 'ACTIVE' },
    { id: 'rc-2', client: 'Lumina Home Goods', storagePalletDay: 1.4, inboundPerCarton: 0.95, pickPackOrder: 2.4, vasLabel: 0.4, accruedMonth: 3190.0, status: 'ACTIVE' },
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="3PL Rate Card Builder & Activity Billing"
        subtitle="Multi-client storage, inbound receiving, pick/pack, and VAS rate cards with accrued billing ledger"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Billing & Reco', to: '/billing' }, { label: '3PL Rate Cards' }]}
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium"
          >
            <Plus className="w-4 h-4" /> New 3PL Rate Card
          </button>
        }
      />

      <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th className="py-2 pr-3 font-semibold">3PL Client</th>
                <th className="py-2 pr-3 font-semibold">Storage / Pallet / Day</th>
                <th className="py-2 pr-3 font-semibold">Inbound / Carton</th>
                <th className="py-2 pr-3 font-semibold">Pick & Pack / Order</th>
                <th className="py-2 pr-3 font-semibold">VAS / Label</th>
                <th className="py-2 pr-3 font-semibold">MTD Accrued</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 text-right font-semibold">Invoice</th>
              </tr>
            </thead>
            <tbody>
              {rateCards.map((rc) => (
                <tr key={rc.id} className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  <td className="py-2.5 pr-3 font-medium">{rc.client}</td>
                  <td className="py-2.5 pr-3 font-mono">${rc.storagePalletDay.toFixed(2)}</td>
                  <td className="py-2.5 pr-3 font-mono">${rc.inboundPerCarton.toFixed(2)}</td>
                  <td className="py-2.5 pr-3 font-mono">${rc.pickPackOrder.toFixed(2)}</td>
                  <td className="py-2.5 pr-3 font-mono">${rc.vasLabel.toFixed(2)}</td>
                  <td className="py-2.5 pr-3 font-mono font-semibold text-brand-primary dark:text-dark-primary">${rc.accruedMonth.toFixed(2)}</td>
                  <td className="py-2.5 pr-3"><StatusBadge status={rc.status} /></td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => notify('3PL Invoice Generated (UI Demo)', `Billing statement generated for ${rc.client} ($${rc.accruedMonth.toFixed(2)}).`, 'success', true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-brand-primary text-white text-xs"
                    >
                      <CreditCard className="w-3 h-3" /> Generate Invoice
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} title="Create 3PL Client Rate Card" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setRateCards((p) => [
              { id: `rc-${Date.now()}`, client: clientName, storagePalletDay: 1.35, inboundPerCarton: 0.9, pickPackOrder: 2.25, vasLabel: 0.35, accruedMonth: 0, status: 'ACTIVE' },
              ...p,
            ]);
            setModalOpen(false);
            try {
              await threePlRateCardsApi.create({ clientName, storagePalletDay: 1.35, inboundPerCarton: 0.9, pickPackOrder: 2.25, vasLabel: 0.35 });
              notify('Rate Card Created', `${clientName} rate schedule activated.`, 'success', false);
            } catch {
              notify('Rate Card Created (UI Demo)', `${clientName} rate schedule activated.`, 'success', true);
            }
            setClientName('');
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">3PL Client Name</label>
            <input required value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Nordic Outdoor Gear" className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs">Cancel</button>
            <button type="submit" className="px-4 py-1.5 rounded bg-brand-primary text-white text-xs font-medium">Save Rate Card</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Cross-Border Trade, HS Codes & E-Waybill / Commercial Docs              */
/* -------------------------------------------------------------------------- */

export const TradeComplianceDocsPage: React.FC = () => {
  const { notify } = useApp();
  const [docs, setDocs] = useState([
    { id: 'td-1', shipment: 'SHP-90412 · ORD-984210', lane: 'US (NJ) → CA (ON)', hsCode: '8518.30.20', declaredValue: '$1,240.00', ewaybill: 'EWB-88412091', status: 'CLEARED' },
    { id: 'td-2', shipment: 'SHP-90418 · ORD-984225', lane: 'IN (MH) → IN (KA)', hsCode: '8471.60.60', declaredValue: '$3,480.00', ewaybill: 'PENDING', status: 'PENDING_EWAYBILL' },
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Trade Compliance, HS Codes & E-Waybill Docs"
        subtitle="HS tariff classification, customs commercial invoices, and statutory E-Waybill generation"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Logistics (TMS)', to: '/logistics' }, { label: 'Trade Compliance' }]}
      />

      <div className="rounded-md bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th className="py-2 pr-3 font-semibold">Shipment / Order</th>
                <th className="py-2 pr-3 font-semibold">Trade Lane</th>
                <th className="py-2 pr-3 font-semibold">HS Tariff Code</th>
                <th className="py-2 pr-3 font-semibold">Declared Value</th>
                <th className="py-2 pr-3 font-semibold">E-Waybill / Filing #</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {docs.map((d) => (
                <tr key={d.id} className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  <td className="py-2.5 pr-3 font-mono text-brand-primary dark:text-dark-primary">{d.shipment}</td>
                  <td className="py-2.5 pr-3 font-medium">{d.lane}</td>
                  <td className="py-2.5 pr-3 font-mono">{d.hsCode}</td>
                  <td className="py-2.5 pr-3 font-mono">{d.declaredValue}</td>
                  <td className="py-2.5 pr-3 font-mono">{d.ewaybill}</td>
                  <td className="py-2.5 pr-3"><StatusBadge status={d.status} /></td>
                  <td className="py-2.5 text-right">
                    {d.ewaybill === 'PENDING' ? (
                      <button
                        type="button"
                        onClick={async () => {
                          const code = `EWB-${Math.floor(88500000 + Math.random() * 999999)}`;
                          setDocs((p) => p.map((x) => (x.id === d.id ? { ...x, ewaybill: code, status: 'CLEARED' } : x)));
                          try {
                            await logisticsExtApi.generateEwaybill(d.id);
                            notify('E-Waybill Generated', `${code} attached to ${d.shipment}.`, 'success', false);
                          } catch {
                            notify('E-Waybill Generated (UI Demo)', `${code} attached to ${d.shipment}.`, 'success', true);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-brand-primary text-white text-xs"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Generate E-Waybill
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => notify('Commercial Invoice Exported (UI Demo)', `PDF generated for ${d.shipment}.`, 'info', true)}
                        className="px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs"
                      >
                        Download Invoice
                      </button>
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

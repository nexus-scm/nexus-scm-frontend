import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Plus, RefreshCw } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import type { ProductRecord } from '../../types/domain';
import { useApp } from '../../app/AppContext';
import { catalogApi } from '../../api/services';

const ALL_CHANNELS = ['Shopify', 'Amazon', 'Flipkart', 'B2B EDI', 'Direct'];

export const CatalogPage: React.FC = () => {
  const { notify, notifyApiError, products, syndicateProduct } = useApp();
  const navigate = useNavigate();

  const columns: ColumnDef<ProductRecord>[] = [
    { key: 'sku', header: 'SKU', sortable: true, sortValue: (r) => r.sku, render: (r) => <span className="font-mono text-xs font-medium text-brand-primary dark:text-dark-primary">{r.sku}</span> },
    { key: 'name', header: 'Product Name', sortable: true, sortValue: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'cat', header: 'Category & Brand', render: (r) => <span>{r.category} <span className="text-xs text-light-on-surface-variant">· {r.brand}</span></span> },
    { key: 'price', header: 'Unit Price', align: 'right', sortable: true, sortValue: (r) => r.unitPrice, render: (r) => <span className="tabular-nums font-medium">${r.unitPrice.toFixed(2)}</span> },
    { key: 'comp', header: 'Completeness', align: 'right', render: (r) => <span className="tabular-nums">{r.completenessPct}%</span> },
    { key: 'channels', header: 'Syndicated Channels', render: (r) => <span className="text-xs">{r.channels.join(' · ')}</span> },
    { key: 'synced', header: 'Last Sync', render: (r) => <span className="text-xs text-light-on-surface-variant tabular-nums">{r.lastSynced}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={async (e) => {
            e.stopPropagation();
            const ok = await syndicateProduct(r.id);
            if (ok) {
              notify('Channel Syndication Complete', `Published ${r.sku} catalog payload to ${r.channels.join(', ')}.`, 'success');
            }
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap"
        >
          <RefreshCw className="w-3 h-3" /> Syndicate
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Product Catalog & Channel Syndication (PIM)"
        subtitle="Master SKU attributes, channel listings, enrichment completeness, and real-time syndication"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Catalog (PIM)' }]}
        actions={
          <Link to="/catalog/new" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap">
            <Plus className="w-4 h-4" /> Create Product
          </Link>
        }
      />
      <DataTable
        data={products}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search SKU, name, brand, or category..."
        searchFilter={(r, q) =>
          r.sku.toLowerCase().includes(q) ||
          r.name.toLowerCase().includes(q) ||
          r.brand.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q)
        }
        onRowClick={(r) => navigate(`/catalog/${r.id}/edit`)}
        onExportCsv={async () => {
          try {
            await catalogApi.exportCsv();
            notify('Catalog Exported', 'Downloaded product catalog CSV from server.', 'success');
          } catch (err) {
            notifyApiError(err, 'Export Failed');
          }
        }}
      />
    </div>
  );
};

export const ProductEditorPage: React.FC = () => {
  const { notify, products, saveProduct } = useApp();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const existing = id ? products.find((p) => p.id === id) : undefined;

  const [sku, setSku] = useState(existing?.sku ?? 'NX-NEW-500');
  const [name, setName] = useState(existing?.name ?? 'Smart RFID Pallet Tag');
  const [category, setCategory] = useState(existing?.category ?? 'Hardware');
  const [brand, setBrand] = useState(existing?.brand ?? 'NexusCore');
  const [price, setPrice] = useState(existing?.unitPrice ?? 48.5);
  const [status, setStatus] = useState<ProductRecord['status']>(existing?.status ?? 'PUBLISHED');
  const [channels, setChannels] = useState<string[]>(existing?.channels ?? ['Shopify', 'Direct']);

  const [loadedExisting, setLoadedExisting] = useState<ProductRecord | undefined>(existing);

  useEffect(() => {
    if (existing) {
      setLoadedExisting(existing);
      return;
    }
    if (!id) return;
    let cancelled = false;
    catalogApi
      .getProduct(id)
      .then((prd) => {
        if (!cancelled && prd) setLoadedExisting(prd);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [id, existing]);

  useEffect(() => {
    const src = loadedExisting;
    if (src) {
      setSku(src.sku);
      setName(src.name);
      setCategory(src.category);
      setBrand(src.brand);
      setPrice(src.unitPrice);
      setStatus(src.status);
      setChannels(src.channels);
    }
  }, [loadedExisting]);

  const toggleChannel = (ch: string) => {
    setChannels((prev) => (prev.includes(ch) ? prev.filter((x) => x !== ch) : [...prev, ch]));
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <PageHeader
        title={loadedExisting ? `Edit Product — ${loadedExisting.sku}` : 'Create Master SKU'}
        subtitle="Configure master attributes, pricing, and omnichannel marketplace syndication"
        breadcrumbs={[{ label: 'Catalog (PIM)', to: '/catalog' }, { label: loadedExisting ? 'Edit Product' : 'New Product' }]}
      />
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const record: ProductRecord = {
            id: loadedExisting?.id ?? `prd-${Date.now()}`,
            sku: sku.trim().toUpperCase(),
            name: name.trim(),
            category: category.trim() || 'General',
            brand: brand.trim() || 'NexusCore',
            unitPrice: Number.isFinite(price) ? price : 0,
            completenessPct: channels.length >= 2 && name.trim().length > 4 ? 100 : 85,
            channels: channels.length > 0 ? channels : ['Direct'],
            lastSynced: 'Just now',
            status,
          };
          const ok = await saveProduct(record, Boolean(loadedExisting));
          if (ok) {
            notify('SKU Saved', `${record.sku} persisted to master catalog.`, 'success');
            navigate('/catalog');
          }
        }}
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">SKU</label>
            <input required value={sku} onChange={(e) => setSku(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Unit Price ($)</label>
            <input type="number" step="0.01" min={0} required value={price} onChange={(e) => setPrice(Number(e.target.value))} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Product Name</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Category</label>
            <input required value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Brand</label>
            <input required value={brand} onChange={(e) => setBrand(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as ProductRecord['status'])} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium mb-2">Active Syndication Channels</label>
          <div className="flex flex-wrap gap-2">
            {ALL_CHANNELS.map((ch) => {
              const active = channels.includes(ch);
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => toggleChannel(ch)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border ${
                    active
                      ? 'bg-light-primary-container border-brand-primary text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container'
                      : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant'
                  }`}
                >
                  {ch}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={() => navigate('/catalog')} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
          <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary">Save Product</button>
        </div>
      </form>
    </div>
  );
};

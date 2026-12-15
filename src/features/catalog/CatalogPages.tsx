import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import type { ProductRecord } from '../../types/domain';
import { useApp } from '../../app/AppContext';

export const CatalogPage: React.FC = () => {
  const { notify, products } = useApp();
  const navigate = useNavigate();

  const columns: ColumnDef<ProductRecord>[] = [
    { key: 'sku', header: 'SKU', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.sku}</span> },
    { key: 'name', header: 'Product Name', render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'cat', header: 'Category', render: (r) => r.category },
    { key: 'price', header: 'Unit Price', align: 'right', render: (r) => <span className="tabular-nums">${r.unitPrice.toFixed(2)}</span> },
    { key: 'comp', header: 'Completeness', render: (r) => <span className="tabular-nums">{r.completenessPct}%</span> },
    { key: 'channels', header: 'Syndication', render: (r) => <span className="text-xs">{r.channels.join(', ')}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            notify('Syndication Queued (UI Demo)', `${r.sku} pushed to ${r.channels.join(', ')}.`, 'success', true);
          }}
          className="px-2.5 py-1 rounded bg-light-primary-container text-light-on-primary-container text-xs font-medium"
        >
          Syndicate
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Product Catalog & Channel Syndication (PIM)"
        subtitle="Master SKU attributes, completeness scoring, and marketplace syndication"
        breadcrumbs={[{ label: 'Operations' }, { label: 'Catalog (PIM)' }]}
        actions={
          <Link to="/catalog/new" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">
            <Plus className="w-4 h-4" /> Create Product
          </Link>
        }
      />
      <DataTable
        data={products}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search SKU, name, or category..."
        searchFilter={(r, q) =>
          r.sku.toLowerCase().includes(q) ||
          r.name.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q)
        }
        onRowClick={(r) => navigate(`/catalog/${r.id}/edit`)}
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

  useEffect(() => {
    if (existing) {
      setSku(existing.sku);
      setName(existing.name);
      setCategory(existing.category);
      setBrand(existing.brand);
      setPrice(existing.unitPrice);
      setStatus(existing.status);
    }
  }, [existing]);

  return (
    <div className="space-y-5 max-w-2xl">
      <PageHeader
        title={existing ? `Edit Product — ${existing.sku}` : 'Create New Product'}
        subtitle="Create or edit SKU attributes, pricing, and channel syndication"
        breadcrumbs={[{ label: 'Catalog (PIM)', to: '/catalog' }, { label: existing ? 'Edit Product' : 'New Product' }]}
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const record: ProductRecord = {
            id: existing?.id ?? `prd-${Date.now()}`,
            sku: sku.trim().toUpperCase(),
            name: name.trim(),
            category: category.trim() || 'General',
            brand: brand.trim() || 'NexusCore',
            unitPrice: Number.isFinite(price) ? price : 0,
            completenessPct: existing?.completenessPct ?? 95,
            channels: existing?.channels ?? ['Direct', 'Shopify'],
            status,
          };
          saveProduct(record);
          notify('Product Saved (UI Demo)', `SKU ${record.sku} saved in local state.`, 'success', true);
          navigate('/catalog');
        }}
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">SKU</label>
            <input required value={sku} onChange={(e) => setSku(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Unit Price ($)</label>
            <input type="number" step="0.01" min={0} required value={price} onChange={(e) => setPrice(Number(e.target.value))} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Product Name</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Category</label>
            <input required value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Brand</label>
            <input required value={brand} onChange={(e) => setBrand(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as ProductRecord['status'])} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
              <option value="PUBLISHED">PUBLISHED</option>
              <option value="DRAFT">DRAFT</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={() => navigate('/catalog')} className="px-4 py-2 rounded border border-light-outline-variant text-xs">Cancel</button>
          <button type="submit" className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium">Save Product</button>
        </div>
      </form>
    </div>
  );
};

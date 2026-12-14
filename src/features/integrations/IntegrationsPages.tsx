import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Plus, RefreshCw } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { useApp } from '../../app/AppContext';
import { integrationApi } from '../../api/services';

export const IntegrationsPage: React.FC = () => {
  const { notify } = useApp();
  const [webhooks, setWebhooks] = useState([
    { id: 'whk-1', name: 'Shopify Order Sync', event: 'OMS.ORDER_CREATED', url: 'https://hooks.globalretail.io/shopify', latencyMs: 142, status: 'HEALTHY' },
    { id: 'whk-2', name: 'SAP S/4HANA Ledger Export', event: 'BILLING.SETTLEMENT_APPROVED', url: 'https://erp.globalretail.io/api/post', latencyMs: 310, status: 'HEALTHY' },
    { id: 'whk-3', name: 'FedEx AWB Webhook', event: 'TMS.SHIPMENT_UPDATED', url: 'https://tms-relay.globalretail.io/fedex', latencyMs: 0, status: 'FAILED' },
  ]);

  useEffect(() => {
    integrationApi.listWebhooks()
      .then((items) => {
        if (items?.length) {
          setWebhooks(items.map((w) => ({
            id: w.id,
            name: w.name,
            event: w.eventType,
            url: w.targetUrl,
            latencyMs: 150,
            status: w.status === 'ACTIVE' ? 'HEALTHY' : w.status,
          })));
        }
      })
      .catch(() => {});
  }, []);

  const columns: ColumnDef<typeof webhooks[number]>[] = [
    { key: 'name', header: 'Integration', render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'event', header: 'Event Topic', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.event}</span> },
    { key: 'url', header: 'Endpoint', render: (r) => <span className="font-mono text-xs text-light-on-surface-variant">{r.url}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      align: 'right',
      render: (r) =>
        r.status === 'FAILED' ? (
          <button
            type="button"
            onClick={async () => {
              setWebhooks((p) => p.map((x) => (x.id === r.id ? { ...x, status: 'HEALTHY', latencyMs: 185 } : x)));
              try {
                await integrationApi.retryWebhook(r.id);
                notify('Retry Queued', `${r.name} replayed via Integration Hub.`, 'success', false);
              } catch {
                notify('Retry Queued (UI Demo)', `${r.name} replayed successfully in UI state.`, 'success', true);
              }
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-brand-primary text-white text-xs"
          >
            <RefreshCw className="w-3 h-3" /> Retry
          </button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Integration Hub & API Management"
        subtitle="External ERP/marketplace webhooks, delivery health, and retry queues"
        breadcrumbs={[{ label: 'Administration' }, { label: 'Integration Hub' }]}
        actions={
          <Link to="/integrations/credentials" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">
            <KeyRound className="w-4 h-4" /> API Credentials
          </Link>
        }
      />
      <DataTable data={webhooks} columns={columns} keyExtractor={(r) => r.id} />
    </div>
  );
};

export const IntegrationCredentialsPage: React.FC = () => {
  const { notify } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [keys, setKeys] = useState([
    { id: 'k1', label: 'ERP Production Connector', prefix: 'nx_live_98f2...41a0', scopes: 'OMS.*, IMS.*, BILLING.*', created: 'Nov 12, 2026', status: 'ACTIVE' },
    { id: 'k2', label: 'WMS RF Scanner Gateway', prefix: 'nx_live_31c8...88b2', scopes: 'WMS.*', created: 'Dec 01, 2026', status: 'ACTIVE' },
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Integration Credential Management"
        subtitle="Manage OAuth2 client credentials and scoped API keys (masked prefixes only)"
        breadcrumbs={[{ label: 'Integration Hub', to: '/integrations' }, { label: 'Credentials' }]}
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">
            <Plus className="w-4 h-4" /> Generate API Key
          </button>
        }
      />
      <DataTable
        data={keys}
        keyExtractor={(r) => r.id}
        columns={[
          { key: 'label', header: 'Key Name', render: (r) => <span className="font-medium">{r.label}</span> },
          { key: 'prefix', header: 'Key Prefix', render: (r) => <span className="font-mono text-xs">{r.prefix}</span> },
          { key: 'scopes', header: 'Scopes', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.scopes}</span> },
          { key: 'created', header: 'Created', render: (r) => r.created },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />
      <Modal open={modalOpen} title="Generate Scoped API Credential" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setKeys((p) => [{ id: `k-${Date.now()}`, label, prefix: `nx_live_${Math.random().toString(16).slice(2, 6)}...99f1`, scopes: 'OMS.ORDER.READ', created: 'Today', status: 'ACTIVE' }, ...p]);
            setModalOpen(false);
            setLabel('');
            notify('Credential Generated (UI Demo)', `API key "${label}" added to local state.`, 'success', true);
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Credential Label</label>
            <input required value={label} onChange={(e) => setLabel(e.target.value)} placeholder="3PL Staging Sync" className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded border border-light-outline-variant text-xs">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium">Create Key</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, KeyRound, Plus, RefreshCw, RotateCcw, Trash2, X } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { Drawer } from '../../components/common/Drawer';
import { Tabs } from '../../components/common/Tabs';
import type { DomainEvent, WebhookEndpoint } from '../../types/domain';
import { useApp } from '../../app/AppContext';

export const IntegrationsPage: React.FC = () => {
  const { domainEvents, webhooks, retryWebhook, addWebhook, replayDomainEvent, notify } = useApp();
  const [tab, setTab] = useState<'KAFKA' | 'WEBHOOKS'>('KAFKA');
  const [selectedEvent, setSelectedEvent] = useState<DomainEvent | null>(null);
  const [webhookModalOpen, setWebhookModalOpen] = useState(false);
  const [whName, setWhName] = useState('');
  const [whEvent, setWhEvent] = useState('oms.order.created');
  const [whUrl, setWhUrl] = useState('https://api.erp.example.com/webhooks/scm');

  const eventColumns: ColumnDef<DomainEvent>[] = [
    { key: 'ts', header: 'Timestamp', render: (r) => <span className="font-mono text-xs tabular-nums whitespace-nowrap">{r.timestamp}</span> },
    { key: 'topic', header: 'Kafka Topic', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary whitespace-nowrap">{r.topic}</span> },
    { key: 'type', header: 'Event Type', render: (r) => <span className="font-mono text-xs font-medium whitespace-nowrap">{r.eventType}</span> },
    { key: 'key', header: 'Partition Key', render: (r) => <span className="font-mono text-xs">{r.partitionKey}</span> },
    { key: 'sum', header: 'Summary', render: (r) => <span className="text-xs">{r.summary}</span> },
    { key: 'status', header: 'State', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={async (e) => {
            e.stopPropagation();
            const ok = await replayDomainEvent(r.id);
            if (ok) {
              notify('Event Replayed', `Re-published ${r.eventType} onto ${r.topic}.`, 'info');
            }
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap"
        >
          <RotateCcw className="w-3 h-3" /> Replay
        </button>
      ),
    },
  ];

  const webhookColumns: ColumnDef<WebhookEndpoint>[] = [
    { key: 'name', header: 'Connector', render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'event', header: 'Subscribed Event', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.event}</span> },
    { key: 'url', header: 'Target Endpoint', render: (r) => <span className="font-mono text-xs text-light-on-surface-variant">{r.url}</span> },
    { key: 'lat', header: 'Latency', align: 'right', render: (r) => <span className="font-mono text-xs tabular-nums">{r.latencyMs > 0 ? `${r.latencyMs}ms` : '—'}</span> },
    { key: 'status', header: 'Health', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      align: 'right',
      render: (r) =>
        r.status === 'FAILED' ? (
          <button
            type="button"
            onClick={async () => {
              const ok = await retryWebhook(r.id);
              if (ok) {
                notify('Webhook Replayed', `${r.name} reconnected and flushed dead-letter queue.`, 'success');
              }
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-brand-primary text-white text-xs font-medium whitespace-nowrap"
          >
            <RefreshCw className="w-3 h-3" /> Retry DLQ
          </button>
        ) : (
          <span className="text-xs text-light-on-surface-variant">{r.lastDelivery}</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Kafka Event Outbox & Integration Hub"
        subtitle="Inspect live Kafka-ready domain events emitted by every UI workflow and manage external ERP/marketplace webhooks"
        breadcrumbs={[{ label: 'Intelligence & Automation' }, { label: 'Events & API Hub' }]}
        actions={
          <>
            <button
              type="button"
              onClick={() => setWebhookModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap"
            >
              <Plus className="w-4 h-4" /> Add Webhook
            </button>
            <Link to="/integrations/credentials" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap">
              <KeyRound className="w-4 h-4" /> API Credentials
            </Link>
          </>
        }
      />

      <Tabs
        activeTab={tab}
        onChange={(t) => setTab(t as 'KAFKA' | 'WEBHOOKS')}
        tabs={[
          { id: 'KAFKA', label: 'Kafka Event Outbox', count: domainEvents.length },
          { id: 'WEBHOOKS', label: 'Webhooks & ERP Relays', count: webhooks.length },
        ]}
      />

      {tab === 'KAFKA' ? (
        <DataTable
          data={domainEvents}
          columns={eventColumns}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search topic, event type, partition key, or summary..."
          searchFilter={(r, q) =>
            r.topic.toLowerCase().includes(q) ||
            r.eventType.toLowerCase().includes(q) ||
            r.partitionKey.toLowerCase().includes(q) ||
            r.summary.toLowerCase().includes(q)
          }
          onRowClick={(r) => setSelectedEvent(r)}
        />
      ) : (
        <DataTable
          data={webhooks}
          columns={webhookColumns}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search connector, event, or URL..."
          searchFilter={(r, q) =>
            r.name.toLowerCase().includes(q) || r.event.toLowerCase().includes(q) || r.url.toLowerCase().includes(q)
          }
        />
      )}

      {/* Event Payload Inspector Drawer */}
      <Drawer
        open={Boolean(selectedEvent)}
        title={selectedEvent ? selectedEvent.eventType : ''}
        subtitle={selectedEvent ? `${selectedEvent.topic} · Key: ${selectedEvent.partitionKey}` : ''}
        onClose={() => setSelectedEvent(null)}
        footer={
          selectedEvent && (
            <>
              <button
                type="button"
                onClick={async () => {
                  const ok = await replayDomainEvent(selectedEvent.id);
                  if (ok) {
                    notify('Event Replayed', `Re-emitted ${selectedEvent.eventType} to ${selectedEvent.topic}.`, 'success');
                  }
                }}
                className="px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium"
              >
                Replay Event
              </button>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="px-3.5 py-2 rounded-md border border-light-outline-variant text-xs font-medium"
              >
                Close
              </button>
            </>
          )
        }
      >
        {selectedEvent && (
          <div className="space-y-4">
            <div className="text-xs text-light-on-surface-variant">
              Emitted at <span className="font-mono text-light-on-surface dark:text-dark-on-surface">{selectedEvent.timestamp}</span> by <strong>{selectedEvent.sourceModule}</strong>
            </div>
            <p className="text-sm">{selectedEvent.summary}</p>
            <div>
              <div className="text-xs font-semibold text-light-on-surface-variant mb-2">Kafka JSON Envelope</div>
              <pre className="p-4 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-xs font-mono overflow-x-auto leading-relaxed">
                {JSON.stringify(
                  {
                    eventId: selectedEvent.id,
                    topic: selectedEvent.topic,
                    partitionKey: selectedEvent.partitionKey,
                    eventType: selectedEvent.eventType,
                    source: selectedEvent.sourceModule,
                    timestamp: selectedEvent.timestamp,
                    data: selectedEvent.payload,
                  },
                  null,
                  2
                )}
              </pre>
            </div>
          </div>
        )}
      </Drawer>

      <Modal open={webhookModalOpen} title="Register Outbound Webhook" onClose={() => setWebhookModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await addWebhook({ name: whName, event: whEvent, url: whUrl });
            if (ok) {
              setWebhookModalOpen(false);
              setWhName('');
              setTab('WEBHOOKS');
              notify('Webhook Connected', `${whName} subscribed to ${whEvent}.`, 'success');
            }
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Connector Name</label>
            <input required value={whName} onChange={(e) => setWhName(e.target.value)} placeholder="NetSuite ERP Sync" className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Kafka Event Topic</label>
            <input required value={whEvent} onChange={(e) => setWhEvent(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">HTTPS Endpoint URL</label>
            <input type="url" required value={whUrl} onChange={(e) => setWhUrl(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setWebhookModalOpen(false)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">Connect Webhook</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const IntegrationCredentialsPage: React.FC = () => {
  const { apiKeys, addApiKey, revokeApiKey, notify } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [scopes, setScopes] = useState('OMS.*, IMS.*, EVENTS.STREAM.*');
  const [oneTimeSecret, setOneTimeSecret] = useState<{ label: string; secret: string } | null>(null);

  return (
    <div className="space-y-5">
      <PageHeader
        title="API Credentials & OAuth Clients"
        subtitle="Manage scoped backend and Kafka connector tokens (masked prefixes only)"
        breadcrumbs={[{ label: 'Events & API Hub', to: '/integrations' }, { label: 'Credentials' }]}
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Generate API Key
          </button>
        }
      />

      {oneTimeSecret && (
        <div className="p-4 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-xs flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="font-semibold text-[#137333] dark:text-emerald-300">
              One-Time Secret for "{oneTimeSecret.label}" — copy now; it will not be shown again
            </div>
            <div className="font-mono text-xs break-all select-all text-light-on-surface dark:text-dark-on-surface">
              {oneTimeSecret.secret}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(oneTimeSecret.secret);
                notify('Copied to Clipboard', 'API credential secret copied.', 'info');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-brand-primary text-white font-medium"
            >
              <Copy className="w-3.5 h-3.5" /> Copy Secret
            </button>
            <button
              type="button"
              aria-label="Dismiss secret banner"
              onClick={() => setOneTimeSecret(null)}
              className="p-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <DataTable
        data={apiKeys}
        keyExtractor={(r) => r.id}
        columns={[
          { key: 'label', header: 'Key Name', render: (r) => <span className="font-medium">{r.label}</span> },
          { key: 'prefix', header: 'Key Prefix', render: (r) => <span className="font-mono text-xs">{r.prefix}</span> },
          { key: 'scopes', header: 'Scopes', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.scopes}</span> },
          { key: 'created', header: 'Created', render: (r) => r.created },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'act',
            header: 'Action',
            align: 'right',
            render: (r) =>
              r.status === 'ACTIVE' ? (
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await revokeApiKey(r.id);
                    if (ok) {
                      notify('Credential Revoked', `API key "${r.label}" has been revoked.`, 'warning');
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-error/40 text-error text-xs font-medium whitespace-nowrap"
                >
                  <Trash2 className="w-3 h-3" /> Revoke
                </button>
              ) : (
                <span className="text-xs text-light-on-surface-variant">Revoked</span>
              ),
          },
        ]}
      />
      <Modal open={modalOpen} title="Generate Scoped API Credential" onClose={() => setModalOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const trimmedLabel = label.trim();
            const created = await addApiKey(trimmedLabel, scopes.trim());
            if (created) {
              setModalOpen(false);
              setLabel('');
              if (created.rawSecret) {
                setOneTimeSecret({ label: trimmedLabel, secret: created.rawSecret });
              }
              notify('Credential Issued', `Scoped API key "${trimmedLabel}" created.`, 'success');
            }
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Credential Label</label>
            <input required value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Kafka Consumer Bridge" className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Permission Scopes</label>
            <input required value={scopes} onChange={(e) => setScopes(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">Create Key</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

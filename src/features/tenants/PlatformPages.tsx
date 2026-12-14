import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { MOCK_TENANTS } from '../../mocks/scmData';
import type { TenantRecord } from '../../types/domain';
import { useApp } from '../../app/AppContext';
import { platformApi, tenantApi } from '../../api/services';

export const PlatformSuperAdminPage: React.FC = () => {
  const [tenants, setTenants] = useState<TenantRecord[]>(MOCK_TENANTS);

  useEffect(() => {
    platformApi.listTenants(0, 50)
      .then((res) => {
        if (res.content?.length) {
          setTenants(res.content.map((t) => ({
            id: t.id,
            code: t.code,
            name: t.name,
            plan: (t.planTier as TenantRecord['plan']) || 'Enterprise',
            status: (t.status as TenantRecord['status']) || 'ACTIVE',
            activeUsers: 0,
            monthlyOrders: 0,
            mrr: 0,
            region: t.timezone || 'US-East',
            customDomain: `${t.code}.nexus-scm.io`,
          })));
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Platform Super Admin Overview"
        subtitle="Multi-tenant SaaS fleet health, MRR telemetry, and tenant lifecycle governance"
        breadcrumbs={[{ label: 'Platform Admin' }, { label: 'Overview' }]}
        actions={
          <Link to="/platform/tenants/new" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">
            <Plus className="w-4 h-4" /> Provision Tenant
          </Link>
        }
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard title="Active SaaS Tenants" value={String(tenants.filter((t) => t.status === 'ACTIVE').length)} delta="+4 this month" trend="up" />
        <KpiCard title="Platform MRR" value="$426,000" delta="+14.2%" trend="up" />
        <KpiCard title="Monthly Orders Processed" value="4.82M" subtitle="99.98% API uptime" />
        <KpiCard title="Suspended Tenants" value={String(tenants.filter((t) => t.status === 'SUSPENDED').length)} subtitle="Billing grace period" />
      </div>
      <DataTable
        data={tenants}
        keyExtractor={(r) => r.id}
        columns={[
          { key: 'code', header: 'Tenant Code', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.code}</span> },
          { key: 'name', header: 'Organization', render: (r) => <span className="font-medium">{r.name}</span> },
          { key: 'plan', header: 'Plan', render: (r) => r.plan },
          { key: 'users', header: 'Active Users', align: 'right', render: (r) => r.activeUsers },
          { key: 'mrr', header: 'MRR', align: 'right', render: (r) => <span className="tabular-nums font-medium">${r.mrr.toLocaleString()}</span> },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />
    </div>
  );
};

export const TenantManagementPage: React.FC = () => {
  const { notify } = useApp();
  const [tenants, setTenants] = useState<TenantRecord[]>(MOCK_TENANTS);

  useEffect(() => {
    platformApi.listTenants(0, 50)
      .then((res) => {
        if (res.content?.length) {
          setTenants(res.content.map((t) => ({
            id: t.id,
            code: t.code,
            name: t.name,
            plan: (t.planTier as TenantRecord['plan']) || 'Enterprise',
            status: (t.status as TenantRecord['status']) || 'ACTIVE',
            activeUsers: 0,
            monthlyOrders: 0,
            mrr: 0,
            region: t.timezone || 'US-East',
            customDomain: `${t.code}.nexus-scm.io`,
          })));
        }
      })
      .catch(() => {});
  }, []);

  const columns: ColumnDef<TenantRecord>[] = [
    { key: 'code', header: 'Code', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.code}</span> },
    { key: 'name', header: 'Tenant Name', render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'domain', header: 'Custom Domain', render: (r) => <span className="font-mono text-xs">{r.customDomain}</span> },
    { key: 'region', header: 'Region', render: (r) => r.region },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={async () => {
            const next = r.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
            setTenants((p) => p.map((x) => (x.id === r.id ? { ...x, status: next } : x)));
            try {
              await platformApi.updateTenantStatus(r.id, next);
              notify('Tenant Status Updated', `${r.name} marked ${next}.`, 'warning', false);
            } catch {
              notify('Tenant Status Updated (UI Demo)', `${r.name} marked ${next}.`, 'warning', true);
            }
          }}
          className="px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs"
        >
          {r.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tenant Management"
        subtitle="Manage tenant lifecycle, custom domains, and workspace status"
        breadcrumbs={[{ label: 'Platform Admin', to: '/platform' }, { label: 'Tenants' }]}
        actions={
          <Link to="/platform/tenants/new" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">
            <Plus className="w-4 h-4" /> Launch Creation Wizard
          </Link>
        }
      />
      <DataTable data={tenants} columns={columns} keyExtractor={(r) => r.id} searchPlaceholder="Search tenant code, name, or domain..." searchFilter={(r, q) => r.code.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)} />
    </div>
  );
};

export const TenantCreationWizardPage: React.FC = () => {
  const { notify } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [orgName, setOrgName] = useState('');
  const [slug, setSlug] = useState('');
  const [plan, setPlan] = useState('Enterprise');
  const [adminEmail, setAdminEmail] = useState('');

  return (
    <div className="space-y-5 max-w-2xl">
      <PageHeader
        title="Tenant Creation Wizard"
        subtitle={`Step ${step} of 3 — Provision isolated SaaS tenant, entitlements, and initial admin`}
        breadcrumbs={[{ label: 'Tenants', to: '/platform/tenants' }, { label: 'Creation Wizard' }]}
      />
      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-6 space-y-5">
        <div className="flex items-center gap-2 text-xs font-medium">
          {[1, 2, 3].map((s) => (
            <span key={s} className={`px-3 py-1 rounded-full ${step === s ? 'bg-brand-primary text-white' : 'bg-light-surface-container-low dark:bg-dark-surface-container-high'}`}>
              Step {s}
            </span>
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">Organization Name</label>
              <input value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder="Pacific BioLogistics" className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Tenant Slug</label>
              <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="pacific-bio" className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono" />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <label className="block text-xs font-medium">Subscription Plan Tier</label>
            <select value={plan} onChange={(e) => setPlan(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
              <option value="Starter">Starter ($1,200/mo)</option>
              <option value="Growth">Growth ($4,900/mo)</option>
              <option value="Enterprise">Enterprise ($14,500/mo)</option>
            </select>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">Initial Tenant Admin Email</label>
              <input type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} placeholder="admin@pacificbio.io" className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
            </div>
          </div>
        )}

        <div className="flex justify-between pt-2">
          <button type="button" disabled={step === 1} onClick={() => setStep((s) => s - 1)} className="px-4 py-2 rounded border border-light-outline-variant text-xs disabled:opacity-40">
            Back
          </button>
          {step < 3 ? (
            <button type="button" onClick={() => setStep((s) => s + 1)} className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium">
              Continue
            </button>
          ) : (
            <button
              type="button"
              onClick={async () => {
                const code = (slug || orgName.toLowerCase().replace(/[^a-z0-9]+/g, '-')).trim() || 'new-tenant';
                const name = orgName.trim() || 'New Tenant';
                try {
                  await platformApi.createTenant({
                    code,
                    name,
                    planCode: plan.toUpperCase(),
                    enabledModules: ['OMS', 'IMS', 'WMS', 'TMS', 'PROCUREMENT', 'BILLING'],
                    timezone: 'UTC',
                    currency: 'USD',
                    customDomain: `${code}.nexus-scm.io`,
                  });
                  if (adminEmail.trim()) {
                    await tenantApi.createUser({
                      email: adminEmail.trim(),
                      fullName: `${name} Admin`,
                      password: 'ChangeMe123!',
                      roles: ['TENANT_ADMIN'],
                    }).catch(() => {});
                  }
                  notify('Tenant Provisioned', `${name} (${plan}) created via API.`, 'success', false);
                } catch {
                  notify('Tenant Provisioned (UI Demo)', `${name} (${plan}) staged in UI.`, 'success', true);
                }
                navigate('/platform/tenants');
              }}
              className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium"
            >
              Provision Tenant
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const TenantBrandingPage: React.FC = () => {
  const { notify } = useApp();
  const [brandColor, setBrandColor] = useState('#1A73E8');
  const [domain, setDomain] = useState('scm.globalretail.io');

  return (
    <div className="space-y-5 max-w-2xl">
      <PageHeader
        title="Tenant Branding Configuration"
        subtitle="White-label primary colors, custom domains, and portal identity"
        breadcrumbs={[{ label: 'Platform Admin', to: '/platform' }, { label: 'Branding' }]}
      />
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await tenantApi.updateSettings({ primaryColor: brandColor, customDomain: domain });
            notify('Branding Updated', `Saved custom domain ${domain} and accent ${brandColor}.`, 'success', false);
          } catch {
            notify('Branding Updated (UI Demo)', `Saved custom domain ${domain} and accent ${brandColor}.`, 'success', true);
          }
        }}
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-6 space-y-4"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Custom Portal Domain</label>
          <input value={domain} onChange={(e) => setDomain(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Brand Accent Color</label>
          <div className="flex items-center gap-3">
            <input type="color" value={brandColor} onChange={(e) => setBrandColor(e.target.value)} className="h-9 w-14 rounded border border-light-outline-variant" />
            <span className="font-mono text-xs">{brandColor}</span>
          </div>
        </div>
        <button type="submit" className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium">
          Save Branding
        </button>
      </form>
    </div>
  );
};

export const ModuleFeatureManagementPage: React.FC = () => {
  const { notify } = useApp();
  const [modules, setModules] = useState([
    { code: 'OMS', name: 'Omnichannel Order Management', tier: 'Core', enabled: true },
    { code: 'IMS', name: 'Unified Inventory Ledger', tier: 'Core', enabled: true },
    { code: 'WMS', name: 'Warehouse Control Tower', tier: 'Core', enabled: true },
    { code: 'AI_COPILOT', name: 'Nexus AI Copilot & Forecasting', tier: 'Enterprise Add-on', enabled: true },
    { code: '3PL_BILLING', name: '3PL Multi-Client Billing', tier: 'Enterprise Add-on', enabled: false },
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Module & Feature Management"
        subtitle="Enable or gate SaaS modules and feature flags per subscription tier"
        breadcrumbs={[{ label: 'Platform Admin', to: '/platform' }, { label: 'Modules & Features' }]}
      />
      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
        {modules.map((m) => (
          <div key={m.code} className="p-4 flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-sm">{m.name}</div>
              <div className="text-xs text-light-on-surface-variant font-mono">{m.code} • {m.tier}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                setModules((p) => p.map((x) => (x.code === m.code ? { ...x, enabled: !x.enabled } : x)));
                notify('Feature Flag Toggled (UI Demo)', `${m.code} is now ${!m.enabled ? 'ENABLED' : 'DISABLED'}.`, 'info', true);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium ${
                m.enabled ? 'bg-[#E6F4EA] text-[#137333]' : 'bg-light-surface-container-low text-light-on-surface-variant'
              }`}
            >
              {m.enabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const SubscriptionAdminPage: React.FC = () => (
  <div className="space-y-5">
    <PageHeader
      title="Subscription Administration"
      subtitle="Enterprise plan tiers, order volume quotas, and billing cycles"
      breadcrumbs={[{ label: 'Platform Admin', to: '/platform' }, { label: 'Subscriptions' }]}
    />
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {[
        { plan: 'Starter', price: '$1,200/mo', quota: '10,000 orders/mo', tenants: 14 },
        { plan: 'Growth', price: '$4,900/mo', quota: '100,000 orders/mo', tenants: 21 },
        { plan: 'Enterprise', price: '$14,500/mo', quota: 'Unlimited + AI Copilot', tenants: 13 },
      ].map((p) => (
        <div key={p.plan} className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5 space-y-2">
          <div className="font-headline text-base font-semibold">{p.plan}</div>
          <div className="font-headline text-2xl font-bold text-brand-primary dark:text-dark-primary">{p.price}</div>
          <div className="text-xs text-light-on-surface-variant">{p.quota}</div>
          <div className="pt-2 text-xs font-medium">{p.tenants} active tenants</div>
        </div>
      ))}
    </div>
  </div>
);

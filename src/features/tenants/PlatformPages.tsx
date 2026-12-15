import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Copy, ExternalLink, Layers, Palette, Plus, Settings2, ShieldAlert } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { PLAN_DEFAULTS, TENANT_MODULE_CATALOG } from '../../constants/moduleCatalog';
import { onboardingLifecycleStore } from '../../services/onboardingLifecycleStore';
import type { TenantModuleKey, TenantRecord } from '../../types/domain';
import type { PlatformOverviewResponse } from '../../types/api';
import { platformApi } from '../../api/services';
import { useApp } from '../../app/AppContext';

export const PlatformSuperAdminPage: React.FC = () => {
  const { tenants, auditLogs, startImpersonation } = useApp();
  const navigate = useNavigate();
  const [overview, setOverview] = useState<PlatformOverviewResponse | null>(null);

  useEffect(() => {
    let active = true;
    platformApi
      .getOverview()
      .then((res) => {
        if (active) setOverview(res);
      })
      .catch(() => {
        // Fall back to tenants array already loaded in AppContext
      });
    return () => {
      active = false;
    };
  }, []);

  const activeTenantsList = tenants.filter((t) => t.status === 'ACTIVE');
  const activeCount = overview?.activeTenants ?? activeTenantsList.length;
  const totalCount = overview?.totalTenants ?? tenants.length;
  const suspendedCount = overview?.suspendedTenants ?? Math.max(0, totalCount - activeCount);
  const totalMrr = overview?.totalMrr ?? activeTenantsList.reduce((sum, t) => sum + t.mrr, 0);
  const totalMonthlyOrders = overview?.totalMonthlyOrders ?? tenants.reduce((sum, t) => sum + t.monthlyOrders, 0);
  const recentLogs = overview?.recentAuditLogs && overview.recentAuditLogs.length > 0 ? overview.recentAuditLogs : auditLogs;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Platform Super Admin Control Plane"
        subtitle="Multi-tenant SaaS fleet health, live MRR, module governance, and zero-friction tenant impersonation"
        breadcrumbs={[{ label: 'Platform Super Admin' }, { label: 'Overview' }]}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              to="/platform/modules"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" /> Module Flags
            </Link>
            <Link
              to="/platform/tenants/new"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap"
            >
              <Plus className="w-4 h-4" /> Provision Tenant
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard title="Active SaaS Tenants" value={String(activeCount)} delta={`${totalCount} provisioned`} trend="up" />
        <KpiCard title="Active Platform MRR" value={`$${totalMrr.toLocaleString()}`} delta="Live SaaS MRR" trend="up" />
        <KpiCard title="Monthly Orders Across Fleet" value={totalMonthlyOrders.toLocaleString()} subtitle="Multi-region SLA" />
        <KpiCard title="Suspended Tenants" value={String(suspendedCount)} subtitle="Locked from client access" />
      </div>

      <DataTable
        data={tenants}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search organization, tenant code, or region..."
        searchFilter={(r, q) =>
          r.name.toLowerCase().includes(q) ||
          r.code.toLowerCase().includes(q) ||
          r.region.toLowerCase().includes(q)
        }
        columns={[
          {
            key: 'org',
            header: 'Organization',
            render: (r) => (
              <div className="flex items-center gap-2.5">
                <span
                  className="w-6 h-6 rounded text-[10px] font-bold text-white flex items-center justify-center shrink-0"
                  style={{ backgroundColor: r.accentColor }}
                >
                  {r.code.slice(0, 2).toUpperCase()}
                </span>
                <div>
                  <div className="font-medium text-light-on-surface dark:text-dark-on-surface">{r.name}</div>
                  <div className="font-mono text-[11px] text-light-on-surface-variant">{r.code} · {r.region}</div>
                </div>
              </div>
            ),
          },
          { key: 'plan', header: 'Tier', render: (r) => <span className="font-medium">{r.plan}</span> },
          {
            key: 'modules',
            header: 'Modules',
            align: 'right',
            render: (r) => <span className="tabular-nums text-xs">{r.enabledModules.length}/{TENANT_MODULE_CATALOG.length}</span>,
          },
          {
            key: 'seats',
            header: 'Seats Used',
            align: 'right',
            render: (r) => (
              <span className="tabular-nums text-xs">
                {r.activeUsers} / {r.seatLimit}
              </span>
            ),
          },
          {
            key: 'mrr',
            header: 'MRR',
            align: 'right',
            render: (r) => <span className="tabular-nums font-medium">${r.mrr.toLocaleString()}</span>,
          },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'act',
            header: 'Support Access',
            align: 'right',
            render: (r) => (
              <button
                type="button"
                onClick={async () => {
                  const ok = await startImpersonation(r.id);
                  if (ok) navigate('/');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high whitespace-nowrap"
              >
                <ExternalLink className="w-3 h-3" /> Enter Workspace
              </button>
            ),
          },
        ]}
      />

      {/* Recent Platform Governance Audit Trail */}
      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-headline text-sm font-semibold">Recent Platform Governance &amp; Tenant Events</h3>
          <span className="text-xs text-light-on-surface-variant tabular-nums">{recentLogs.length} recorded</span>
        </div>
        <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-xs">
          {recentLogs.slice(0, 6).map((log) => (
            <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="font-mono text-[11px] font-semibold text-brand-primary dark:text-dark-primary mr-2">
                  {log.action}
                </span>
                <span className="text-light-on-surface dark:text-dark-on-surface">{log.target}</span>
              </div>
              <div className="text-[11px] text-light-on-surface-variant font-mono shrink-0">
                {log.actorEmail} · {log.timestamp}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const TenantManagementPage: React.FC = () => {
  const { notify, tenants, toggleTenantStatus, startImpersonation, updateTenantPlan } = useApp();
  const navigate = useNavigate();
  const [editingTenant, setEditingTenant] = useState<TenantRecord | null>(null);
  const [confirmToggleTenant, setConfirmToggleTenant] = useState<TenantRecord | null>(null);
  const [toggling, setToggling] = useState(false);
  const [planForm, setPlanForm] = useState<{
    plan: TenantRecord['plan'];
    mrr: number;
    orderQuota: number;
    seatLimit: number;
  }>({ plan: 'Enterprise', mrr: 14500, orderQuota: 500000, seatLimit: 250 });

  const openPlanEditor = (t: TenantRecord) => {
    setEditingTenant(t);
    setPlanForm({ plan: t.plan, mrr: t.mrr, orderQuota: t.orderQuota, seatLimit: t.seatLimit });
  };

  const columns: ColumnDef<TenantRecord>[] = [
    {
      key: 'name',
      header: 'Tenant',
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <span
            className="w-7 h-7 rounded text-[11px] font-bold text-white flex items-center justify-center shrink-0"
            style={{ backgroundColor: r.accentColor }}
          >
            {r.code.slice(0, 2).toUpperCase()}
          </span>
          <div>
            <div className="font-medium">{r.name}</div>
            <div className="font-mono text-[11px] text-light-on-surface-variant">{r.customDomain}</div>
          </div>
        </div>
      ),
    },
    { key: 'plan', header: 'Plan', render: (r) => <span className="font-medium">{r.plan}</span> },
    {
      key: 'quota',
      header: 'Orders / Quota',
      align: 'right',
      render: (r) => (
        <span className="tabular-nums text-xs">
          {r.monthlyOrders.toLocaleString()} / {r.orderQuota.toLocaleString()}
        </span>
      ),
    },
    {
      key: 'security',
      header: 'Security',
      render: (r) => (
        <span className="font-mono text-[11px] text-light-on-surface-variant">
          {r.ssoEnabled ? 'SSO' : 'Local'} · {r.mfaRequired ? 'MFA On' : 'MFA Opt'}
        </span>
      ),
    },
    { key: 'region', header: 'Region', render: (r) => <span className="font-mono text-xs">{r.region}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={async () => {
              const ok = await startImpersonation(r.id);
              if (ok) navigate('/');
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap"
          >
            <ExternalLink className="w-3 h-3" /> Enter
          </button>
          <button
            type="button"
            onClick={() => openPlanEditor(r)}
            className="px-2 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs hover:bg-light-surface-container-low whitespace-nowrap"
          >
            Plan
          </button>
          <button
            type="button"
            onClick={() => setConfirmToggleTenant(r)}
            className={`px-2 py-1 rounded border text-xs whitespace-nowrap ${
              r.status === 'ACTIVE'
                ? 'border-error/40 text-error hover:bg-error-container/40'
                : 'border-emerald-600/40 text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {r.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tenant Directory & Lifecycle Governance"
        subtitle="Impersonate client workspaces for support, adjust tier quotas, or suspend non-compliant tenants"
        breadcrumbs={[{ label: 'Platform Super Admin', to: '/platform' }, { label: 'Tenants' }]}
        actions={
          <Link
            to="/platform/tenants/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Provision New Tenant
          </Link>
        }
      />

      <DataTable
        data={tenants}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search tenant code, name, region, or domain..."
        searchFilter={(r, q) =>
          r.code.toLowerCase().includes(q) ||
          r.name.toLowerCase().includes(q) ||
          r.customDomain.toLowerCase().includes(q) ||
          r.region.toLowerCase().includes(q)
        }
      />

      <Modal
        open={Boolean(editingTenant)}
        title={`Edit Plan & Quotas — ${editingTenant?.name ?? ''}`}
        subtitle="Changes update MRR, monthly order capacity, and seat limits immediately"
        onClose={() => setEditingTenant(null)}
        size="md"
      >
        {editingTenant && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await updateTenantPlan(
                editingTenant.id,
                planForm.plan,
                planForm.mrr,
                planForm.orderQuota,
                planForm.seatLimit
              );
              if (ok) {
                notify('Subscription Updated', `${editingTenant.name} moved to ${planForm.plan} ($${planForm.mrr.toLocaleString()}/mo).`, 'success');
                setEditingTenant(null);
              }
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-medium mb-1">Subscription Plan</label>
              <select
                value={planForm.plan}
                onChange={(e) => {
                  const nextPlan = e.target.value as TenantRecord['plan'];
                  const def = PLAN_DEFAULTS[nextPlan];
                  setPlanForm({ plan: nextPlan, mrr: def.mrr, orderQuota: def.orderQuota, seatLimit: def.seatLimit });
                }}
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
              >
                <option value="Starter">Starter</option>
                <option value="Growth">Growth</option>
                <option value="Enterprise">Enterprise</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Monthly MRR ($)</label>
                <input
                  type="number"
                  min={0}
                  value={planForm.mrr}
                  onChange={(e) => setPlanForm((p) => ({ ...p, mrr: Number(e.target.value) }))}
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Seat Limit</label>
                <input
                  type="number"
                  min={1}
                  value={planForm.seatLimit}
                  onChange={(e) => setPlanForm((p) => ({ ...p, seatLimit: Number(e.target.value) }))}
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Monthly Order Quota</label>
              <input
                type="number"
                min={1000}
                step={1000}
                value={planForm.orderQuota}
                onChange={(e) => setPlanForm((p) => ({ ...p, orderQuota: Number(e.target.value) }))}
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingTenant(null)} className="px-3.5 py-2 rounded border border-light-outline-variant text-xs">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium">
                Save Plan
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmToggleTenant)}
        title={
          confirmToggleTenant?.status === 'ACTIVE'
            ? `Suspend ${confirmToggleTenant.name}?`
            : `Reactivate ${confirmToggleTenant?.name ?? ''}?`
        }
        description={
          confirmToggleTenant?.status === 'ACTIVE'
            ? 'Suspending this tenant immediately revokes access for all client users with HTTP 403 TENANT_SUSPENDED.'
            : 'Reactivating this tenant restores client user sign-in and operational access immediately.'
        }
        confirmLabel={confirmToggleTenant?.status === 'ACTIVE' ? 'Suspend Tenant' : 'Activate Tenant'}
        variant={confirmToggleTenant?.status === 'ACTIVE' ? 'danger' : 'primary'}
        loading={toggling}
        onCancel={() => setConfirmToggleTenant(null)}
        onConfirm={async () => {
          if (!confirmToggleTenant) return;
          setToggling(true);
          const updated = await toggleTenantStatus(confirmToggleTenant.id);
          setToggling(false);
          if (updated) {
            notify(
              'Tenant Status Updated',
              `${confirmToggleTenant.name} marked ${updated.status}.`,
              updated.status === 'SUSPENDED' ? 'warning' : 'success'
            );
          }
          setConfirmToggleTenant(null);
        }}
      />
    </div>
  );
};

export const TenantCreationWizardPage: React.FC = () => {
  const { notify, addTenant } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const linkedRequestId = searchParams.get('requestId');
  const linkedRequest = useMemo(
    () => (linkedRequestId ? onboardingLifecycleStore.listRequests().find((r) => r.id === linkedRequestId) ?? null : null),
    [linkedRequestId]
  );

  const initialPlan: TenantRecord['plan'] = linkedRequest?.proposalTier ?? 'Enterprise';
  const [step, setStep] = useState(1);
  const [orgName, setOrgName] = useState(linkedRequest?.companyName ?? '');
  const [slug, setSlug] = useState(
    linkedRequest?.companyName
      ? linkedRequest.companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
      : ''
  );
  const [portalName, setPortalName] = useState(linkedRequest?.companyName ? `${linkedRequest.companyName} SCM` : '');
  const [region, setRegion] = useState('us-east-1');
  const [accentColor, setAccentColor] = useState('#1A73E8');
  const [plan, setPlan] = useState<TenantRecord['plan']>(initialPlan);
  const [selectedModules, setSelectedModules] = useState<TenantModuleKey[]>(
    linkedRequest?.requestedModules?.length ? linkedRequest.requestedModules : PLAN_DEFAULTS[initialPlan].modules
  );
  const [adminEmail, setAdminEmail] = useState(linkedRequest?.businessEmail ?? '');
  const [ssoEnabled, setSsoEnabled] = useState(true);
  const [mfaRequired, setMfaRequired] = useState(true);
  const [stepError, setStepError] = useState('');
  const [provisioning, setProvisioning] = useState(false);
  const [provisionedResult, setProvisionedResult] = useState<{
    tenantName: string;
    tenantCode: string;
    adminEmail: string;
    inviteToken: string;
  } | null>(null);

  const handlePlanChange = (nextPlan: TenantRecord['plan']) => {
    setPlan(nextPlan);
    setSelectedModules(PLAN_DEFAULTS[nextPlan].modules);
  };

  const toggleMod = (code: TenantModuleKey) => {
    setSelectedModules((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleContinue = () => {
    if (step === 1 && (!orgName.trim() || !slug.trim())) {
      setStepError('Organization name and tenant slug are required.');
      return;
    }
    if (step === 2 && selectedModules.length === 0) {
      setStepError('Select at least one enabled module for the tenant.');
      return;
    }
    setStepError('');
    setStep((s) => s + 1);
  };

  const handleProvision = async () => {
    if (!adminEmail.trim() || !adminEmail.includes('@')) {
      setStepError('Please enter a valid initial Client Tenant Admin email.');
      return;
    }
    setStepError('');
    setProvisioning(true);
    const normalizedSlug = slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-');
    const defaults = PLAN_DEFAULTS[plan];
    const newTenant: TenantRecord = {
      id: `ten-${Date.now()}`,
      code: normalizedSlug,
      name: orgName.trim(),
      portalName: portalName.trim() || `${orgName.trim()} SCM`,
      accentColor,
      plan,
      region,
      activeUsers: 1,
      seatLimit: defaults.seatLimit,
      monthlyOrders: 0,
      orderQuota: defaults.orderQuota,
      mrr: linkedRequest?.proposalMonthlyPrice ?? defaults.mrr,
      customDomain: `${normalizedSlug}.nexus-scm.io`,
      ssoEnabled,
      mfaRequired,
      enabledModules: selectedModules,
      status: 'ACTIVE',
    };
    const ok = await addTenant(newTenant, adminEmail.trim());
    setProvisioning(false);
    if (ok) {
      const invite = onboardingLifecycleStore.createAdminInvite({
        tenantId: newTenant.id,
        tenantName: newTenant.name,
        tenantCode: newTenant.code,
        adminEmail: adminEmail.trim(),
        adminName: `${newTenant.name} Admin`,
        plan,
      });
      if (linkedRequest) {
        onboardingLifecycleStore.updateRequest(linkedRequest.id, {
          stage: 'PROVISIONED',
          provisionedTenantId: newTenant.id,
          provisionedTenantCode: newTenant.code,
          inviteToken: invite.token,
          checklist: linkedRequest.checklist.map((c, idx) =>
            idx < 4 ? { ...c, completed: true } : c
          ),
        });
      }
      setProvisionedResult({
        tenantName: newTenant.name,
        tenantCode: newTenant.code,
        adminEmail: adminEmail.trim(),
        inviteToken: invite.token,
      });
      notify(
        'Tenant Provisioned',
        `${newTenant.name} (${plan}) provisioned and Client Admin invitation issued.`,
        'success'
      );
    }
  };

  if (provisionedResult) {
    const inviteUrl = `${window.location.origin}/accept-invite?token=${provisionedResult.inviteToken}`;
    return (
      <div className="space-y-5 max-w-2xl">
        <PageHeader
          title="Tenant Provisioned Successfully"
          subtitle="Share the Client Administrator activation link to start their first-login onboarding wizard"
          breadcrumbs={[{ label: 'Tenants', to: '/platform/tenants' }, { label: 'Provision Complete' }]}
        />
        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-6 space-y-5">
          <div className="flex items-center gap-3 text-[#137333] dark:text-emerald-300 font-semibold text-sm">
            <CheckCircle2 className="w-5 h-5" /> {provisionedResult.tenantName} ({provisionedResult.tenantCode}) is active
          </div>
          <div className="p-4 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-2 text-xs">
            <div className="font-semibold">Client Administrator Invitation Link ({provisionedResult.adminEmail})</div>
            <div className="font-mono text-[11px] break-all select-all">{inviteUrl}</div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(inviteUrl);
                  notify('Invite Link Copied', 'Copied activation link to clipboard.', 'info');
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-brand-primary text-white text-xs font-medium"
              >
                <Copy className="w-3.5 h-3.5" /> Copy Invite URL
              </button>
              <Link
                to={`/accept-invite?token=${encodeURIComponent(provisionedResult.inviteToken)}`}
                className="px-3 py-1.5 rounded border border-light-outline-variant text-xs font-medium"
              >
                Open Invitation Page
              </Link>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={() => navigate('/platform/tenants')}
              className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium"
            >
              Go to Tenant Directory
            </button>
            <button
              type="button"
              onClick={() => navigate('/platform/onboarding')}
              className="px-4 py-2 rounded border border-light-outline-variant text-xs font-medium"
            >
              Return to Onboarding Pipeline
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-2xl">
      <PageHeader
        title="Tenant Provisioning Wizard"
        subtitle={`Step ${step} of 3 — Provision isolated SaaS workspace, module entitlements, and initial Client Admin`}
        breadcrumbs={[{ label: 'Tenants', to: '/platform/tenants' }, { label: 'Provision Wizard' }]}
      />
      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-6 space-y-5">
        <div className="flex items-center gap-4 text-xs font-medium border-b border-light-outline-variant dark:border-dark-outline-variant pb-3">
          {[1, 2, 3].map((s) => (
            <span
              key={s}
              className={`pb-1 border-b-2 ${
                step === s
                  ? 'border-brand-primary text-brand-primary dark:text-dark-primary font-semibold'
                  : 'border-transparent text-light-on-surface-variant'
              }`}
            >
              0{s}. {s === 1 ? 'Organization & Region' : s === 2 ? 'Plan & Modules' : 'Client Admin & Security'}
            </span>
          ))}
        </div>

        {stepError && (
          <div className="p-2.5 rounded bg-[#FCE8E6] dark:bg-rose-950/50 text-[#C5221F] dark:text-rose-300 text-xs">
            {stepError}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Organization Name</label>
                <input
                  value={orgName}
                  onChange={(e) => {
                    setOrgName(e.target.value);
                    if (!slug) {
                      setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));
                    }
                  }}
                  placeholder="Pacific BioLogistics"
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Tenant Code / Slug</label>
                <input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="pacific-bio"
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">White-Label Portal Title</label>
                <input
                  value={portalName}
                  onChange={(e) => setPortalName(e.target.value)}
                  placeholder="Pacific Bio SCM"
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Data Residency Region</label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono"
                >
                  <option value="us-east-1">us-east-1 (Virginia)</option>
                  <option value="us-west-2">us-west-2 (Oregon)</option>
                  <option value="eu-central-1">eu-central-1 (Frankfurt)</option>
                  <option value="ap-south-1">ap-south-1 (Mumbai)</option>
                  <option value="ap-southeast-1">ap-southeast-1 (Singapore)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Brand Accent</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="h-9 w-12 rounded border border-light-outline-variant"
                  />
                  <span className="font-mono text-xs">{accentColor}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">Subscription Plan Tier</label>
              <select
                value={plan}
                onChange={(e) => handlePlanChange(e.target.value as TenantRecord['plan'])}
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
              >
                <option value="Starter">Starter ($1,200/mo · 10k orders · 25 seats)</option>
                <option value="Growth">Growth ($4,900/mo · 100k orders · 75 seats)</option>
                <option value="Enterprise">Enterprise ($14,500/mo · 500k orders · 250 seats)</option>
              </select>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-medium">Module Entitlements ({selectedModules.length} enabled)</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {TENANT_MODULE_CATALOG.map((m) => (
                  <label
                    key={m.code}
                    className="flex items-center gap-2.5 p-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs cursor-pointer hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
                  >
                    <input
                      type="checkbox"
                      checked={selectedModules.includes(m.code)}
                      onChange={() => toggleMod(m.code)}
                      className="rounded border-light-outline-variant text-brand-primary"
                    />
                    <span className="min-w-0 truncate">
                      <span className="font-mono font-semibold mr-1.5">{m.code}</span>
                      <span className="text-light-on-surface-variant">{m.tier}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">Initial Client Tenant Admin Email</label>
              <input
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@pacificbio.io"
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="flex items-center gap-2.5 p-3 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs cursor-pointer">
                <input type="checkbox" checked={ssoEnabled} onChange={(e) => setSsoEnabled(e.target.checked)} className="rounded text-brand-primary" />
                <span>Enable SAML 2.0 / OIDC Single Sign-On</span>
              </label>
              <label className="flex items-center gap-2.5 p-3 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs cursor-pointer">
                <input type="checkbox" checked={mfaRequired} onChange={(e) => setMfaRequired(e.target.checked)} className="rounded text-brand-primary" />
                <span>Require MFA for all tenant users</span>
              </label>
            </div>
          </div>
        )}

        <div className="flex justify-between pt-2">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => {
              setStepError('');
              setStep((s) => s - 1);
            }}
            className="px-4 py-2 rounded border border-light-outline-variant text-xs disabled:opacity-40"
          >
            Back
          </button>
          {step < 3 ? (
            <button type="button" onClick={handleContinue} className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium">
              Continue
            </button>
          ) : (
            <button
              type="button"
              disabled={provisioning}
              onClick={handleProvision}
              className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium disabled:opacity-50"
            >
              {provisioning ? 'Provisioning Tenant...' : 'Provision Isolated Tenant'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const TenantBrandingPage: React.FC = () => {
  const { tenants, activeTenant, updateTenantBranding, notify } = useApp();
  const [selectedTenantId, setSelectedTenantId] = useState<string>(activeTenant.id);

  const selectedTenant = useMemo(
    () => tenants.find((t) => t.id === selectedTenantId) ?? activeTenant,
    [tenants, selectedTenantId, activeTenant]
  );

  const [portalName, setPortalName] = useState(selectedTenant.portalName);
  const [domain, setDomain] = useState(selectedTenant.customDomain);
  const [brandColor, setBrandColor] = useState(selectedTenant.accentColor);
  const [logoUrl, setLogoUrl] = useState('');
  const [locale, setLocale] = useState('en-US');
  const [timezone, setTimezone] = useState('America/New_York');
  const [currency, setCurrency] = useState<'USD' | 'EUR' | 'GBP' | 'INR' | 'SGD'>('USD');
  const [dateFormat, setDateFormat] = useState<'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD/MM/YYYY'>('YYYY-MM-DD');

  useEffect(() => {
    setPortalName(selectedTenant.portalName);
    setDomain(selectedTenant.customDomain);
    setBrandColor(selectedTenant.accentColor);
    const ext = onboardingLifecycleStore.getTenantExtendedConfig(selectedTenant.id);
    setLogoUrl(ext.logoUrl ?? '');
    setLocale(ext.locale);
    setTimezone(ext.timezone);
    setCurrency(ext.currency);
    setDateFormat(ext.dateFormat);
  }, [selectedTenant]);

  return (
    <div className="space-y-5 max-w-2xl">
      <PageHeader
        title="Tenant Configuration & White-Label Branding"
        subtitle="Configure portal identity, logo, brand color, custom domain, locale, timezone, currency, and date format"
        breadcrumbs={[{ label: 'Platform Super Admin', to: '/platform' }, { label: 'Tenant Configuration' }]}
      />

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          onboardingLifecycleStore.saveTenantExtendedConfig({
            tenantId: selectedTenant.id,
            logoUrl: logoUrl.trim() || undefined,
            locale,
            timezone,
            currency,
            dateFormat,
          });
          const ok = await updateTenantBranding(
            selectedTenant.id,
            {
              portalName: portalName.trim() || selectedTenant.name,
              customDomain: domain.trim(),
              accentColor: brandColor,
            },
            'platform'
          );
          if (ok) {
            notify(
              'Tenant Configuration Saved',
              `Updated white-label branding & localization for ${selectedTenant.name} (${currency}, ${timezone}).`,
              'success'
            );
          }
        }}
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-6 space-y-5"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Target Tenant</label>
          <select
            value={selectedTenant.id}
            onChange={(e) => setSelectedTenantId(e.target.value)}
            className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
          >
            {tenants.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.code})
              </option>
            ))}
          </select>
        </div>

        {/* Live Sidebar Header Preview */}
        <div className="p-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded flex items-center justify-center font-headline text-sm font-bold text-white shrink-0 overflow-hidden"
              style={{ backgroundColor: brandColor }}
            >
              {logoUrl ? (
                <img src={logoUrl} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              ) : (
                (portalName || selectedTenant.code).slice(0, 2).toUpperCase()
              )}
            </div>
            <div>
              <div className="font-headline text-sm font-bold">{portalName || selectedTenant.name}</div>
              <div className="font-mono text-[11px] text-light-on-surface-variant">
                https://{domain} · {currency} · {timezone}
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] text-light-on-surface-variant">
            <Palette className="w-3.5 h-3.5" /> Live Preview
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Portal Brand Display Name</label>
            <input
              value={portalName}
              onChange={(e) => setPortalName(e.target.value)}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Custom Portal Domain</label>
            <input
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Tenant Logo URL (Optional)</label>
            <input
              type="url"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://cdn.company.com/logo.png"
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Brand Accent Color</label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={brandColor}
                onChange={(e) => setBrandColor(e.target.value)}
                className="h-9 w-14 rounded border border-light-outline-variant"
              />
              <span className="font-mono text-xs">{brandColor}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
          <div>
            <label className="block text-xs font-medium mb-1">Locale</label>
            <select value={locale} onChange={(e) => setLocale(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-2 text-xs">
              <option value="en-US">en-US</option>
              <option value="en-GB">en-GB</option>
              <option value="en-IN">en-IN</option>
              <option value="de-DE">de-DE</option>
              <option value="en-SG">en-SG</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Timezone</label>
            <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-2 text-xs">
              <option value="America/New_York">America/New_York</option>
              <option value="America/Chicago">America/Chicago</option>
              <option value="Europe/London">Europe/London</option>
              <option value="Europe/Berlin">Europe/Berlin</option>
              <option value="Asia/Kolkata">Asia/Kolkata</option>
              <option value="Asia/Singapore">Asia/Singapore</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Currency</label>
            <select value={currency} onChange={(e) => setCurrency(e.target.value as typeof currency)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-2 text-xs">
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="INR">INR (₹)</option>
              <option value="SGD">SGD (S$)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Date Format</label>
            <select value={dateFormat} onChange={(e) => setDateFormat(e.target.value as typeof dateFormat)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-2 text-xs font-mono">
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
            </select>
          </div>
        </div>

        <button type="submit" className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary">
          Save Tenant Configuration
        </button>
      </form>
    </div>
  );
};

export const ModuleFeatureManagementPage: React.FC = () => {
  const { tenants, activeTenant, toggleTenantModule, notify } = useApp();
  const [selectedTenantId, setSelectedTenantId] = useState<string>(activeTenant.id);

  const selectedTenant = useMemo(
    () => tenants.find((t) => t.id === selectedTenantId) ?? activeTenant,
    [tenants, selectedTenantId, activeTenant]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Per-Tenant Module & Feature Flag Governance"
        subtitle="Toggling a module immediately gates sidebar navigation and route access for the selected client tenant"
        breadcrumbs={[{ label: 'Platform Super Admin', to: '/platform' }, { label: 'Module Flags' }]}
        actions={
          <select
            aria-label="Select tenant for module entitlements"
            value={selectedTenant.id}
            onChange={(e) => setSelectedTenantId(e.target.value)}
            className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-3 py-2 text-xs font-medium"
          >
            {tenants.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.plan})
              </option>
            ))}
          </select>
        }
      />

      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <span
            className="w-6 h-6 rounded text-[10px] font-bold text-white flex items-center justify-center"
            style={{ backgroundColor: selectedTenant.accentColor }}
          >
            {selectedTenant.code.slice(0, 2).toUpperCase()}
          </span>
          <span>
            Configuring entitlements for <strong>{selectedTenant.name}</strong> ({selectedTenant.plan} tier)
          </span>
        </div>
        <span className="font-mono text-light-on-surface-variant tabular-nums">
          {selectedTenant.enabledModules.length} / {TENANT_MODULE_CATALOG.length} modules active
        </span>
      </div>

      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
        {TENANT_MODULE_CATALOG.map((m) => {
          const enabled = selectedTenant.enabledModules.includes(m.code);
          return (
            <div key={m.code} className="p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm">{m.name}</span>
                  <span className="font-mono text-[11px] text-light-on-surface-variant">{m.code} · {m.tier}</span>
                </div>
                <p className="text-xs text-light-on-surface-variant mt-0.5">{m.description}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const ok = await toggleTenantModule(selectedTenant.id, m.code);
                  if (ok) {
                    notify(
                      'Module Entitlement Updated',
                      `${m.code} ${enabled ? 'DISABLED' : 'ENABLED'} for ${selectedTenant.name}.`,
                      enabled ? 'warning' : 'success'
                    );
                  }
                }}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium border whitespace-nowrap ${
                  enabled
                    ? 'bg-light-primary-container border-brand-primary/30 text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container'
                    : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                {enabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const SubscriptionAdminPage: React.FC = () => {
  const { tenants, updateTenantPlan, notify } = useApp();
  const [editing, setEditing] = useState<TenantRecord | null>(null);
  const [plan, setPlan] = useState<TenantRecord['plan']>('Enterprise');
  const [mrr, setMrr] = useState(14500);
  const [orderQuota, setOrderQuota] = useState(500000);
  const [seatLimit, setSeatLimit] = useState(250);

  const planSummary = useMemo(() => {
    const tiers: Array<{ plan: TenantRecord['plan']; price: string; quota: string }> = [
      { plan: 'Starter', price: '$1,200/mo', quota: '10,000 orders/mo · 25 seats' },
      { plan: 'Growth', price: '$4,900/mo', quota: '100,000 orders/mo · 75 seats' },
      { plan: 'Enterprise', price: '$14,500+/mo', quota: '500k+ orders/mo · Unlimited SSO' },
    ];
    return tiers.map((t) => {
      const matching = tenants.filter((x) => x.plan === t.plan);
      const active = matching.filter((x) => x.status === 'ACTIVE');
      const tierMrr = active.reduce((s, x) => s + x.mrr, 0);
      return { ...t, count: matching.length, activeCount: active.length, tierMrr };
    });
  }, [tenants]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Subscription & Quota Administration"
        subtitle="Live SaaS revenue by tier, tenant order quota utilization, and self-contained plan upgrades"
        breadcrumbs={[{ label: 'Platform Super Admin', to: '/platform' }, { label: 'Subscriptions' }]}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {planSummary.map((p) => (
          <div
            key={p.plan}
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5 space-y-2"
          >
            <div className="flex items-center justify-between">
              <div className="font-headline text-base font-semibold">{p.plan}</div>
              <span className="font-mono text-xs text-light-on-surface-variant tabular-nums">
                {p.activeCount}/{p.count} active
              </span>
            </div>
            <div className="font-headline text-2xl font-bold text-brand-primary dark:text-dark-primary tabular-nums">
              {p.price}
            </div>
            <div className="text-xs text-light-on-surface-variant">{p.quota}</div>
            <div className="pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between text-xs">
              <span className="text-light-on-surface-variant">Active Tier MRR</span>
              <span className="font-semibold tabular-nums">${p.tierMrr.toLocaleString()}/mo</span>
            </div>
          </div>
        ))}
      </div>

      <DataTable
        data={tenants}
        keyExtractor={(r) => r.id}
        columns={[
          { key: 'name', header: 'Tenant', render: (r) => <span className="font-medium">{r.name}</span> },
          { key: 'plan', header: 'Plan Tier', render: (r) => r.plan },
          {
            key: 'orders',
            header: 'Order Quota Usage',
            render: (r) => {
              const pct = Math.min(100, Math.round((r.monthlyOrders / Math.max(1, r.orderQuota)) * 100));
              return (
                <div className="w-44 space-y-1">
                  <div className="flex justify-between text-[11px] tabular-nums">
                    <span>{r.monthlyOrders.toLocaleString()}</span>
                    <span className="text-light-on-surface-variant">{pct}% of {r.orderQuota.toLocaleString()}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className={`h-full ${pct > 85 ? 'bg-amber-500' : 'bg-brand-primary'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            },
          },
          {
            key: 'seats',
            header: 'Seats',
            align: 'right',
            render: (r) => <span className="tabular-nums text-xs">{r.activeUsers} / {r.seatLimit}</span>,
          },
          {
            key: 'mrr',
            header: 'MRR',
            align: 'right',
            render: (r) => <span className="tabular-nums font-semibold">${r.mrr.toLocaleString()}</span>,
          },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'edit',
            header: 'Action',
            align: 'right',
            render: (r) => (
              <button
                type="button"
                onClick={() => {
                  setEditing(r);
                  setPlan(r.plan);
                  setMrr(r.mrr);
                  setOrderQuota(r.orderQuota);
                  setSeatLimit(r.seatLimit);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs hover:bg-light-surface-container-low whitespace-nowrap"
              >
                <Settings2 className="w-3.5 h-3.5" /> Adjust Quota
              </button>
            ),
          },
        ]}
      />

      <Modal
        open={Boolean(editing)}
        title={`Subscription Quota — ${editing?.name ?? ''}`}
        subtitle="Adjust commercial plan tier, order volume ceiling, and seat allocation"
        onClose={() => setEditing(null)}
        size="md"
      >
        {editing && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await updateTenantPlan(editing.id, plan, mrr, orderQuota, seatLimit);
              if (ok) {
                notify('Quota Saved', `${editing.name} updated to ${plan} ($${mrr.toLocaleString()}/mo).`, 'success');
                setEditing(null);
              }
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-medium mb-1">Plan Tier</label>
              <select
                value={plan}
                onChange={(e) => {
                  const next = e.target.value as TenantRecord['plan'];
                  setPlan(next);
                  setMrr(PLAN_DEFAULTS[next].mrr);
                  setOrderQuota(PLAN_DEFAULTS[next].orderQuota);
                  setSeatLimit(PLAN_DEFAULTS[next].seatLimit);
                }}
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
              >
                <option value="Starter">Starter</option>
                <option value="Growth">Growth</option>
                <option value="Enterprise">Enterprise</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">MRR ($)</label>
                <input
                  type="number"
                  min={0}
                  value={mrr}
                  onChange={(e) => setMrr(Number(e.target.value))}
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Seat Limit</label>
                <input
                  type="number"
                  min={1}
                  value={seatLimit}
                  onChange={(e) => setSeatLimit(Number(e.target.value))}
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Monthly Order Quota</label>
              <input
                type="number"
                min={1000}
                step={1000}
                value={orderQuota}
                onChange={(e) => setOrderQuota(Number(e.target.value))}
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div className="flex items-center gap-2 text-[11px] text-light-on-surface-variant">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              Recorded automatically in the Platform Governance Audit Log.
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="px-3.5 py-2 rounded border border-light-outline-variant text-xs">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium">
                Apply Changes
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Download, KeyRound, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { Tabs } from '../../components/common/Tabs';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ALL_PERMISSIONS, useApp, UserRole } from '../../app/AppContext';
import { TENANT_MODULE_CATALOG } from '../../constants/moduleCatalog';
import { onboardingLifecycleStore } from '../../services/onboardingLifecycleStore';
import type { AdminAuditEntry, TenantUserRecord } from '../../types/domain';
import type { TenantEntitlementsResponse } from '../../types/api';
import { adminApi } from '../../api/services';

const TENANT_ROLES: UserRole[] = [
  'Client Tenant Admin',
  'VP Supply Chain',
  'Warehouse Manager',
  'Inventory Controller',
  'Finance & Reconciliation',
];

const ALL_ROLES: UserRole[] = ['Platform Super Admin', ...TENANT_ROLES];

export const AdministrationRbacPage: React.FC = () => {
  const {
    activeTenant,
    tenantUsers,
    auditLogs,
    warehouses,
    rbacMatrix,
    toggleRbacPermission,
    activeRole,
    isSuperAdmin,
    hasPermission,
    inviteTenantUser,
    updateTenantUserRole,
    toggleTenantUserStatus,
    revokeTenantUserSessions,
    updateTenantBranding,
    notify,
    notifyApiError,
  } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'users' | 'rbac' | 'security' | 'plan' | 'audit'>('users');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('Warehouse Manager');
  const [warehouseScope, setWarehouseScope] = useState('All Warehouses');
  const [entitlements, setEntitlements] = useState<TenantEntitlementsResponse | null>(null);

  const [confirmUserAction, setConfirmUserAction] = useState<{
    type: 'revoke' | 'toggle';
    user: TenantUserRecord;
  } | null>(null);
  const [confirmingAction, setConfirmingAction] = useState(false);

  // Self-service branding, localization & security form synced with activeTenant
  const [portalName, setPortalName] = useState(activeTenant.portalName);
  const [accentColor, setAccentColor] = useState(activeTenant.accentColor);
  const [ssoEnabled, setSsoEnabled] = useState(activeTenant.ssoEnabled);
  const [mfaRequired, setMfaRequired] = useState(activeTenant.mfaRequired);
  const [logoUrl, setLogoUrl] = useState('');
  const [locale, setLocale] = useState('en-US');
  const [timezone, setTimezone] = useState('America/New_York');
  const [currency, setCurrency] = useState<'USD' | 'EUR' | 'GBP' | 'INR' | 'SGD'>('USD');
  const [dateFormat, setDateFormat] = useState<'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD/MM/YYYY'>('YYYY-MM-DD');

  useEffect(() => {
    setPortalName(activeTenant.portalName);
    setAccentColor(activeTenant.accentColor);
    setSsoEnabled(activeTenant.ssoEnabled);
    setMfaRequired(activeTenant.mfaRequired);
    const ext = onboardingLifecycleStore.getTenantExtendedConfig(activeTenant.id || 'default');
    setLogoUrl(ext.logoUrl || '');
    setLocale(ext.locale);
    setTimezone(ext.timezone);
    setCurrency(ext.currency);
    setDateFormat(ext.dateFormat);
  }, [activeTenant]);

  useEffect(() => {
    if (tab !== 'plan') return;
    let active = true;
    adminApi
      .getEntitlements()
      .then((res) => {
        if (active) setEntitlements(res);
      })
      .catch(() => {
        // Fallback cleanly to activeTenant state
      });
    return () => {
      active = false;
    };
  }, [tab, activeTenant.id]);

  const canManageUsers = hasPermission('TENANT.USER.MANAGE');
  const canManageSettings = hasPermission('TENANT.SETTINGS.MANAGE');

  const scopedUsers = useMemo(
    () => tenantUsers.filter((u) => !u.tenantId || u.tenantId === activeTenant.id),
    [tenantUsers, activeTenant.id]
  );

  const scopedAudits = useMemo(
    () => auditLogs.filter((a) => !a.tenantId || a.tenantId === activeTenant.id),
    [auditLogs, activeTenant.id]
  );

  const effectivePlan = entitlements?.plan ?? activeTenant.plan;
  const effectiveMrr = entitlements?.mrr ?? activeTenant.mrr;
  const effectiveActiveUsers = entitlements?.activeUsers ?? activeTenant.activeUsers;
  const effectiveSeatLimit = entitlements?.seatLimit ?? activeTenant.seatLimit;
  const effectiveMonthlyOrders = entitlements?.monthlyOrders ?? activeTenant.monthlyOrders;
  const effectiveOrderQuota = entitlements?.orderQuota ?? activeTenant.orderQuota;
  const effectiveModules = entitlements?.enabledModules ?? activeTenant.enabledModules;

  const visibleRbacRoles = isSuperAdmin ? ALL_ROLES : TENANT_ROLES;
  const seatPct = Math.min(100, Math.round((effectiveActiveUsers / Math.max(1, effectiveSeatLimit)) * 100));
  const orderPct = Math.min(100, Math.round((effectiveMonthlyOrders / Math.max(1, effectiveOrderQuota)) * 100));

  const exportAuditCsv = async () => {
    try {
      await adminApi.exportAuditLogsCsv();
      notify('Audit Log Exported', `Downloaded security audit CSV for ${activeTenant.name}.`, 'success');
    } catch (err) {
      notifyApiError(err, 'Audit CSV Export Failed');
    }
  };

  const userColumns: ColumnDef<TenantUserRecord>[] = [
    {
      key: 'user',
      header: 'Team Member',
      render: (r) => (
        <div>
          <div className="font-medium">{r.fullName}</div>
          <div className="font-mono text-[11px] text-light-on-surface-variant">{r.email}</div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Assigned Role',
      render: (r) => (
        <select
          aria-label={`Role for ${r.fullName}`}
          disabled={!canManageUsers}
          value={r.role}
          onChange={async (e) => {
            const nextRole = e.target.value as UserRole;
            const ok = await updateTenantUserRole(r.id, nextRole);
            if (ok) {
              notify('Role Updated', `${r.fullName} is now ${nextRole}.`, 'info');
            }
          }}
          className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2 py-1 text-xs disabled:opacity-60"
        >
          {TENANT_ROLES.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      ),
    },
    { key: 'wh', header: 'Warehouse Scope', render: (r) => <span className="text-xs">{r.warehouseScope}</span> },
    {
      key: 'mfa',
      header: 'MFA',
      render: (r) => (
        <span className={`font-mono text-[11px] ${r.mfaEnabled ? 'text-[#137333] dark:text-emerald-400' : 'text-amber-700 dark:text-amber-300'}`}>
          {r.mfaEnabled ? 'Enrolled' : 'Pending'}
        </span>
      ),
    },
    { key: 'last', header: 'Last Activity', render: (r) => <span className="text-xs text-light-on-surface-variant">{r.lastActive}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            disabled={!canManageUsers}
            onClick={() => setConfirmUserAction({ type: 'revoke', user: r })}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs disabled:opacity-40 whitespace-nowrap"
          >
            <KeyRound className="w-3 h-3" /> Revoke
          </button>
          <button
            type="button"
            disabled={!canManageUsers}
            onClick={() => setConfirmUserAction({ type: 'toggle', user: r })}
            className="px-2 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs disabled:opacity-40 whitespace-nowrap"
          >
            {r.status === 'SUSPENDED' ? 'Restore' : 'Suspend'}
          </button>
        </div>
      ),
    },
  ];

  const auditColumns: ColumnDef<AdminAuditEntry>[] = [
    { key: 'ts', header: 'Timestamp', render: (r) => <span className="font-mono text-xs tabular-nums whitespace-nowrap">{r.timestamp}</span> },
    { key: 'act', header: 'Action', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary font-medium">{r.action}</span> },
    {
      key: 'actor',
      header: 'Actor',
      render: (r) => (
        <div>
          <div className="text-xs font-medium">{r.actorEmail}</div>
          <div className="text-[11px] text-light-on-surface-variant">{r.actorRole}</div>
        </div>
      ),
    },
    { key: 'target', header: 'Details', render: (r) => <span className="text-xs">{r.target}</span> },
    {
      key: 'sev',
      header: 'Category',
      render: (r) => (
        <span
          className={`font-mono text-[11px] font-semibold ${
            r.severity === 'SECURITY'
              ? 'text-amber-700 dark:text-amber-300'
              : r.severity === 'GOVERNANCE'
                ? 'text-brand-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant'
          }`}
        >
          {r.severity}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Client Tenant Admin — ${activeTenant.name}`}
        subtitle={`Manage team seats, live RBAC permissions, SSO/MFA security, white-label branding, and audit logs for ${activeTenant.customDomain}`}
        breadcrumbs={[{ label: 'Client Admin Console' }, { label: activeTenant.code }]}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              to="/administration/users/invite"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap"
            >
              Onboarding Form
            </Link>
            <button
              type="button"
              disabled={!canManageUsers}
              onClick={() => setInviteOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-40 whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" /> Invite Team User
            </button>
          </div>
        }
      />

      {/* Tenant Admin KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="Seat Allocation"
          value={`${effectiveActiveUsers} / ${effectiveSeatLimit}`}
          subtitle={`${seatPct}% of ${effectivePlan} license seats`}
        />
        <KpiCard
          title="Monthly Order Quota"
          value={`${orderPct}%`}
          subtitle={`${effectiveMonthlyOrders.toLocaleString()} / ${effectiveOrderQuota.toLocaleString()} orders`}
        />
        <KpiCard
          title="Enabled Modules"
          value={`${effectiveModules.length} / ${TENANT_MODULE_CATALOG.length}`}
          subtitle={`Region: ${activeTenant.region}`}
        />
        <KpiCard
          title="Security Posture"
          value={activeTenant.ssoEnabled ? 'SSO + MFA' : activeTenant.mfaRequired ? 'MFA Enforced' : 'Standard'}
          subtitle={`${scopedAudits.length} org audit events`}
        />
      </div>

      {!canManageUsers && (
        <div className="p-3 rounded-md border border-amber-500/30 bg-[#FEF7E0] dark:bg-amber-950/35 text-xs text-[#9A5500] dark:text-amber-200 flex items-center justify-between gap-3">
          <span>
            Read-only view: Your signed-in role <strong>{activeRole}</strong> does not have <span className="font-mono">TENANT.USER.MANAGE</span>. Sign in with a Client Tenant Admin or Platform Super Admin account to modify users and RBAC policies.
          </span>
        </div>
      )}

      <Tabs
        activeTab={tab}
        onChange={(id) => setTab(id as typeof tab)}
        tabs={[
          { id: 'users', label: 'Users & Seats', count: scopedUsers.length },
          { id: 'rbac', label: 'Live RBAC Matrix' },
          { id: 'security', label: 'Branding & SSO' },
          { id: 'plan', label: 'Plan & Modules', count: activeTenant.enabledModules.length },
          { id: 'audit', label: 'Security Audit Log', count: scopedAudits.length },
        ]}
      />

      {tab === 'users' && (
        <DataTable
          data={scopedUsers}
          columns={userColumns}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search team member name, email, role, or warehouse..."
          searchFilter={(r, q) =>
            r.fullName.toLowerCase().includes(q) ||
            r.email.toLowerCase().includes(q) ||
            r.role.toLowerCase().includes(q) ||
            r.warehouseScope.toLowerCase().includes(q)
          }
        />
      )}

      {tab === 'rbac' && (
        <div className="space-y-4">
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <span className="text-light-on-surface-variant">Authenticated session role: </span>
              <strong className="text-light-on-surface dark:text-dark-on-surface">{activeRole}</strong>
            </div>
            <span className="text-light-on-surface-variant">
              Permission changes sync immediately with backend JWT authorization policies
            </span>
          </div>

          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low text-[11px] font-semibold text-light-on-surface-variant border-b border-light-outline-variant dark:border-dark-outline-variant">
                <tr>
                  <th className="px-4 py-3">Permission Key</th>
                  {visibleRbacRoles.map((r) => (
                    <th
                      key={r}
                      className={`px-4 py-3 text-center whitespace-nowrap ${
                        activeRole === r ? 'text-brand-primary dark:text-dark-primary' : ''
                      }`}
                    >
                      {r}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {ALL_PERMISSIONS.map((perm) => (
                  <tr key={perm}>
                    <td className="px-4 py-3 font-mono text-brand-primary dark:text-dark-primary whitespace-nowrap">{perm}</td>
                    {visibleRbacRoles.map((r) => (
                      <td
                        key={r}
                        className={`px-4 py-3 text-center ${
                          activeRole === r ? 'bg-light-primary-container/25 dark:bg-dark-primary-container/20' : ''
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={!canManageUsers}
                          aria-label={`${r} ${perm}`}
                          checked={Boolean(rbacMatrix[r]?.[perm])}
                          onChange={() => toggleRbacPermission(r, perm)}
                          className="rounded border-light-outline-variant text-brand-primary focus:ring-brand-primary disabled:opacity-40"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'security' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await updateTenantBranding(
              activeTenant.id,
              {
                portalName: portalName.trim() || activeTenant.name,
                accentColor,
                ssoEnabled,
                mfaRequired,
              },
              'admin'
            );
            onboardingLifecycleStore.saveTenantExtendedConfig({
              ...onboardingLifecycleStore.getTenantExtendedConfig(activeTenant.id || 'default'),
              tenantId: activeTenant.id || 'default',
              logoUrl: logoUrl.trim() || undefined,
              locale,
              timezone,
              currency,
              dateFormat,
            });
            if (ok) {
              notify(
                'Organization Settings Saved',
                `Updated white-label portal, localization, and security policies for ${activeTenant.name}.`,
                'success'
              );
            }
          }}
          className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-6 max-w-2xl space-y-5"
        >
          <div className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-3">
            <div>
              <h3 className="font-headline text-sm font-semibold">Tenant Identity, Branding &amp; Localization</h3>
              <p className="text-xs text-light-on-surface-variant">Self-service settings scoped to {activeTenant.name}</p>
            </div>
            <span className="font-mono text-xs text-light-on-surface-variant">{activeTenant.customDomain}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Workspace Brand Title</label>
              <input
                disabled={!canManageSettings}
                value={portalName}
                onChange={(e) => setPortalName(e.target.value)}
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Workspace Accent Color</label>
              <div className="flex items-center gap-3">
                <input
                  disabled={!canManageSettings}
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="h-9 w-14 rounded border border-light-outline-variant disabled:opacity-60"
                />
                <span className="font-mono text-xs">{accentColor}</span>
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Custom Brand Logo URL (Optional)</label>
              <input
                type="url"
                disabled={!canManageSettings}
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://cdn.yourcompany.com/logo.png"
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs font-mono disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Timezone</label>
              <select
                disabled={!canManageSettings}
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs disabled:opacity-60"
              >
                <option value="America/New_York">America/New_York</option>
                <option value="America/Chicago">America/Chicago</option>
                <option value="America/Los_Angeles">America/Los_Angeles</option>
                <option value="Europe/London">Europe/London</option>
                <option value="Asia/Kolkata">Asia/Kolkata</option>
                <option value="Asia/Singapore">Asia/Singapore</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium mb-1">Currency</label>
                <select
                  disabled={!canManageSettings}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as 'USD' | 'EUR' | 'GBP' | 'INR' | 'SGD')}
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2 py-2 text-xs disabled:opacity-60"
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="INR">INR</option>
                  <option value="SGD">SGD</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Date Format</label>
                <select
                  disabled={!canManageSettings}
                  value={dateFormat}
                  onChange={(e) => setDateFormat(e.target.value as 'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD/MM/YYYY')}
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2 py-2 text-xs font-mono disabled:opacity-60"
                >
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <label className="flex items-center justify-between p-3.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
              <div>
                <div className="text-xs font-semibold">SAML 2.0 / OIDC Enterprise Single Sign-On</div>
                <div className="text-[11px] text-light-on-surface-variant">
                  Require Okta / Azure AD federation on {activeTenant.customDomain}
                </div>
              </div>
              <input
                type="checkbox"
                disabled={!canManageSettings}
                checked={ssoEnabled}
                onChange={(e) => setSsoEnabled(e.target.checked)}
                className="rounded text-brand-primary"
              />
            </label>
            <label className="flex items-center justify-between p-3.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
              <div>
                <div className="text-xs font-semibold">Enforce Multi-Factor Authentication (MFA)</div>
                <div className="text-[11px] text-light-on-surface-variant">
                  Mandate TOTP / WebAuthn for all warehouse managers and finance operators
                </div>
              </div>
              <input
                type="checkbox"
                disabled={!canManageSettings}
                checked={mfaRequired}
                onChange={(e) => setMfaRequired(e.target.checked)}
                className="rounded text-brand-primary"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={!canManageSettings}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-40"
          >
            <ShieldCheck className="w-4 h-4" /> Save Tenant Settings
          </button>
        </form>
      )}

      {tab === 'plan' && (
        <div className="space-y-4">
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs text-light-on-surface-variant">Current Subscription Tier</div>
              <div className="font-headline text-xl font-bold">
                {effectivePlan} Plan — <span className="text-brand-primary dark:text-dark-primary tabular-nums">${effectiveMrr.toLocaleString()}/mo</span>
              </div>
              <div className="text-xs text-light-on-surface-variant">
                Data Residency: <span className="font-mono">{entitlements?.region ?? activeTenant.region}</span> · Custom Domain: <span className="font-mono">{entitlements?.customDomain ?? activeTenant.customDomain}</span>
              </div>
            </div>
            {isSuperAdmin ? (
              <button
                type="button"
                onClick={() => navigate('/platform/modules')}
                className="px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium"
              >
                Manage Module Entitlements →
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  notify(
                    'Upgrade Request Submitted',
                    `Sent add-on / tier upgrade inquiry for ${activeTenant.name} to Nexus account team.`,
                    'success'
                  )
                }
                className="px-3.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low"
              >
                Request Plan / Add-On Upgrade
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {TENANT_MODULE_CATALOG.map((mod) => {
              const active = effectiveModules.includes(mod.code);
              return (
                <div
                  key={mod.code}
                  className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-4 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="font-medium text-sm">{mod.name}</div>
                    <div className="text-xs text-light-on-surface-variant mt-0.5">{mod.description}</div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-medium shrink-0 ${
                      active ? 'text-[#137333] dark:text-emerald-400' : 'text-light-on-surface-variant'
                    }`}
                  >
                    {active ? <Check className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    {active ? 'Active' : 'Locked'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={exportAuditCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low"
            >
              <Download className="w-3.5 h-3.5" /> Export Audit CSV
            </button>
          </div>
          <DataTable
            data={scopedAudits}
            columns={auditColumns}
            keyExtractor={(r) => r.id}
            searchPlaceholder="Search action, actor email, or target..."
            searchFilter={(r, q) =>
              r.action.toLowerCase().includes(q) ||
              r.actorEmail.toLowerCase().includes(q) ||
              r.target.toLowerCase().includes(q)
            }
          />
        </div>
      )}

      {/* Quick Invite User Modal */}
      <Modal
        open={inviteOpen}
        title={`Invite User to ${activeTenant.name}`}
        subtitle="New member is immediately added to this tenant's user directory and audit trail"
        onClose={() => setInviteOpen(false)}
        size="md"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!fullName.trim() || !email.trim()) return;
            const ok = await inviteTenantUser({
              tenantId: activeTenant.id,
              fullName: fullName.trim(),
              email: email.trim(),
              role,
              warehouseScope,
            });
            if (ok) {
              notify('User Invited', `${fullName.trim()} (${role}) added to ${activeTenant.name}.`, 'success');
              setFullName('');
              setEmail('');
              setInviteOpen(false);
            }
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Full Name</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Sanya Kapoor"
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Work Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={`operator@${activeTenant.customDomain.replace(/^[^.]+\./, '')}`}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs"
              >
                {TENANT_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Warehouse Scope</label>
              <select
                value={warehouseScope}
                onChange={(e) => setWarehouseScope(e.target.value)}
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs"
              >
                <option value="All Warehouses">All Warehouses</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.name}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setInviteOpen(false)} className="px-3.5 py-2 rounded border border-light-outline-variant text-xs">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium">
              Send Invitation
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmUserAction)}
        title={
          confirmUserAction?.type === 'revoke'
            ? `Revoke Active Sessions for ${confirmUserAction.user.fullName}?`
            : confirmUserAction?.user.status === 'SUSPENDED'
              ? `Restore Access for ${confirmUserAction.user.fullName}?`
              : `Suspend User ${confirmUserAction?.user.fullName ?? ''}?`
        }
        description={
          confirmUserAction?.type === 'revoke'
            ? `This will immediately invalidate all active JWT refresh tokens for ${confirmUserAction.user.email} and force re-authentication.`
            : confirmUserAction?.user.status === 'SUSPENDED'
              ? `Restoring ${confirmUserAction.user.email} will re-enable access to ${activeTenant.name} under role ${confirmUserAction.user.role}.`
              : `Suspending ${confirmUserAction?.user.email ?? ''} will immediately block workspace login and API execution until restored.`
        }
        confirmLabel={
          confirmUserAction?.type === 'revoke'
            ? 'Revoke Sessions'
            : confirmUserAction?.user.status === 'SUSPENDED'
              ? 'Restore User'
              : 'Suspend User'
        }
        variant={confirmUserAction?.user.status === 'SUSPENDED' ? 'primary' : 'danger'}
        loading={confirmingAction}
        onCancel={() => setConfirmUserAction(null)}
        onConfirm={async () => {
          if (!confirmUserAction) return;
          setConfirmingAction(true);
          if (confirmUserAction.type === 'revoke') {
            const ok = await revokeTenantUserSessions(confirmUserAction.user.id);
            if (ok) {
              notify('Sessions Revoked', `Forced re-authentication for ${confirmUserAction.user.email}.`, 'warning');
            }
          } else {
            const ok = await toggleTenantUserStatus(confirmUserAction.user.id);
            if (ok) {
              notify(
                'User Access Updated',
                `${confirmUserAction.user.fullName} marked ${confirmUserAction.user.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED'}.`,
                'info'
              );
            }
          }
          setConfirmingAction(false);
          setConfirmUserAction(null);
        }}
      />
    </div>
  );
};

export const UserInvitePage: React.FC = () => {
  const { activeTenant, warehouses, inviteTenantUser, notify } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<UserRole>('Warehouse Manager');
  const [warehouseScope, setWarehouseScope] = useState('All Warehouses');

  return (
    <div className="space-y-5 max-w-xl">
      <PageHeader
        title="User Invitation & Onboarding"
        subtitle={`Invite a team member directly into ${activeTenant.name} with scoped RBAC and warehouse access`}
        breadcrumbs={[{ label: 'Client Admin', to: '/administration' }, { label: 'Invite User' }]}
      />
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const ok = await inviteTenantUser({
            tenantId: activeTenant.id,
            fullName: fullName.trim(),
            email: email.trim(),
            role,
            warehouseScope,
          });
          if (ok) {
            notify('Invitation Persisted', `Added ${fullName.trim()} (${role}) to ${activeTenant.name}.`, 'success');
            navigate('/administration');
          }
        }}
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-6 space-y-4"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Full Name</label>
          <input
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Work Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Initial Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
            >
              {TENANT_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Warehouse Scope</label>
            <select
              value={warehouseScope}
              onChange={(e) => setWarehouseScope(e.target.value)}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
            >
              <option value="All Warehouses">All Warehouses</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.name}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={() => navigate('/administration')} className="px-4 py-2 rounded border border-light-outline-variant text-xs">
            Cancel
          </button>
          <button type="submit" className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium">
            Send Invitation
          </button>
        </div>
      </form>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Boxes,
  Building2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileSpreadsheet,
  Globe,
  MapPin,
  Plus,
  Shield,
  ShoppingBag,
  Trash2,
  UserPlus,
  Warehouse,
  Webhook,
} from 'lucide-react';
import { ALL_PERMISSIONS, useApp, UserRole } from '../../app/AppContext';
import { wmsApi } from '../../api/services';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  ClientOnboardingProgress,
  onboardingLifecycleStore,
} from '../../services/onboardingLifecycleStore';
import type { BinLocation, TenantModuleKey } from '../../types/domain';

interface WizardStepDef {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  icon: React.ReactNode;
  moduleKey?: TenantModuleKey;
}

const ALL_WIZARD_STEPS: WizardStepDef[] = [
  {
    id: 'company',
    title: 'Company Profile',
    shortTitle: 'Company Profile',
    description: 'Configure your legal entity details, tax identifiers, and primary operations contact.',
    icon: <Building2 className="w-4 h-4" />,
  },
  {
    id: 'locations',
    title: 'Business Locations',
    shortTitle: 'Locations',
    description: 'Register your headquarters, regional distribution hubs, and retail storefronts.',
    icon: <MapPin className="w-4 h-4" />,
  },
  {
    id: 'warehouse',
    title: 'Warehouse Creation',
    shortTitle: 'Warehouses',
    description: 'Provision physical distribution centers in the live WMS topology.',
    icon: <Warehouse className="w-4 h-4" />,
    moduleKey: 'WMS',
  },
  {
    id: 'bins',
    title: 'Zones, Aisles & Bins',
    shortTitle: 'Zones & Bins',
    description: 'Define pickable, cold-storage, bulk reserve, and dock staging bins.',
    icon: <Boxes className="w-4 h-4" />,
    moduleKey: 'WMS',
  },
  {
    id: 'operations',
    title: 'Operational Configuration',
    shortTitle: 'Localization',
    description: 'Set workspace timezone, reporting currency, locale, date formatting, and shift hours.',
    icon: <Globe className="w-4 h-4" />,
  },
  {
    id: 'orders',
    title: 'Order Processing Preferences',
    shortTitle: 'Order Rules',
    description: 'Define DOM auto-allocation, split-shipment behavior, SLA windows, and backorder handling.',
    icon: <ShoppingBag className="w-4 h-4" />,
    moduleKey: 'OMS',
  },
  {
    id: 'inventory',
    title: 'Inventory Settings',
    shortTitle: 'Inventory Rules',
    description: 'Configure FEFO lot enforcement, blind cycle counting, channel safety buffers, and negative stock guards.',
    icon: <Boxes className="w-4 h-4" />,
    moduleKey: 'IMS',
  },
  {
    id: 'users',
    title: 'User Invitations',
    shortTitle: 'Invite Team',
    description: 'Invite warehouse managers, inventory controllers, and finance operators into your tenant.',
    icon: <UserPlus className="w-4 h-4" />,
  },
  {
    id: 'roles',
    title: 'Role & Permission Assignment',
    shortTitle: 'RBAC Policy',
    description: 'Review active role permissions enforced by the Nexus backend JWT authorization layer.',
    icon: <Shield className="w-4 h-4" />,
  },
  {
    id: 'integrations',
    title: 'Integration Configuration',
    shortTitle: 'Integrations',
    description: 'Register outbound webhooks for ERP, storefront, or carrier tracking events.',
    icon: <Webhook className="w-4 h-4" />,
  },
  {
    id: 'import',
    title: 'Master Data Import',
    shortTitle: 'Master Data',
    description: 'Bulk import initial inventory SKUs via CSV or continue to configure data later.',
    icon: <FileSpreadsheet className="w-4 h-4" />,
  },
  {
    id: 'review',
    title: 'Readiness Review & Go-Live',
    shortTitle: 'Go-Live Review',
    description: 'Verify workspace readiness across all configured modules and activate live operations.',
    icon: <ClipboardCheck className="w-4 h-4" />,
  },
];

const TENANT_ROLES: UserRole[] = [
  'Client Tenant Admin',
  'VP Supply Chain',
  'Warehouse Manager',
  'Inventory Controller',
  'Finance & Reconciliation',
];

const SAMPLE_INVENTORY_CSV = `sku,name,warehouse,binLocation,onHand,reorderPoint,unitCost
NX-DEMO-101,Industrial Thermal Scanner,US-EAST-01,A-01-01,120,25,185.00
NX-DEMO-102,RFID Pallet Tag Roll (500ct),US-EAST-01,A-01-02,450,80,42.50`;

export const ClientOnboardingWizardPage: React.FC = () => {
  const {
    activeTenant,
    isModuleEnabled,
    warehouses,
    binLocations,
    tenantUsers,
    webhooks,
    rbacMatrix,
    addBinLocation,
    inviteTenantUser,
    addWebhook,
    bulkImportInventory,
    refreshWorkspaceData,
    notify,
    notifyApiError,
  } = useApp();
  const navigate = useNavigate();

  // Dynamically hide steps for disabled tenant modules
  const visibleSteps = useMemo(
    () => ALL_WIZARD_STEPS.filter((s) => !s.moduleKey || isModuleEnabled(s.moduleKey)),
    [isModuleEnabled]
  );

  const [progress, setProgress] = useState<ClientOnboardingProgress>(() =>
    onboardingLifecycleStore.getClientOnboarding(activeTenant.id || 'default', activeTenant.name)
  );
  const [stepIdx, setStepIdx] = useState<number>(() => {
    const saved = onboardingLifecycleStore.getClientOnboarding(activeTenant.id || 'default', activeTenant.name);
    return Math.min(saved.currentStepIndex, Math.max(0, visibleSteps.length - 1));
  });

  useEffect(() => {
    const loaded = onboardingLifecycleStore.getClientOnboarding(activeTenant.id || 'default', activeTenant.name);
    setProgress(loaded);
    setStepIdx(Math.min(loaded.currentStepIndex, Math.max(0, visibleSteps.length - 1)));
  }, [activeTenant.id, activeTenant.name, visibleSteps.length]);

  // Step 2: New Location form
  const [locName, setLocName] = useState('');
  const [locCity, setLocCity] = useState('');
  const [locType, setLocType] = useState<'HQ' | 'HUB' | 'STORE'>('HUB');

  // Step 3: Live Warehouse Creation form
  const [whCode, setWhCode] = useState('DC-EAST-01');
  const [whName, setWhName] = useState('');
  const [whRegion, setWhRegion] = useState(activeTenant.region || 'us-east-1');
  const [whDocks, setWhDocks] = useState(12);
  const [creatingWh, setCreatingWh] = useState(false);

  // Step 4: Live Bin Creation form
  const [binWh, setBinWh] = useState(warehouses[0]?.name || warehouses[0]?.code || 'US-EAST-01');
  const [binZone, setBinZone] = useState('ZONE-A');
  const [binAisle, setBinAisle] = useState('A-01');
  const [binCode, setBinCode] = useState('A-01-01');
  const [binType, setBinType] = useState<BinLocation['type']>('Pickable');
  const [creatingBin, setCreatingBin] = useState(false);

  // Step 8: Live User Invitation form
  const [invFullName, setInvFullName] = useState('');
  const [invEmail, setInvEmail] = useState('');
  const [invRole, setInvRole] = useState<UserRole>('Warehouse Manager');
  const [invScope, setInvScope] = useState('All Warehouses');
  const [invitingUser, setInvitingUser] = useState(false);

  // Step 10: Live Webhook form
  const [whHookName, setWhHookName] = useState('ERP Order Sync');
  const [whHookEvent, setWhHookEvent] = useState('order.allocated');
  const [whHookUrl, setWhHookUrl] = useState('');
  const [creatingHook, setCreatingHook] = useState(false);

  // Step 11: Master Data CSV Import
  const [csvText, setCsvText] = useState('');
  const [importingCsv, setImportingCsv] = useState(false);
  const [importedCount, setImportedCount] = useState<number | null>(null);

  useEffect(() => {
    if (warehouses.length > 0 && !binWh) {
      setBinWh(warehouses[0].name);
    }
  }, [warehouses, binWh]);

  const activeStep = visibleSteps[stepIdx] ?? visibleSteps[0];
  const completedCount = visibleSteps.filter((s) => progress.completedStepIds.includes(s.id)).length;
  const pctComplete = Math.round((completedCount / Math.max(1, visibleSteps.length)) * 100);

  const persistProgress = (nextProgress: ClientOnboardingProgress, nextIndex = stepIdx) => {
    const saved = onboardingLifecycleStore.saveClientOnboarding({
      ...nextProgress,
      tenantId: activeTenant.id || 'default',
      currentStepIndex: nextIndex,
    });
    setProgress(saved);
    // Keep TenantExtendedConfig synchronized with Operational Configuration & Rules
    onboardingLifecycleStore.saveTenantExtendedConfig({
      ...onboardingLifecycleStore.getTenantExtendedConfig(activeTenant.id || 'default'),
      tenantId: activeTenant.id || 'default',
      locale: saved.operationalConfig.locale,
      timezone: saved.operationalConfig.timezone,
      currency: saved.operationalConfig.currency,
      dateFormat: saved.operationalConfig.dateFormat,
      autoAllocateOrders: saved.orderPreferences.autoAllocate,
      fefoStrictMode: saved.inventorySettings.fefoEnforcement,
      blindCycleCounts: saved.inventorySettings.blindCycleCounts,
    });
    return saved;
  };

  const markCurrentStepDoneAndMove = (delta: 1 | -1) => {
    const nextCompleted = Array.from(new Set([...progress.completedStepIds, activeStep.id]));
    const nextIndex = Math.max(0, Math.min(visibleSteps.length - 1, stepIdx + delta));
    persistProgress(
      {
        ...progress,
        completedStepIds: delta === 1 ? nextCompleted : progress.completedStepIds,
      },
      nextIndex
    );
    setStepIdx(nextIndex);
  };

  const handleSaveAndResumeLater = () => {
    persistProgress(progress, stepIdx);
    notify(
      'Onboarding Progress Saved',
      `Saved at step "${activeStep.title}". You can resume anytime from the Setup Wizard link.`,
      'info'
    );
    navigate('/');
  };

  const handleCompleteOnboarding = () => {
    const allIds = visibleSteps.map((s) => s.id);
    persistProgress(
      {
        ...progress,
        completedStepIds: allIds,
        isCompleted: true,
      },
      visibleSteps.length - 1
    );
    notify(
      'Workspace Go-Live Ready',
      `${activeTenant.name} onboarding is complete. Welcome to your Nexus SCM Control Tower.`,
      'success'
    );
    navigate('/');
  };

  const handleCreateWarehouse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!whCode.trim() || !whName.trim()) return;
    setCreatingWh(true);
    try {
      await wmsApi.createWarehouse({
        code: whCode.trim().toUpperCase(),
        name: whName.trim(),
        region: whRegion.trim() || activeTenant.region,
        dockDoorsTotal: whDocks,
        dockDoorsActive: Math.min(whDocks, 4),
        utilizationPct: 0,
        activeWaves: 0,
        openGrns: 0,
        pickRatePerHr: 0,
        status: 'HEALTHY',
      });
      await refreshWorkspaceData();
      setBinWh(whName.trim());
      setWhName('');
      notify('Warehouse Provisioned', `Created warehouse node ${whCode.trim().toUpperCase()}.`, 'success');
    } catch (err) {
      notifyApiError(err, 'Warehouse Creation Failed');
    } finally {
      setCreatingWh(false);
    }
  };

  const handleCreateBin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!binCode.trim()) return;
    setCreatingBin(true);
    const ok = await addBinLocation({
      warehouse: binWh || warehouses[0]?.name || 'US-EAST-01',
      zone: binZone.trim() || 'ZONE-A',
      aisle: binAisle.trim() || 'A-01',
      bin: binCode.trim().toUpperCase(),
      type: binType,
      capacityPct: 0,
    });
    setCreatingBin(false);
    if (ok) {
      notify('Bin Created', `Bin ${binCode.trim().toUpperCase()} added to ${binWh}.`, 'success');
      setBinCode('');
    }
  };

  const handleInviteUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invFullName.trim() || !invEmail.trim()) return;
    setInvitingUser(true);
    const ok = await inviteTenantUser({
      tenantId: activeTenant.id,
      fullName: invFullName.trim(),
      email: invEmail.trim(),
      role: invRole,
      warehouseScope: invScope,
    });
    setInvitingUser(false);
    if (ok) {
      notify('Team Member Invited', `${invFullName.trim()} (${invRole}) invited to ${activeTenant.name}.`, 'success');
      setInvFullName('');
      setInvEmail('');
    }
  };

  const handleAddWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!whHookName.trim() || !whHookUrl.trim()) return;
    setCreatingHook(true);
    const ok = await addWebhook({
      name: whHookName.trim(),
      event: whHookEvent,
      url: whHookUrl.trim(),
    });
    setCreatingHook(false);
    if (ok) {
      notify('Webhook Registered', `Subscribed ${whHookName.trim()} to ${whHookEvent}.`, 'success');
      setWhHookUrl('');
    }
  };

  const handleImportCsv = async () => {
    const trimmed = csvText.trim();
    if (!trimmed) return;
    const lines = trimmed.split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) {
      notify('Invalid CSV', 'Provide a header row and at least one SKU row.', 'warning');
      return;
    }
    const rows = lines.slice(1).map((line) => {
      const [sku, name, warehouse, binLocation, onHand, reorderPoint, unitCost] = line.split(',').map((s) => s.trim());
      return {
        sku: sku || `SKU-${Date.now()}`,
        name: name || 'Imported Item',
        warehouse: warehouse || warehouses[0]?.name || 'US-EAST-01',
        binLocation: binLocation || 'A-01-01',
        onHand: Number(onHand) || 0,
        reorderPoint: Number(reorderPoint) || 10,
        unitCost: Number(unitCost) || 0,
      };
    });
    setImportingCsv(true);
    const count = await bulkImportInventory(trimmed, rows);
    setImportingCsv(false);
    if (count > 0) {
      setImportedCount(count);
      notify('Master Data Imported', `Imported ${count} inventory SKU records into ${activeTenant.name}.`, 'success');
    }
  };

  return (
    <div className="space-y-5 max-w-6xl">
      <PageHeader
        title={`Workspace Setup Wizard — ${activeTenant.name}`}
        subtitle={`Guided first-login operational configuration tailored to your ${activeTenant.plan} plan (${visibleSteps.length} active steps based on enabled modules)`}
        breadcrumbs={[{ label: 'Control Tower', to: '/' }, { label: 'Guided Onboarding' }]}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveAndResumeLater}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap"
            >
              <Clock className="w-3.5 h-3.5" /> Save Progress &amp; Resume Later
            </button>
          </div>
        }
      />

      {/* Progress Strip */}
      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="font-medium">
            Step <span className="font-mono tabular-nums">{stepIdx + 1}</span> of{' '}
            <span className="font-mono tabular-nums">{visibleSteps.length}</span>:{' '}
            <span className="text-brand-primary dark:text-dark-primary font-semibold">{activeStep.title}</span>
          </div>
          <div className="font-mono text-xs text-light-on-surface-variant tabular-nums">
            {completedCount}/{visibleSteps.length} completed ({pctComplete}%)
          </div>
        </div>
        <div className="h-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
          <div
            className="h-full bg-brand-primary transition-all duration-300"
            style={{ width: `${Math.max(5, pctComplete)}%` }}
          />
        </div>
      </div>

      {/* Main Wizard Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Step Rail */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-3 space-y-1">
          <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-light-on-surface-variant">
            Setup Checklist
          </div>
          {visibleSteps.map((step, idx) => {
            const isCurrent = idx === stepIdx;
            const isDone = progress.completedStepIds.includes(step.id);
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => {
                  persistProgress(progress, idx);
                  setStepIdx(idx);
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-left text-xs transition-colors ${
                  isCurrent
                    ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-semibold'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-5 h-5 rounded-full text-[10px] font-mono flex items-center justify-center shrink-0 ${
                      isDone
                        ? 'bg-[#16A34A] text-white'
                        : isCurrent
                          ? 'bg-brand-primary text-white'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant'
                    }`}
                  >
                    {isDone ? <Check className="w-3 h-3" /> : idx + 1}
                  </span>
                  <span className="truncate">{step.shortTitle}</span>
                </span>
                {step.moduleKey && (
                  <span className="font-mono text-[10px] opacity-65 shrink-0">{step.moduleKey}</span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Active Step Canvas */}
        <section className="lg:col-span-8 xl:col-span-9 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-6 space-y-6">
          <div className="flex items-start justify-between gap-4 border-b border-light-outline-variant dark:border-dark-outline-variant pb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0">
                {activeStep.icon}
              </div>
              <div>
                <h2 className="font-headline text-base font-semibold">{activeStep.title}</h2>
                <p className="text-xs text-light-on-surface-variant mt-0.5">{activeStep.description}</p>
              </div>
            </div>
            {progress.completedStepIds.includes(activeStep.id) && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#137333] dark:text-emerald-400 shrink-0">
                <CheckCircle2 className="w-4 h-4" /> Saved
              </span>
            )}
          </div>

          {/* STEP 1: COMPANY PROFILE */}
          {activeStep.id === 'company' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Legal Entity Name</label>
                <input
                  value={progress.companyProfile.legalName}
                  onChange={(e) =>
                    setProgress({
                      ...progress,
                      companyProfile: { ...progress.companyProfile, legalName: e.target.value },
                    })
                  }
                  placeholder={activeTenant.name}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Tax ID / EIN / VAT Number</label>
                <input
                  value={progress.companyProfile.taxId}
                  onChange={(e) =>
                    setProgress({
                      ...progress,
                      companyProfile: { ...progress.companyProfile, taxId: e.target.value },
                    })
                  }
                  placeholder="US-94-3829104"
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Operations Support Email</label>
                <input
                  type="email"
                  value={progress.companyProfile.supportEmail}
                  onChange={(e) =>
                    setProgress({
                      ...progress,
                      companyProfile: { ...progress.companyProfile, supportEmail: e.target.value },
                    })
                  }
                  placeholder={`ops@${activeTenant.customDomain.replace(/^[^.]+\./, '')}`}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Corporate Headquarters</label>
                <input
                  value={progress.companyProfile.headquarters}
                  onChange={(e) =>
                    setProgress({
                      ...progress,
                      companyProfile: { ...progress.companyProfile, headquarters: e.target.value },
                    })
                  }
                  placeholder="Chicago, IL, United States"
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {/* STEP 2: BUSINESS LOCATIONS */}
          {activeStep.id === 'locations' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                <div className="sm:col-span-5">
                  <label className="block text-xs font-medium mb-1">Location Name</label>
                  <input
                    value={locName}
                    onChange={(e) => setLocName(e.target.value)}
                    placeholder="Midwest Regional Hub"
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium mb-1">City / Country</label>
                  <input
                    value={locCity}
                    onChange={(e) => setLocCity(e.target.value)}
                    placeholder="Columbus, OH"
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1">Type</label>
                  <select
                    value={locType}
                    onChange={(e) => setLocType(e.target.value as 'HQ' | 'HUB' | 'STORE')}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-2 text-xs"
                  >
                    <option value="HQ">HQ</option>
                    <option value="HUB">Hub</option>
                    <option value="STORE">Store</option>
                  </select>
                </div>
                <div className="sm:col-span-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (!locName.trim() || !locCity.trim()) return;
                      setProgress({
                        ...progress,
                        locations: [...progress.locations, { name: locName.trim(), city: locCity.trim(), type: locType }],
                      });
                      setLocName('');
                      setLocCity('');
                    }}
                    aria-label="Add location"
                    className="w-full py-2 rounded-md bg-brand-primary text-white flex items-center justify-center hover:bg-brand-secondary"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant border border-light-outline-variant dark:border-dark-outline-variant rounded-lg">
                {progress.locations.map((loc, idx) => (
                  <div key={`${loc.name}-${idx}`} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-medium">{loc.name}</div>
                      <div className="text-light-on-surface-variant">{loc.city}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[11px] text-brand-primary dark:text-dark-primary font-semibold">
                        {loc.type}
                      </span>
                      {progress.locations.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setProgress({
                              ...progress,
                              locations: progress.locations.filter((_, i) => i !== idx),
                            })
                          }
                          aria-label={`Remove ${loc.name}`}
                          className="text-light-on-surface-variant hover:text-error"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 3: LIVE WAREHOUSE CREATION */}
          {activeStep.id === 'warehouse' && (
            <div className="space-y-5">
              <form onSubmit={handleCreateWarehouse} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                <div>
                  <label className="block text-xs font-medium mb-1">Warehouse Code</label>
                  <input
                    required
                    value={whCode}
                    onChange={(e) => setWhCode(e.target.value)}
                    placeholder="DC-EAST-01"
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Facility Name</label>
                  <input
                    required
                    value={whName}
                    onChange={(e) => setWhName(e.target.value)}
                    placeholder="Newark Fulfillment Center"
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Region</label>
                  <input
                    value={whRegion}
                    onChange={(e) => setWhRegion(e.target.value)}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Total Dock Doors</label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={whDocks}
                    onChange={(e) => setWhDocks(Number(e.target.value) || 1)}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={creatingWh}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" /> {creatingWh ? 'Creating Warehouse...' : 'Create Live Warehouse'}
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                <div className="text-xs font-semibold">Active Warehouses ({warehouses.length})</div>
                {warehouses.length === 0 ? (
                  <p className="text-xs text-light-on-surface-variant">No warehouses provisioned yet. Add your first facility above.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {warehouses.map((w) => (
                      <div key={w.id} className="p-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-medium">{w.name}</div>
                          <div className="font-mono text-[11px] text-light-on-surface-variant">
                            {w.code} · {w.region} · {w.dockDoorsTotal} docks
                          </div>
                        </div>
                        <StatusBadge status={w.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: ZONES, AISLES & BINS */}
          {activeStep.id === 'bins' && (
            <div className="space-y-5">
              <form onSubmit={handleCreateBin} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-4 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                <div>
                  <label className="block text-xs font-medium mb-1">Warehouse</label>
                  <select
                    value={binWh}
                    onChange={(e) => setBinWh(e.target.value)}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-2 text-xs"
                  >
                    {warehouses.length === 0 ? (
                      <option value="US-EAST-01">US-EAST-01</option>
                    ) : (
                      warehouses.map((w) => (
                        <option key={w.id} value={w.name}>
                          {w.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Zone</label>
                  <input
                    value={binZone}
                    onChange={(e) => setBinZone(e.target.value)}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Aisle</label>
                  <input
                    value={binAisle}
                    onChange={(e) => setBinAisle(e.target.value)}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Bin Code</label>
                  <input
                    required
                    value={binCode}
                    onChange={(e) => setBinCode(e.target.value)}
                    placeholder="A-01-04"
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Bin Type</label>
                  <select
                    value={binType}
                    onChange={(e) => setBinType(e.target.value as BinLocation['type'])}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-2 text-xs"
                  >
                    <option value="Pickable">Pickable</option>
                    <option value="Cold Storage">Cold Storage</option>
                    <option value="Bulk Reserve">Bulk Reserve</option>
                    <option value="Staging">Staging</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={creatingBin}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" /> {creatingBin ? 'Adding...' : 'Add Bin'}
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                <div className="text-xs font-semibold">Configured Storage Bins ({binLocations.length})</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {binLocations.slice(0, 9).map((b) => (
                    <div key={b.id} className="p-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs">
                      <div className="font-mono font-semibold">{b.bin}</div>
                      <div className="text-[11px] text-light-on-surface-variant truncate">
                        {b.warehouse} · {b.zone} · {b.type}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: OPERATIONAL CONFIGURATION */}
          {activeStep.id === 'operations' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Primary Timezone</label>
                <select
                  value={progress.operationalConfig.timezone}
                  onChange={(e) =>
                    setProgress({
                      ...progress,
                      operationalConfig: { ...progress.operationalConfig, timezone: e.target.value },
                    })
                  }
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
                >
                  <option value="America/New_York">America/New_York (EST/EDT)</option>
                  <option value="America/Chicago">America/Chicago (CST/CDT)</option>
                  <option value="America/Los_Angeles">America/Los_Angeles (PST/PDT)</option>
                  <option value="Europe/London">Europe/London (GMT/BST)</option>
                  <option value="Europe/Berlin">Europe/Berlin (CET/CEST)</option>
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
                  <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Reporting Currency</label>
                <select
                  value={progress.operationalConfig.currency}
                  onChange={(e) =>
                    setProgress({
                      ...progress,
                      operationalConfig: {
                        ...progress.operationalConfig,
                        currency: e.target.value as ClientOnboardingProgress['operationalConfig']['currency'],
                      },
                    })
                  }
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="INR">INR (₹)</option>
                  <option value="SGD">SGD (S$)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Locale</label>
                <select
                  value={progress.operationalConfig.locale}
                  onChange={(e) =>
                    setProgress({
                      ...progress,
                      operationalConfig: { ...progress.operationalConfig, locale: e.target.value },
                    })
                  }
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
                >
                  <option value="en-US">English (US)</option>
                  <option value="en-GB">English (UK)</option>
                  <option value="en-IN">English (India)</option>
                  <option value="de-DE">German (DE)</option>
                  <option value="ja-JP">Japanese (JP)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Date Format</label>
                <select
                  value={progress.operationalConfig.dateFormat}
                  onChange={(e) =>
                    setProgress({
                      ...progress,
                      operationalConfig: {
                        ...progress.operationalConfig,
                        dateFormat: e.target.value as ClientOnboardingProgress['operationalConfig']['dateFormat'],
                      },
                    })
                  }
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono"
                >
                  <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Standard Warehouse Shift Hours</label>
                <input
                  value={progress.operationalConfig.workingHours}
                  onChange={(e) =>
                    setProgress({
                      ...progress,
                      operationalConfig: { ...progress.operationalConfig, workingHours: e.target.value },
                    })
                  }
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {/* STEP 6: ORDER PROCESSING PREFERENCES */}
          {activeStep.id === 'orders' && (
            <div className="space-y-4">
              <label className="flex items-center justify-between p-3.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
                <div>
                  <div className="text-xs font-semibold">Auto-Allocate Incoming Orders</div>
                  <div className="text-[11px] text-light-on-surface-variant">
                    Automatically run Distributed Order Management (DOM) warehouse allocation upon order ingestion
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={progress.orderPreferences.autoAllocate}
                  onChange={(e) =>
                    setProgress({
                      ...progress,
                      orderPreferences: { ...progress.orderPreferences, autoAllocate: e.target.checked },
                    })
                  }
                  className="rounded text-brand-primary"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
                <div>
                  <div className="text-xs font-semibold">Allow Multi-Warehouse Split Shipments</div>
                  <div className="text-[11px] text-light-on-surface-variant">
                    Split multi-line orders across secondary distribution centers when primary node has partial stock
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={progress.orderPreferences.allowSplitShipment}
                  onChange={(e) =>
                    setProgress({
                      ...progress,
                      orderPreferences: { ...progress.orderPreferences, allowSplitShipment: e.target.checked },
                    })
                  }
                  className="rounded text-brand-primary"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Default Fulfillment SLA (Hours)</label>
                  <input
                    type="number"
                    min={2}
                    max={168}
                    value={progress.orderPreferences.defaultSlaHours}
                    onChange={(e) =>
                      setProgress({
                        ...progress,
                        orderPreferences: {
                          ...progress.orderPreferences,
                          defaultSlaHours: Number(e.target.value) || 24,
                        },
                      })
                    }
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Shortage / Backorder Policy</label>
                  <select
                    value={progress.orderPreferences.backorderPolicy}
                    onChange={(e) =>
                      setProgress({
                        ...progress,
                        orderPreferences: {
                          ...progress.orderPreferences,
                          backorderPolicy: e.target.value as ClientOnboardingProgress['orderPreferences']['backorderPolicy'],
                        },
                      })
                    }
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
                  >
                    <option value="HOLD_EXCEPTION">Hold in Exception Queue for Manual Review</option>
                    <option value="AUTO_SPLIT">Auto-Split &amp; Backorder Shortage Line</option>
                    <option value="CANCEL_SHORTAGE">Cancel Unfulfilled Line Automatically</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 7: INVENTORY SETTINGS */}
          {activeStep.id === 'inventory' && (
            <div className="space-y-4">
              <label className="flex items-center justify-between p-3.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
                <div>
                  <div className="text-xs font-semibold">Strict FEFO (First-Expired, First-Out) Enforcement</div>
                  <div className="text-[11px] text-light-on-surface-variant">
                    Prioritize earliest expiring active lots and block quarantined batches from wave allocation
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={progress.inventorySettings.fefoEnforcement}
                  onChange={(e) =>
                    setProgress({
                      ...progress,
                      inventorySettings: { ...progress.inventorySettings, fefoEnforcement: e.target.checked },
                    })
                  }
                  className="rounded text-brand-primary"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
                <div>
                  <div className="text-xs font-semibold">Blind Cycle Counts</div>
                  <div className="text-[11px] text-light-on-surface-variant">
                    Mask system quantities from floor counters until variance submission is reviewed by a supervisor
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={progress.inventorySettings.blindCycleCounts}
                  onChange={(e) =>
                    setProgress({
                      ...progress,
                      inventorySettings: { ...progress.inventorySettings, blindCycleCounts: e.target.checked },
                    })
                  }
                  className="rounded text-brand-primary"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
                <div>
                  <div className="text-xs font-semibold">Block Negative Available Stock</div>
                  <div className="text-[11px] text-light-on-surface-variant">
                    Reject inventory adjustments or transfers that would drop available stock below zero
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={progress.inventorySettings.negativeStockBlocked}
                  onChange={(e) =>
                    setProgress({
                      ...progress,
                      inventorySettings: { ...progress.inventorySettings, negativeStockBlocked: e.target.checked },
                    })
                  }
                  className="rounded text-brand-primary"
                />
              </label>

              <div className="max-w-xs">
                <label className="block text-xs font-medium mb-1">Default Marketplace Safety Buffer (%)</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={progress.inventorySettings.defaultSafetyBufferPct}
                  onChange={(e) =>
                    setProgress({
                      ...progress,
                      inventorySettings: {
                        ...progress.inventorySettings,
                        defaultSafetyBufferPct: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>
          )}

          {/* STEP 8: USER INVITATIONS */}
          {activeStep.id === 'users' && (
            <div className="space-y-5">
              <form onSubmit={handleInviteUser} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                <div>
                  <label className="block text-xs font-medium mb-1">Full Name</label>
                  <input
                    required
                    value={invFullName}
                    onChange={(e) => setInvFullName(e.target.value)}
                    placeholder="Jordan Patel"
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Work Email</label>
                  <input
                    type="email"
                    required
                    value={invEmail}
                    onChange={(e) => setInvEmail(e.target.value)}
                    placeholder={`ops@${activeTenant.customDomain.replace(/^[^.]+\./, '')}`}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Role</label>
                  <select
                    value={invRole}
                    onChange={(e) => setInvRole(e.target.value as UserRole)}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-2 text-xs"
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
                    value={invScope}
                    onChange={(e) => setInvScope(e.target.value)}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-2 text-xs"
                  >
                    <option value="All Warehouses">All Warehouses</option>
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.name}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={invitingUser}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-50"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> {invitingUser ? 'Sending Invite...' : 'Invite Team Member'}
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                <div className="text-xs font-semibold">Current Tenant Team ({tenantUsers.length})</div>
                <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant border border-light-outline-variant dark:border-dark-outline-variant rounded-lg">
                  {tenantUsers.slice(0, 6).map((u) => (
                    <div key={u.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-medium">{u.fullName}</div>
                        <div className="font-mono text-[11px] text-light-on-surface-variant">{u.email} · {u.role}</div>
                      </div>
                      <StatusBadge status={u.status} />
                    </div>
                  ))}
                  {tenantUsers.length === 0 && (
                    <div className="px-3.5 py-4 text-xs text-light-on-surface-variant">
                      No additional operators invited yet. You can invite teammates above or skip for now.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 9: ROLE & PERMISSION ASSIGNMENT */}
          {activeStep.id === 'roles' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-light-on-surface-variant">
                  Default RBAC permissions are active across {TENANT_ROLES.length} tenant roles.
                </span>
                <Link to="/administration" className="text-brand-primary dark:text-dark-primary font-medium hover:underline">
                  Customize full RBAC matrix →
                </Link>
              </div>
              <div className="overflow-x-auto border border-light-outline-variant dark:border-dark-outline-variant rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold">Permission</th>
                      {TENANT_ROLES.map((r) => (
                        <th key={r} className="px-3 py-2.5 text-center font-semibold whitespace-nowrap">
                          {r.replace('Client Tenant ', '')}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {ALL_PERMISSIONS.slice(0, 7).map((perm) => (
                      <tr key={perm}>
                        <td className="px-3 py-2 font-mono text-[11px]">{perm}</td>
                        {TENANT_ROLES.map((r) => (
                          <td key={r} className="px-3 py-2 text-center">
                            {rbacMatrix[r]?.[perm] ? (
                              <Check className="w-3.5 h-3.5 text-[#16A34A] inline-block" />
                            ) : (
                              <span className="text-light-on-surface-variant/40">—</span>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STEP 10: INTEGRATION CONFIGURATION */}
          {activeStep.id === 'integrations' && (
            <div className="space-y-5">
              <form onSubmit={handleAddWebhook} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                <div>
                  <label className="block text-xs font-medium mb-1">Webhook Label</label>
                  <input
                    required
                    value={whHookName}
                    onChange={(e) => setWhHookName(e.target.value)}
                    placeholder="Shopify Fulfillment Callback"
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Domain Event Topic</label>
                  <select
                    value={whHookEvent}
                    onChange={(e) => setWhHookEvent(e.target.value)}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-2 text-xs font-mono"
                  >
                    <option value="order.allocated">order.allocated</option>
                    <option value="order.shipped">order.shipped</option>
                    <option value="inventory.adjusted">inventory.adjusted</option>
                    <option value="shipment.ndr">shipment.ndr</option>
                    <option value="grn.putaway">grn.putaway</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1">HTTPS Endpoint URL (SSRF-validated)</label>
                  <input
                    type="url"
                    required
                    value={whHookUrl}
                    onChange={(e) => setWhHookUrl(e.target.value)}
                    placeholder="https://erp.yourcompany.com/webhooks/nexus"
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={creatingHook}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-50"
                  >
                    <Webhook className="w-3.5 h-3.5" /> {creatingHook ? 'Registering...' : 'Register Webhook'}
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                <div className="text-xs font-semibold">Registered Webhooks ({webhooks.length})</div>
                {webhooks.length === 0 ? (
                  <p className="text-xs text-light-on-surface-variant">No outbound webhooks configured yet. You can register API keys and webhooks anytime in Events &amp; API Hub.</p>
                ) : (
                  <div className="space-y-2">
                    {webhooks.slice(0, 5).map((h) => (
                      <div key={h.id} className="p-3 rounded border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-medium truncate">{h.name}</div>
                          <div className="font-mono text-[11px] text-light-on-surface-variant truncate">{h.event} → {h.url}</div>
                        </div>
                        <StatusBadge status={h.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 11: MASTER DATA IMPORT */}
          {activeStep.id === 'import' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-light-on-surface-variant">
                  Paste SKU inventory rows in CSV format (`sku,name,warehouse,binLocation,onHand,reorderPoint,unitCost`).
                </span>
                <button
                  type="button"
                  onClick={() => setCsvText(SAMPLE_INVENTORY_CSV)}
                  className="text-xs text-brand-primary dark:text-dark-primary font-medium hover:underline"
                >
                  Load Sample CSV Template
                </button>
              </div>
              <textarea
                rows={6}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={SAMPLE_INVENTORY_CSV}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-3 text-xs font-mono"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                {importedCount !== null ? (
                  <span className="text-xs text-[#137333] dark:text-emerald-400 font-medium">
                    Successfully imported {importedCount} SKU records into IMS.
                  </span>
                ) : (
                  <span className="text-xs text-light-on-surface-variant">Optional — you can also import SKUs and Orders anytime later.</span>
                )}
                <button
                  type="button"
                  disabled={importingCsv || !csvText.trim()}
                  onClick={handleImportCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-40"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> {importingCsv ? 'Importing...' : 'Import Inventory CSV'}
                </button>
              </div>
            </div>
          )}

          {/* STEP 12: READINESS REVIEW */}
          {activeStep.id === 'review' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant">
                  <div className="text-[11px] text-light-on-surface-variant">Enabled Modules</div>
                  <div className="font-headline text-lg font-bold mt-1 tabular-nums">{activeTenant.enabledModules.length}</div>
                </div>
                <div className="p-3.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant">
                  <div className="text-[11px] text-light-on-surface-variant">Active Warehouses</div>
                  <div className="font-headline text-lg font-bold mt-1 tabular-nums">{warehouses.length}</div>
                </div>
                <div className="p-3.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant">
                  <div className="text-[11px] text-light-on-surface-variant">Team Members</div>
                  <div className="font-headline text-lg font-bold mt-1 tabular-nums">{tenantUsers.length}</div>
                </div>
                <div className="p-3.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant">
                  <div className="text-[11px] text-light-on-surface-variant">Webhooks Configured</div>
                  <div className="font-headline text-lg font-bold mt-1 tabular-nums">{webhooks.length}</div>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-2 text-xs">
                <div className="font-semibold">Operational Configuration Summary</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-light-on-surface-variant">
                  <div>Entity: <strong className="text-light-on-surface dark:text-dark-on-surface">{progress.companyProfile.legalName || activeTenant.name}</strong></div>
                  <div>Locale / Timezone: <strong className="font-mono text-light-on-surface dark:text-dark-on-surface">{progress.operationalConfig.locale} · {progress.operationalConfig.timezone}</strong></div>
                  <div>Currency / Date: <strong className="font-mono text-light-on-surface dark:text-dark-on-surface">{progress.operationalConfig.currency} · {progress.operationalConfig.dateFormat}</strong></div>
                  <div>Inventory Policy: <strong className="text-light-on-surface dark:text-dark-on-surface">{progress.inventorySettings.fefoEnforcement ? 'FEFO Strict' : 'FIFO'} · {progress.inventorySettings.blindCycleCounts ? 'Blind Counts' : 'Open Counts'}</strong></div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleCompleteOnboarding}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D]"
                >
                  <CheckCircle2 className="w-4 h-4" /> Complete Setup &amp; Launch Control Tower
                </button>
              </div>
            </div>
          )}

          {/* Footer Navigation Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => markCurrentStepDoneAndMove(-1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low disabled:opacity-40"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Previous Step
            </button>

            <div className="flex items-center gap-2">
              {stepIdx < visibleSteps.length - 1 && (
                <button
                  type="button"
                  onClick={() => markCurrentStepDoneAndMove(1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary"
                >
                  Save &amp; Continue <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

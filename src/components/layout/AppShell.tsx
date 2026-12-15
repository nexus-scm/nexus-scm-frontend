import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  Boxes,
  Briefcase,
  Building2,
  ChevronDown,
  ClipboardList,
  Contrast,
  CreditCard,
  FileSpreadsheet,
  FileText,
  Gauge,
  GitBranch,
  Globe,
  HeartPulse,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRight,
  Radio,
  Receipt,
  RefreshCw,
  Rocket,
  RotateCcw,
  ScanLine,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  Sliders,
  Sparkles,
  Truck,
  User,
  Users,
  Warehouse,
  Webhook,
  X,
} from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { authApi } from '../../api/services';
import { useTheme } from '../../theme/ThemeContext';
import { Modal } from '../common/Modal';
import { ToastContainer } from '../common/ToastContainer';
import { onboardingLifecycleStore } from '../../services/onboardingLifecycleStore';
import type { PermissionKey, TenantModuleKey } from '../../types/domain';
import type { GlobalSearchResult } from '../../types/api';

interface NavEntry {
  to: string;
  label: string;
  icon: React.ReactNode;
  section: string;
  moduleKey?: TenantModuleKey;
  permission?: PermissionKey;
  shortcut?: string;
  exact?: boolean;
}

const CLIENT_NAV_ENTRIES: NavEntry[] = [
  { to: '/', label: 'Control Tower', icon: <LayoutDashboard className="w-[18px] h-[18px]" />, section: 'Operations', shortcut: 'G D', exact: true },
  { to: '/orders', label: 'Orders (OMS)', icon: <ShoppingBag className="w-[18px] h-[18px]" />, section: 'Operations', moduleKey: 'OMS', shortcut: 'G O' },
  { to: '/inventory', label: 'Inventory (IMS)', icon: <Boxes className="w-[18px] h-[18px]" />, section: 'Operations', moduleKey: 'IMS', shortcut: 'G I' },
  { to: '/warehouses', label: 'Warehouses (WMS)', icon: <Warehouse className="w-[18px] h-[18px]" />, section: 'Operations', moduleKey: 'WMS', shortcut: 'G W', exact: true },
  { to: '/warehouses/rf-station', label: 'RF Scan & Pack', icon: <ScanLine className="w-[18px] h-[18px]" />, section: 'Operations', moduleKey: 'WMS', permission: 'WMS.RF.EXECUTE', shortcut: 'G R' },
  { to: '/logistics', label: 'Logistics (TMS)', icon: <Truck className="w-[18px] h-[18px]" />, section: 'Operations', moduleKey: 'TMS', shortcut: 'G L' },
  { to: '/procurement', label: 'Procurement', icon: <FileSpreadsheet className="w-[18px] h-[18px]" />, section: 'Operations', moduleKey: 'PROCUREMENT', shortcut: 'G P' },
  { to: '/suppliers', label: 'Suppliers', icon: <Activity className="w-[18px] h-[18px]" />, section: 'Operations', moduleKey: 'PROCUREMENT' },
  { to: '/catalog', label: 'Catalog (PIM)', icon: <Package className="w-[18px] h-[18px]" />, section: 'Operations', moduleKey: 'PIM' },
  { to: '/customers', label: 'Customers & Stores', icon: <Users className="w-[18px] h-[18px]" />, section: 'Operations', moduleKey: 'OMS', exact: true },
  { to: '/returns', label: 'Returns (RMA)', icon: <RotateCcw className="w-[18px] h-[18px]" />, section: 'Operations', moduleKey: 'RETURNS' },
  { to: '/billing', label: 'Reconciliation & 3PL', icon: <CreditCard className="w-[18px] h-[18px]" />, section: 'Operations', moduleKey: 'BILLING_3PL', exact: true },

  { to: '/analytics', label: 'Analytics & Forecast', icon: <BarChart3 className="w-[18px] h-[18px]" />, section: 'Intelligence & Admin', moduleKey: 'ANALYTICS', exact: true },
  { to: '/analytics/builder', label: 'Dashboard Builder', icon: <LayoutDashboard className="w-[18px] h-[18px]" />, section: 'Intelligence & Admin', moduleKey: 'ANALYTICS' },
  { to: '/copilot', label: 'AI Ops Copilot', icon: <Sparkles className="w-[18px] h-[18px]" />, section: 'Intelligence & Admin', moduleKey: 'AI_COPILOT' },
  { to: '/workflows', label: 'Workflow Automation', icon: <GitBranch className="w-[18px] h-[18px]" />, section: 'Intelligence & Admin', moduleKey: 'WORKFLOWS' },
  { to: '/integrations', label: 'Integration Hub', icon: <Webhook className="w-[18px] h-[18px]" />, section: 'Intelligence & Admin', exact: true },
  { to: '/administration', label: 'User Management & Settings', icon: <Shield className="w-[18px] h-[18px]" />, section: 'Intelligence & Admin', exact: true },
  { to: '/onboarding', label: 'Guided Setup Wizard', icon: <Rocket className="w-[18px] h-[18px]" />, section: 'Intelligence & Admin' },
];

// Dedicated 15-item Platform Super Admin Control Plane Navigation
const SUPER_ADMIN_NAV_ENTRIES: NavEntry[] = [
  { to: '/platform', label: 'Platform Overview', icon: <LayoutDashboard className="w-[18px] h-[18px]" />, section: 'Lifecycle & Tenants', exact: true },
  { to: '/platform/clients', label: 'Client Management', icon: <Briefcase className="w-[18px] h-[18px]" />, section: 'Lifecycle & Tenants' },
  { to: '/platform/onboarding', label: 'Onboarding Requests', icon: <ClipboardList className="w-[18px] h-[18px]" />, section: 'Lifecycle & Tenants' },
  { to: '/platform/tenants', label: 'Tenant Management', icon: <Building2 className="w-[18px] h-[18px]" />, section: 'Lifecycle & Tenants' },
  { to: '/platform/branding', label: 'Tenant Configuration', icon: <Sliders className="w-[18px] h-[18px]" />, section: 'Lifecycle & Tenants' },

  { to: '/platform/subscriptions', label: 'Subscription Management', icon: <CreditCard className="w-[18px] h-[18px]" />, section: 'Commercial & Modules' },
  { to: '/platform/catalogue', label: 'Product & Module Catalogue', icon: <Layers className="w-[18px] h-[18px]" />, section: 'Commercial & Modules' },
  { to: '/platform/modules', label: 'Feature Entitlements', icon: <Package className="w-[18px] h-[18px]" />, section: 'Commercial & Modules' },
  { to: '/platform/billing', label: 'Billing & Invoices', icon: <Receipt className="w-[18px] h-[18px]" />, section: 'Commercial & Modules' },
  { to: '/platform/usage', label: 'Usage & Consumption', icon: <Gauge className="w-[18px] h-[18px]" />, section: 'Commercial & Modules' },

  { to: '/platform/users', label: 'Global User Management', icon: <Users className="w-[18px] h-[18px]" />, section: 'Governance & Platform' },
  { to: '/platform/integrations', label: 'Integrations Management', icon: <Webhook className="w-[18px] h-[18px]" />, section: 'Governance & Platform' },
  { to: '/platform/audit-logs', label: 'Audit Logs', icon: <FileText className="w-[18px] h-[18px]" />, section: 'Governance & Platform' },
  { to: '/platform/health', label: 'System Health', icon: <HeartPulse className="w-[18px] h-[18px]" />, section: 'Governance & Platform' },
  { to: '/platform/settings', label: 'Platform Settings', icon: <Settings className="w-[18px] h-[18px]" />, section: 'Governance & Platform' },
];

interface CommandItem {
  id: string;
  group: string;
  label: string;
  meta: string;
  to: string;
}

export const AppShell: React.FC = () => {
  const {
    workspaces,
    activeWorkspace,
    activeTenant,
    setActiveWorkspace,
    activeRole,
    isSuperAdmin,
    impersonatingTenantId,
    impersonatedBy,
    startImpersonation,
    stopImpersonation,
    isModuleEnabled,
    hasPermission,
    userEmail,
    userFullName,
    warehouseScope,
    signOut,
    refreshWorkspaceData,
    dataLoading,
    inspectorOpen,
    setInspectorOpen,
    sidebarCollapsed,
    setSidebarCollapsed,
    notify,
    notifications,
    orders,
    inventory,
    shipments,
    purchaseOrders,
    domainEvents,
    liveStreamEnabled,
    setLiveStreamEnabled,
    sseConnected,
  } = useApp();
  const { toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const isPlatformPortalMode = isSuperAdmin && !impersonatingTenantId;

  const [menuQuery, setMenuQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdIndex, setCmdIndex] = useState(0);
  const [remoteSearch, setRemoteSearch] = useState<GlobalSearchResult | null>(null);
  const [searchingRemote, setSearchingRemote] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [logoLoadFailed, setLogoLoadFailed] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const lastGKeyRef = useRef<number>(0);

  const extendedTenantConfig = useMemo(
    () => onboardingLifecycleStore.getTenantExtendedConfig(activeTenant.id || 'default'),
    [activeTenant.id, location.pathname]
  );

  const clientOnboarding = useMemo(
    () => onboardingLifecycleStore.getClientOnboarding(activeTenant.id || 'default', activeTenant.name),
    [activeTenant.id, activeTenant.name, location.pathname]
  );

  // Apply dynamic tenant accent color in Client Workspace; restore Nexus default in Platform Portal mode
  useEffect(() => {
    const root = document.documentElement;
    const targetColor = isPlatformPortalMode ? '#1A73E8' : activeTenant.accentColor || '#1A73E8';
    root.style.setProperty('--color-brand-primary', targetColor);
    root.style.setProperty('--color-light-primary', targetColor);
    return () => {
      root.style.setProperty('--color-brand-primary', '#1A73E8');
      root.style.setProperty('--color-light-primary', '#1A73E8');
    };
  }, [isPlatformPortalMode, activeTenant.accentColor]);

  useEffect(() => {
    setLogoLoadFailed(false);
  }, [extendedTenantConfig.logoUrl, activeTenant.id]);

  const pendingApprovals = useMemo(
    () => notifications.filter((n) => n.status === 'PENDING'),
    [notifications]
  );

  const exceptionOrders = useMemo(
    () => orders.filter((o) => o.status === 'EXCEPTION'),
    [orders]
  );

  const ndrShipments = useMemo(
    () => shipments.filter((s) => s.status === 'NDR'),
    [shipments]
  );

  const roleInitials = useMemo(() => {
    const source = userFullName || activeRole;
    const words = source.split(/\s+/).filter(Boolean);
    if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
    return source.slice(0, 2).toUpperCase();
  }, [userFullName, activeRole]);

  // Debounced live global search via GET /search?q=
  useEffect(() => {
    const q = cmdQuery.trim();
    if (!cmdOpen || q.length < 2) {
      setRemoteSearch(null);
      setSearchingRemote(false);
      return;
    }
    let cancelled = false;
    setSearchingRemote(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await authApi.search(q);
        if (!cancelled) setRemoteSearch(res);
      } catch {
        if (!cancelled) setRemoteSearch(null);
      } finally {
        if (!cancelled) setSearchingRemote(false);
      }
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [cmdOpen, cmdQuery]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((o) => {
          if (o) setCmdQuery('');
          setCmdIndex(0);
          return !o;
        });
        return;
      }

      if (e.key === 'Escape') {
        setProfileMenuOpen(false);
        setMobileMenuOpen(false);
        return;
      }

      if (isInput || e.metaKey || e.ctrlKey || e.altKey || isPlatformPortalMode) return;

      const key = e.key.toLowerCase();
      const now = Date.now();
      if (key === 'g') {
        lastGKeyRef.current = now;
        return;
      }
      if (now - lastGKeyRef.current < 800) {
        lastGKeyRef.current = 0;
        if (key === 'd') navigate('/');
        else if (key === 'o') navigate('/orders');
        else if (key === 'i') navigate('/inventory');
        else if (key === 'w') navigate('/warehouses');
        else if (key === 'r') navigate('/warehouses/rf-station');
        else if (key === 'l') navigate('/logistics');
        else if (key === 'p') navigate('/procurement');
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [navigate, isPlatformPortalMode]);

  const allowedNavEntries = useMemo(() => {
    if (isPlatformPortalMode) {
      return SUPER_ADMIN_NAV_ENTRIES;
    }
    return CLIENT_NAV_ENTRIES.filter((entry) => {
      if (entry.moduleKey && !isModuleEnabled(entry.moduleKey)) {
        return false;
      }
      if (entry.permission && !hasPermission(entry.permission)) {
        return false;
      }
      return true;
    });
  }, [isPlatformPortalMode, isModuleEnabled, hasPermission]);

  const filteredNav = useMemo(() => {
    const q = menuQuery.trim().toLowerCase();
    if (!q) return allowedNavEntries;
    return allowedNavEntries.filter((entry) => entry.label.toLowerCase().includes(q));
  }, [menuQuery, allowedNavEntries]);

  const sections = useMemo(() => {
    if (isPlatformPortalMode) {
      return ['Lifecycle & Tenants', 'Commercial & Modules', 'Governance & Platform'];
    }
    return ['Operations', 'Intelligence & Admin'];
  }, [isPlatformPortalMode]);

  const cmdResults = useMemo<CommandItem[]>(() => {
    const q = cmdQuery.trim().toLowerCase();
    const screenItems: CommandItem[] = allowedNavEntries.map((n) => ({
      id: `nav-${n.to}`,
      group: isPlatformPortalMode ? 'Platform Portal' : 'Navigation',
      label: n.label,
      meta: n.shortcut ? `${n.to} · ${n.shortcut}` : n.to,
      to: n.to,
    }));

    if (!q) return screenItems.slice(0, 8);

    const matchedScreens = screenItems.filter(
      (i) => i.label.toLowerCase().includes(q) || i.to.toLowerCase().includes(q)
    );

    if (isPlatformPortalMode) {
      return matchedScreens.slice(0, 12);
    }

    const serverOrders = remoteSearch?.orders ?? [];
    const serverInv = remoteSearch?.inventory ?? [];
    const serverShipments = remoteSearch?.shipments ?? [];
    const serverPos = remoteSearch?.purchaseOrders ?? [];
    const serverGeneric = remoteSearch?.items ?? [];

    const sourceOrders = serverOrders.length > 0
      ? serverOrders
      : orders.filter((o) => o.orderNumber.toLowerCase().includes(q) || o.customer.toLowerCase().includes(q));
    const sourceInv = serverInv.length > 0
      ? serverInv
      : inventory.filter((i) => i.sku.toLowerCase().includes(q) || i.name.toLowerCase().includes(q));
    const sourceShipments = serverShipments.length > 0
      ? serverShipments
      : shipments.filter((s) => s.awb.toLowerCase().includes(q) || s.carrier.toLowerCase().includes(q));
    const sourcePos = serverPos.length > 0
      ? serverPos
      : purchaseOrders.filter((p) => p.poNumber.toLowerCase().includes(q) || p.supplier.toLowerCase().includes(q));

    const matchedOrders: CommandItem[] = sourceOrders.slice(0, 4).map((o) => ({
      id: `ord-${o.id}`,
      group: 'Sales Order',
      label: `${o.orderNumber} — ${o.customer}`,
      meta: `${o.warehouse} · $${(o.totalAmount ?? 0).toLocaleString()} · ${o.status}`,
      to: '/orders',
    }));

    const matchedSkus: CommandItem[] = sourceInv.slice(0, 4).map((i) => ({
      id: `inv-${i.id}`,
      group: 'Inventory SKU',
      label: `${i.sku} — ${i.name}`,
      meta: `${i.warehouse} · ${i.available} avail`,
      to: '/inventory',
    }));

    const matchedShipments: CommandItem[] = sourceShipments.slice(0, 3).map((s) => ({
      id: `shp-${s.id}`,
      group: 'Shipment AWB',
      label: `${s.awb} (${s.carrier})`,
      meta: `${s.orderNumber} · ${s.status}`,
      to: '/logistics',
    }));

    const matchedPos: CommandItem[] = sourcePos.slice(0, 3).map((p) => ({
      id: `po-${p.id}`,
      group: 'Purchase Order',
      label: `${p.poNumber} — ${p.supplier}`,
      meta: `$${(p.totalAmount ?? 0).toLocaleString()} · ${p.status}`,
      to: '/procurement',
    }));

    const matchedGeneric: CommandItem[] = serverGeneric.slice(0, 4).map((g) => ({
      id: `srv-${g.type}-${g.id}`,
      group: g.type,
      label: g.title,
      meta: g.subtitle || g.route || '',
      to: g.route || '/',
    }));

    return [
      ...matchedGeneric,
      ...matchedOrders,
      ...matchedSkus,
      ...matchedShipments,
      ...matchedPos,
      ...matchedScreens,
    ].slice(0, 12);
  }, [cmdQuery, remoteSearch, orders, inventory, shipments, purchaseOrders, allowedNavEntries, isPlatformPortalMode]);

  const executeCmd = (item: CommandItem) => {
    setCmdOpen(false);
    setCmdQuery('');
    setCmdIndex(0);
    navigate(item.to);
  };

  const renderSidebarContent = (isMobile = false) => {
    const showTenantLogo = !isPlatformPortalMode && Boolean(extendedTenantConfig.logoUrl) && !logoLoadFailed;
    const brandTitle = isPlatformPortalMode ? 'Nexus Control Plane' : activeTenant.portalName || activeTenant.name;
    const brandSubtitle = isPlatformPortalMode
      ? 'Platform Super Admin'
      : `${activeTenant.plan} · ${extendedTenantConfig.currency}`;

    return (
      <div className="flex flex-col h-full">
        <div className="h-14 px-4 flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {showTenantLogo ? (
              <img
                src={extendedTenantConfig.logoUrl}
                alt={brandTitle}
                onError={() => setLogoLoadFailed(true)}
                className="w-8 h-8 rounded object-contain border border-light-outline-variant dark:border-dark-outline-variant bg-white shrink-0"
              />
            ) : (
              <div
                className="w-8 h-8 rounded flex items-center justify-center font-headline text-xs font-bold text-white shrink-0"
                style={{ backgroundColor: isPlatformPortalMode ? '#1A73E8' : activeTenant.accentColor }}
              >
                {isPlatformPortalMode ? 'NX' : (activeTenant.portalName || activeTenant.code).slice(0, 2).toUpperCase()}
              </div>
            )}
            {(!sidebarCollapsed || isMobile) && (
              <div className="min-w-0">
                <div className="font-headline text-[14px] font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface whitespace-nowrap truncate">
                  {brandTitle}
                </div>
                <div className="font-mono text-[10px] text-light-on-surface-variant truncate">
                  {brandSubtitle}
                </div>
              </div>
            )}
          </div>
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="p-1.5 text-light-on-surface-variant"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              aria-label="Toggle sidebar"
              className="p-1.5 rounded hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          )}
        </div>

        {(!sidebarCollapsed || isMobile) && (
          <div className="p-3 flex flex-col gap-2 border-b border-light-outline-variant dark:border-dark-outline-variant shrink-0">
            {isPlatformPortalMode ? (
              <select
                aria-label="Impersonate tenant workspace"
                value=""
                onChange={async (e) => {
                  const targetTenantId = e.target.value;
                  if (!targetTenantId) return;
                  const ok = await startImpersonation(targetTenantId);
                  if (ok) navigate('/');
                }}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-2.5 py-1.5 text-xs font-medium text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="">Platform Control Plane (Enter Tenant...)</option>
                {workspaces.map((w) => (
                  <option key={w.id} value={w.id}>
                    Inspect: {w.name}
                  </option>
                ))}
              </select>
            ) : (
              <select
                aria-label="Workspace switcher"
                value={activeWorkspace.id}
                onChange={(e) => {
                  const found = workspaces.find((w) => w.id === e.target.value);
                  if (found) {
                    setActiveWorkspace(found);
                    notify('Workspace Switched', `Active tenant context: ${found.name}`, 'info');
                  }
                }}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-2.5 py-1.5 text-xs font-medium text-light-on-surface dark:text-dark-on-surface"
              >
                {workspaces.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            )}
            <input
              type="search"
              value={menuQuery}
              onChange={(e) => setMenuQuery(e.target.value)}
              placeholder={isPlatformPortalMode ? 'Filter platform screens...' : 'Filter modules...'}
              className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1.5 text-xs text-light-on-surface dark:text-dark-on-surface"
            />
          </div>
        )}

        <nav aria-label="Primary" className="flex-1 px-2.5 py-3 space-y-4 overflow-y-auto">
          {sections.map((sec) => {
            const items = filteredNav.filter((n) => n.section === sec);
            if (items.length === 0) return null;
            return (
              <div key={sec} className="space-y-0.5">
                {(!sidebarCollapsed || isMobile) && (
                  <div className="px-3 pb-1 text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {sec}
                  </div>
                )}
                {items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={Boolean(item.exact)}
                    onClick={() => isMobile && setMobileMenuOpen(false)}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      `flex items-center justify-between gap-2 px-3 py-2 rounded-md text-[13px] font-medium whitespace-nowrap ${
                        isActive
                          ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface'
                      }`
                    }
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="shrink-0">{item.icon}</span>
                      {(!sidebarCollapsed || isMobile) && <span className="truncate">{item.label}</span>}
                    </span>
                    {(!sidebarCollapsed || isMobile) && item.shortcut && (
                      <span className="font-mono text-[10px] opacity-55 hidden xl:inline">{item.shortcut}</span>
                    )}
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>

        {/* Bottom Public Portal Link */}
        {(!sidebarCollapsed || isMobile) && (
          <div className="p-3 border-t border-light-outline-variant dark:border-dark-outline-variant shrink-0">
            <button
              type="button"
              onClick={() => navigate('/welcome')}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-xs text-light-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Public Product Portal</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      {/* Desktop Left Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:shrink-0 sticky top-0 h-screen bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-r border-light-outline-variant dark:border-dark-outline-variant ${
          sidebarCollapsed ? 'lg:w-16' : 'lg:w-64'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile / Tablet Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden bg-black/50"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <aside className="w-72 max-w-[85vw] bg-light-surface-container-lowest dark:bg-dark-surface-container-low h-full border-r border-light-outline-variant dark:border-dark-outline-variant">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky 56px Top Utility Bar */}
        <header className="h-14 sticky top-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant"
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="relative flex items-center w-full max-w-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface pl-9 pr-12 py-1.5 text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant text-left hover:border-brand-primary"
            >
              <Search className="w-4 h-4 absolute left-3 shrink-0" />
              <span className="truncate">
                {isPlatformPortalMode
                  ? 'Jump to platform modules, tenants, billing, or health...'
                  : 'Search orders, SKUs, AWBs, POs, or jump...'}
              </span>
              <span className="font-mono text-[11px] absolute right-3">⌘K</span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              aria-label={`Notifications (${pendingApprovals.length} pending)`}
              title={`Approvals & Alerts (${pendingApprovals.length} pending)`}
              className="relative w-9 h-9 rounded-md border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
            >
              <Bell className="w-4 h-4" />
              {pendingApprovals.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-error text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {pendingApprovals.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark theme"
              title="Toggle Theme"
              className="w-9 h-9 rounded-md border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
            >
              <Contrast className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setInspectorOpen(!inspectorOpen)}
              aria-label="Toggle live context inspector"
              title="Live Context & Event Stream"
              className={`w-9 h-9 rounded-md border flex items-center justify-center ${
                inspectorOpen
                  ? 'border-brand-primary bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container'
                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
              }`}
            >
              <PanelRight className="w-4 h-4" />
            </button>

            {/* User Profile Dropdown */}
            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((o) => !o)}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container whitespace-nowrap shrink-0"
              >
                <div className="w-7 h-7 rounded bg-brand-primary text-white flex items-center justify-center text-xs font-semibold">
                  {roleInitials}
                </div>
                <span className="hidden md:inline text-xs font-medium max-w-[140px] truncate">{activeRole}</span>
                <ChevronDown className="w-3.5 h-3.5 text-light-on-surface-variant" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-xl p-2 z-50">
                  <div className="px-3 py-2 border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <div className="text-xs font-semibold truncate">{userFullName || activeRole}</div>
                    <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {userEmail}
                    </div>
                    <div className="text-[10px] font-mono text-brand-primary dark:text-dark-primary mt-0.5 truncate">
                      {activeRole} · {warehouseScope}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate('/profile');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded text-xs hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high text-left mt-1"
                  >
                    <User className="w-3.5 h-3.5" />
                    Profile &amp; Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate('/workspaces');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded text-xs hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high text-left"
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    Workspaces
                  </button>
                  {!isPlatformPortalMode && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        navigate('/onboarding');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded text-xs hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high text-left"
                    >
                      <Rocket className="w-3.5 h-3.5" />
                      Guided Setup Wizard
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={dataLoading}
                    onClick={async () => {
                      setProfileMenuOpen(false);
                      await refreshWorkspaceData();
                      notify('Workspace Refreshed', 'Synchronized latest live data from Nexus SCM API.', 'info');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded text-xs hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high text-left disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${dataLoading ? 'animate-spin' : ''}`} />
                    Refresh Live Data
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setProfileMenuOpen(false);
                      await signOut();
                      navigate('/login');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded text-xs text-error hover:bg-error-container/50 text-left"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Super Admin Impersonation Bar */}
        {impersonatingTenantId && (
          <div className="bg-[#FEF7E0] dark:bg-amber-950/70 border-b border-amber-500/40 px-4 lg:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9A5500] dark:text-amber-200">
            <div className="flex items-center gap-2 min-w-0">
              <Shield className="w-4 h-4 shrink-0" />
              <span className="truncate">
                <strong>Super Admin Impersonation{impersonatedBy ? ` (${impersonatedBy})` : ''}:</strong> Viewing{' '}
                <strong>{activeTenant.name}</strong> ({activeTenant.plan} · {activeTenant.enabledModules.length} modules) as Client Tenant Admin.
              </span>
            </div>
            <button
              type="button"
              onClick={async () => {
                const ok = await stopImpersonation();
                if (ok) navigate('/platform/tenants');
              }}
              className="px-3 py-1 rounded bg-amber-600 text-white font-medium hover:bg-amber-700 whitespace-nowrap shrink-0"
            >
              Exit to Platform Super Admin
            </button>
          </div>
        )}

        {/* Resume Client Onboarding Prompt Bar (only in Client Workspace when incomplete & not on /onboarding) */}
        {!isPlatformPortalMode &&
          !clientOnboarding.isCompleted &&
          location.pathname === '/' &&
          clientOnboarding.completedStepIds.length > 0 && (
            <div className="bg-light-primary-container/60 dark:bg-dark-primary-container/40 border-b border-brand-primary/20 px-4 lg:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <Rocket className="w-3.5 h-3.5 text-brand-primary dark:text-dark-primary shrink-0" />
                <span>
                  Workspace onboarding in progress ({clientOnboarding.completedStepIds.length} steps saved for{' '}
                  <strong>{activeTenant.name}</strong>).
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigate('/onboarding')}
                className="px-3 py-1 rounded bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary whitespace-nowrap"
              >
                Resume Setup Wizard
              </button>
            </div>
          )}

        {/* Body + Optional 320px Right Context Inspector */}
        <div className="flex-1 flex min-w-0">
          <main className="flex-1 min-w-0 p-4 sm:p-5 lg:p-6 overflow-x-hidden">
            {activeTenant.status === 'SUSPENDED' &&
            !isSuperAdmin &&
            location.pathname !== '/workspaces' &&
            location.pathname !== '/profile' ? (
              <div className="max-w-lg mx-auto mt-12 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-error/40 rounded-xl p-6 space-y-4">
                <div className="font-headline text-base font-semibold text-error">
                  Tenant Workspace Suspended — {activeTenant.name}
                </div>
                <p className="text-xs text-light-on-surface-variant leading-relaxed">
                  Operational access for <span className="font-mono">{activeTenant.customDomain}</span> is currently suspended by the SaaS platform administrator (billing grace period or compliance hold). Contact your Platform Super Admin to reactivate this tenant.
                </p>
                <div className="flex flex-wrap gap-2">
                  {impersonatingTenantId && (
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await stopImpersonation();
                        if (ok) navigate('/platform/tenants');
                      }}
                      className="px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium"
                    >
                      Exit Impersonation
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await signOut();
                      navigate('/login');
                    }}
                    className="px-3.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <Outlet />
            )}
          </main>

          {inspectorOpen && (
            <>
              <div
                className="fixed inset-0 z-40 bg-black/40 xl:hidden"
                onClick={() => setInspectorOpen(false)}
              />
              <aside className="fixed right-0 top-14 bottom-0 z-50 w-80 max-w-[92vw] overflow-y-auto xl:sticky xl:top-14 xl:h-[calc(100vh-3.5rem)] xl:z-auto xl:flex xl:w-80 xl:flex-col xl:shrink-0 border-l border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 space-y-5 shadow-2xl xl:shadow-none">
                <div className="flex items-center justify-between pb-2 border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <h3 className="font-headline text-sm font-semibold">Live Ops Inspector</h3>
                  <button
                    type="button"
                    onClick={() => setInspectorOpen(false)}
                    className="text-xs text-light-on-surface-variant hover:text-light-on-surface"
                  >
                    Close
                  </button>
                </div>

                {/* Live Server-Sent Events Stream */}
                <div className="p-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Radio className={`w-3.5 h-3.5 ${sseConnected ? 'text-[#16A34A]' : 'text-light-on-surface-variant'}`} />
                      Live SSE Event Stream
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = !liveStreamEnabled;
                        setLiveStreamEnabled(next);
                        notify(
                          next ? 'Live SSE Stream Enabled' : 'Live SSE Stream Paused',
                          next
                            ? 'Subscribed to /events/stream for real-time domain events.'
                            : 'Disconnected live EventSource stream.',
                          'info'
                        );
                      }}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap ${
                        liveStreamEnabled
                          ? 'bg-[#16A34A] text-white'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low'
                      }`}
                    >
                      {liveStreamEnabled ? (sseConnected ? 'Connected' : 'Connecting...') : 'Paused'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-light-on-surface-variant">
                    <span>{sseConnected ? 'Receiving real-time backend events' : liveStreamEnabled ? 'Reconnecting to /events/stream' : 'Stream paused'}</span>
                    <button
                      type="button"
                      onClick={() => refreshWorkspaceData()}
                      className="text-brand-primary dark:text-dark-primary font-medium hover:underline whitespace-nowrap"
                    >
                      Sync Now
                    </button>
                  </div>
                </div>

                {/* Live Operational Exceptions */}
                <div className="space-y-2 text-xs">
                  <div className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                    Active Exceptions ({exceptionOrders.length + ndrShipments.length})
                  </div>
                  {exceptionOrders.length === 0 && ndrShipments.length === 0 ? (
                    <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      No active order or carrier exceptions.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {exceptionOrders.map((o) => (
                        <div
                          key={o.id}
                          className="p-2.5 rounded-md border border-amber-500/30 bg-[#FEF7E0] dark:bg-amber-950/35 space-y-1"
                        >
                          <div className="font-mono font-semibold text-[#9A5500] dark:text-amber-300">
                            {o.orderNumber} · {o.warehouse}
                          </div>
                          <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
                            {o.exceptionReason}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setInspectorOpen(false);
                              navigate('/orders');
                            }}
                            className="text-brand-primary dark:text-dark-primary font-medium hover:underline"
                          >
                            Resolve in OMS →
                          </button>
                        </div>
                      ))}
                      {ndrShipments.map((s) => (
                        <div
                          key={s.id}
                          className="p-2.5 rounded-md border border-rose-500/30 bg-[#FCE8E6] dark:bg-rose-950/35 space-y-1"
                        >
                          <div className="font-mono font-semibold text-[#B91C1C] dark:text-rose-300">
                            NDR · {s.awb}
                          </div>
                          <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
                            {s.carrier} — {s.destination} ({s.attempts} attempts)
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setInspectorOpen(false);
                              navigate('/logistics');
                            }}
                            className="text-brand-primary dark:text-dark-primary font-medium hover:underline"
                          >
                            Open NDR Desk →
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Pending Approvals */}
                <div className="space-y-2 text-xs pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Pending Approvals ({pendingApprovals.length})</span>
                    <button
                      type="button"
                      onClick={() => {
                        setInspectorOpen(false);
                        navigate('/notifications');
                      }}
                      className="text-brand-primary dark:text-dark-primary font-medium hover:underline"
                    >
                      Open all
                    </button>
                  </div>
                  {pendingApprovals.length === 0 ? (
                    <p className="text-light-on-surface-variant">All approvals cleared.</p>
                  ) : (
                    <ul className="space-y-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {pendingApprovals.slice(0, 4).map((item) => (
                        <li key={item.id} className="leading-snug">
                          {item.title}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Recent Kafka Event Outbox */}
                <div className="space-y-2 text-xs pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Recent Domain Events</span>
                    <button
                      type="button"
                      onClick={() => {
                        setInspectorOpen(false);
                        navigate(isPlatformPortalMode ? '/platform/integrations' : '/integrations');
                      }}
                      className="text-brand-primary dark:text-dark-primary font-medium hover:underline"
                    >
                      Event Hub
                    </button>
                  </div>
                  <div className="space-y-2">
                    {domainEvents.slice(0, 5).map((ev) => (
                      <div
                        key={ev.id}
                        className="pb-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 last:border-none"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-medium text-brand-primary dark:text-dark-primary truncate">
                            {ev.eventType}
                          </span>
                          <span className="font-mono text-[10px] text-light-on-surface-variant shrink-0 tabular-nums">
                            {ev.timestamp}
                          </span>
                        </div>
                        <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 leading-snug">
                          {ev.summary}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </aside>
            </>
          )}
        </div>
      </div>

      {/* Universal Command Palette (Cmd+K) */}
      <Modal
        open={cmdOpen}
        title="Universal Command & Entity Search"
        subtitle={
          isPlatformPortalMode
            ? 'Jump directly to any Platform Super Admin control plane module'
            : 'Search live orders, SKUs, AWBs, purchase orders, or jump directly to any module'
        }
        onClose={() => {
          setCmdOpen(false);
          setCmdQuery('');
          setCmdIndex(0);
        }}
        size="md"
      >
        <div className="space-y-3">
          <input
            autoFocus
            type="search"
            value={cmdQuery}
            onChange={(e) => {
              setCmdQuery(e.target.value);
              setCmdIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setCmdIndex((i) => Math.min(Math.max(0, cmdResults.length - 1), i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setCmdIndex((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && cmdResults[cmdIndex]) {
                e.preventDefault();
                executeCmd(cmdResults[cmdIndex]);
              }
            }}
            placeholder={
              isPlatformPortalMode
                ? 'Try Onboarding, Subscriptions, Audit Logs, Health...'
                : 'Try ORD-2026-88414, NX-MED-900, FX-8829, or Warehouses...'
            }
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm focus:outline-none focus:border-brand-primary"
          />
          <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant max-h-80 overflow-y-auto">
            {searchingRemote && cmdResults.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-light-on-surface-variant">
                Searching Nexus SCM backend...
              </div>
            ) : cmdResults.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-light-on-surface-variant">
                No matching records or modules for &ldquo;{cmdQuery}&rdquo;.
              </div>
            ) : (
              cmdResults.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => executeCmd(item)}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left rounded text-sm ${
                    idx === cmdIndex
                      ? 'bg-light-primary-container/60 dark:bg-dark-primary-container/50'
                      : 'hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {item.group}
                    </div>
                    <div className="font-medium text-xs sm:text-[13px] truncate">{item.label}</div>
                  </div>
                  <span className="font-mono text-[11px] text-light-on-surface-variant shrink-0">{item.meta}</span>
                </button>
              ))
            )}
          </div>
        </div>
      </Modal>

      <ToastContainer />
    </div>
  );
};

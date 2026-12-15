import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  Boxes,
  Building2,
  CheckSquare,
  ChevronDown,
  Contrast,
  CreditCard,
  FileSpreadsheet,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRight,
  RotateCcw,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Truck,
  User,
  Users,
  Warehouse,
  Webhook,
  X,
} from 'lucide-react';
import { useApp, UserRole } from '../../app/AppContext';
import { useTheme } from '../../theme/ThemeContext';
import { Modal } from '../common/Modal';
import { ToastContainer } from '../common/ToastContainer';

interface NavEntry {
  to: string;
  label: string;
  icon: React.ReactNode;
  section: 'Operations' | 'Intelligence & Admin' | 'Platform Super Admin';
}

const NAV_ENTRIES: NavEntry[] = [
  { to: '/', label: 'Dashboard', icon: <LayoutDashboard className="w-[18px] h-[18px]" />, section: 'Operations' },
  { to: '/orders', label: 'Orders (OMS)', icon: <ShoppingBag className="w-[18px] h-[18px]" />, section: 'Operations' },
  { to: '/inventory', label: 'Inventory (IMS)', icon: <Boxes className="w-[18px] h-[18px]" />, section: 'Operations' },
  { to: '/warehouses', label: 'Warehouses (WMS)', icon: <Warehouse className="w-[18px] h-[18px]" />, section: 'Operations' },
  { to: '/logistics', label: 'Logistics (TMS)', icon: <Truck className="w-[18px] h-[18px]" />, section: 'Operations' },
  { to: '/procurement', label: 'Procurement', icon: <FileSpreadsheet className="w-[18px] h-[18px]" />, section: 'Operations' },
  { to: '/suppliers', label: 'Suppliers', icon: <Activity className="w-[18px] h-[18px]" />, section: 'Operations' },
  { to: '/catalog', label: 'Catalog (PIM)', icon: <Package className="w-[18px] h-[18px]" />, section: 'Operations' },
  { to: '/customers', label: 'Customers & Portals', icon: <Users className="w-[18px] h-[18px]" />, section: 'Operations' },
  { to: '/returns', label: 'Returns', icon: <RotateCcw className="w-[18px] h-[18px]" />, section: 'Operations' },
  { to: '/billing', label: 'Billing & Reco', icon: <CreditCard className="w-[18px] h-[18px]" />, section: 'Operations' },

  { to: '/analytics', label: 'Analytics & Forecast', icon: <BarChart3 className="w-[18px] h-[18px]" />, section: 'Intelligence & Admin' },
  { to: '/analytics/builder', label: 'Dashboard Builder', icon: <LayoutDashboard className="w-[18px] h-[18px]" />, section: 'Intelligence & Admin' },
  { to: '/copilot', label: 'AI Copilot', icon: <Sparkles className="w-[18px] h-[18px]" />, section: 'Intelligence & Admin' },
  { to: '/workflows', label: 'Workflow Engine', icon: <GitBranch className="w-[18px] h-[18px]" />, section: 'Intelligence & Admin' },
  { to: '/integrations', label: 'Integration Hub', icon: <Webhook className="w-[18px] h-[18px]" />, section: 'Intelligence & Admin' },
  { to: '/administration', label: 'Admin & RBAC', icon: <Shield className="w-[18px] h-[18px]" />, section: 'Intelligence & Admin' },

  { to: '/platform', label: 'Super Admin Overview', icon: <Building2 className="w-[18px] h-[18px]" />, section: 'Platform Super Admin' },
  { to: '/platform/tenants', label: 'Tenant Management', icon: <Building2 className="w-[18px] h-[18px]" />, section: 'Platform Super Admin' },
  { to: '/platform/branding', label: 'Tenant Branding', icon: <Settings className="w-[18px] h-[18px]" />, section: 'Platform Super Admin' },
  { to: '/platform/modules', label: 'Modules & Features', icon: <Package className="w-[18px] h-[18px]" />, section: 'Platform Super Admin' },
  { to: '/platform/subscriptions', label: 'Subscriptions', icon: <CreditCard className="w-[18px] h-[18px]" />, section: 'Platform Super Admin' },
];

const ROLES: UserRole[] = [
  'VP Supply Chain',
  'Platform Super Admin',
  'Warehouse Manager',
  'Inventory Controller',
  'Finance & Reconciliation',
];

export const AppShell: React.FC = () => {
  const {
    workspaces,
    activeWorkspace,
    setActiveWorkspace,
    activeRole,
    setActiveRole,
    userEmail,
    signOut,
    inspectorOpen,
    setInspectorOpen,
    sidebarCollapsed,
    setSidebarCollapsed,
    notify,
    notifications,
  } = useApp();
  const { toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [menuQuery, setMenuQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  const pendingApprovals = useMemo(
    () => notifications.filter((n) => n.status === 'PENDING'),
    [notifications]
  );

  const roleInitials = useMemo(() => {
    const words = activeRole.split(/\s+/).filter(Boolean);
    if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
    return activeRole.slice(0, 2).toUpperCase();
  }, [activeRole]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((o) => {
          if (o) setCmdQuery('');
          return !o;
        });
      } else if (e.key === 'Escape') {
        setProfileMenuOpen(false);
        setMobileMenuOpen(false);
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
  }, []);

  const filteredNav = useMemo(() => {
    const q = menuQuery.trim().toLowerCase();
    return NAV_ENTRIES.filter((entry) => {
      if (activeRole === 'Warehouse Manager' && entry.section === 'Platform Super Admin') return false;
      if (activeRole === 'Inventory Controller' && entry.section === 'Platform Super Admin') return false;
      if (!q) return true;
      return entry.label.toLowerCase().includes(q);
    });
  }, [menuQuery, activeRole]);

  const sections: Array<NavEntry['section']> = ['Operations', 'Intelligence & Admin', 'Platform Super Admin'];

  const cmdResults = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return NAV_ENTRIES.slice(0, 8);
    return NAV_ENTRIES.filter((n) => n.label.toLowerCase().includes(q) || n.to.toLowerCase().includes(q));
  }, [cmdQuery]);

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      <div className="h-14 px-4 flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 rounded flex items-center justify-center font-headline text-sm font-bold text-white shrink-0"
            style={{ backgroundColor: activeWorkspace.accentColor }}
          >
            NX
          </div>
          {(!sidebarCollapsed || isMobile) && (
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-sm font-semibold text-light-on-surface dark:text-dark-on-surface leading-none truncate">
                Nexus SCM
              </span>
              <span className="text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 truncate">
                Enterprise Cloud
              </span>
            </div>
          )}
        </div>
        {isMobile ? (
          <button type="button" onClick={() => setMobileMenuOpen(false)} className="p-1 text-light-on-surface-variant">
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            aria-label="Toggle sidebar"
            className="p-1 rounded hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        )}
      </div>

      {(!sidebarCollapsed || isMobile) && (
        <div className="p-3 flex flex-col gap-2 border-b border-light-outline-variant dark:border-dark-outline-variant shrink-0">
          <select
            aria-label="Workspace switcher"
            value={activeWorkspace.id}
            onChange={(e) => {
              const found = workspaces.find((w) => w.id === e.target.value);
              if (found) {
                setActiveWorkspace(found);
                notify('Workspace Switched', `Active tenant context: ${found.name}`, 'info', true);
              }
            }}
            className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-2.5 py-1.5 text-xs font-medium text-light-on-surface dark:text-dark-on-surface"
          >
            {workspaces.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
          <input
            type="search"
            value={menuQuery}
            onChange={(e) => setMenuQuery(e.target.value)}
            placeholder="Filter menu..."
            className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1 text-xs text-light-on-surface dark:text-dark-on-surface"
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
                <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {sec}
                </div>
              )}
              {items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/' || item.to === '/analytics' || item.to === '/warehouses' || item.to === '/billing' || item.to === '/platform' || item.to === '/customers' || item.to === '/integrations' || item.to === '/administration'}
                  onClick={() => isMobile && setMobileMenuOpen(false)}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-1.5 rounded text-[13px] font-medium transition-colors duration-100 ${
                      isActive
                        ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                    }`
                  }
                >
                  <span className="shrink-0">{item.icon}</span>
                  {(!sidebarCollapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </NavLink>
              ))}
            </div>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      {/* Desktop Left Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:shrink-0 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-r border-light-outline-variant dark:border-dark-outline-variant transition-all duration-150 ${
          sidebarCollapsed ? 'lg:w-16' : 'lg:w-60'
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
          <aside className="w-64 bg-light-surface-container-lowest dark:bg-dark-surface-container-low h-full border-r border-light-outline-variant dark:border-dark-outline-variant">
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
              className="lg:hidden p-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant"
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="relative flex items-center w-full max-w-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container pl-9 pr-12 py-1.5 text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant text-left hover:border-brand-primary transition-colors"
            >
              <Search className="w-4 h-4 absolute left-3" />
              <span className="truncate">Universal search or ask AI Copilot...</span>
              <span className="font-mono text-[11px] absolute right-3">⌘K</span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/copilot')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container text-xs font-medium"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">AI Copilot</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/notifications')}
              title={`Notifications & Approvals (${pendingApprovals.length} pending)`}
              className="relative w-9 h-9 rounded border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
            >
              <Bell className="w-4 h-4" />
              {pendingApprovals.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-error text-white text-[10px] font-bold flex items-center justify-center">
                  {pendingApprovals.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('/notifications')}
              title="Tasks & Approvals"
              className="hidden md:flex w-9 h-9 rounded border border-light-outline-variant dark:border-dark-outline-variant items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
            >
              <CheckSquare className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs font-medium"
            >
              <Contrast className="w-4 h-4" />
              <span className="hidden xl:inline">Theme</span>
            </button>

            <button
              type="button"
              onClick={() => setInspectorOpen(!inspectorOpen)}
              title="Toggle Right Context Inspector"
              className={`w-9 h-9 rounded border flex items-center justify-center ${
                inspectorOpen
                  ? 'border-brand-primary bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container'
                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              <PanelRight className="w-4 h-4" />
            </button>

            {/* User Profile Dropdown */}
            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((o) => !o)}
                className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-full border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
              >
                <div className="w-7 h-7 rounded-full bg-brand-primary text-white flex items-center justify-center text-xs font-semibold">
                  {roleInitials}
                </div>
                <span className="hidden md:inline text-xs font-medium max-w-[120px] truncate">{activeRole}</span>
                <ChevronDown className="w-3.5 h-3.5 text-light-on-surface-variant" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-xl p-2 z-50">
                  <div className="px-3 py-2 border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <div className="text-xs font-semibold">{activeRole}</div>
                    <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {userEmail}
                    </div>
                  </div>
                  <div className="px-3 py-2 border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <label className="block text-[10px] font-semibold uppercase text-light-on-surface-variant mb-1">
                      Simulate Role
                    </label>
                    <select
                      value={activeRole}
                      onChange={(e) => {
                        setActiveRole(e.target.value as UserRole);
                        notify('Role Context Switched', `Active UI role: ${e.target.value}`, 'info', true);
                      }}
                      className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2 py-1 text-xs"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate('/profile');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded text-xs hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high text-left"
                  >
                    <User className="w-3.5 h-3.5" />
                    Profile & Settings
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
                    Switch Workspace
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      signOut();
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

        {/* Body + Optional 320px Right Context Inspector */}
        <div className="flex-1 flex min-w-0">
          <main className="flex-1 min-w-0 p-4 lg:p-6 overflow-x-hidden">
            <Outlet />
          </main>

          {inspectorOpen && (
            <>
              <div
                className="fixed inset-0 z-40 bg-black/40 xl:hidden"
                onClick={() => setInspectorOpen(false)}
              />
              <aside className="fixed right-0 top-14 bottom-0 z-50 w-80 max-w-[90vw] overflow-y-auto xl:static xl:z-auto xl:flex xl:w-80 xl:flex-col xl:shrink-0 border-l border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 space-y-4 shadow-2xl xl:shadow-none">
                <div className="flex items-center justify-between">
                  <h3 className="font-headline text-sm font-semibold">Context Inspector</h3>
                  <button
                    type="button"
                    onClick={() => setInspectorOpen(false)}
                    className="text-xs text-light-on-surface-variant hover:text-light-on-surface"
                  >
                    Close
                  </button>
                </div>
                <div className="p-3 rounded-lg bg-[#FEF7E0] dark:bg-amber-950/40 border border-amber-500/30 text-xs space-y-1.5">
                  <div className="font-semibold text-[#AB5E00] dark:text-amber-300">SLA Breach Alert — US-East</div>
                  <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    14 priority orders at Newark FC-02 risk missing 4PM FedEx cutoff.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setInspectorOpen(false);
                      navigate('/copilot');
                    }}
                    className="text-brand-primary dark:text-dark-primary font-medium hover:underline"
                  >
                    Ask AI Copilot to rebalance →
                  </button>
                </div>
                <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-xs space-y-1.5">
                  <div className="font-semibold">Pending Approvals ({pendingApprovals.length})</div>
                  {pendingApprovals.length === 0 ? (
                    <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      All approvals are cleared.
                    </p>
                  ) : (
                    <ul className="space-y-1 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {pendingApprovals.map((item) => (
                        <li key={item.id}>• {item.title}</li>
                      ))}
                    </ul>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setInspectorOpen(false);
                      navigate('/notifications');
                    }}
                    className="text-brand-primary dark:text-dark-primary font-medium hover:underline"
                  >
                    Open Approval Center →
                  </button>
                </div>
              </aside>
            </>
          )}
        </div>
      </div>

      {/* Universal Command Palette (Cmd+K) */}
      <Modal
        open={cmdOpen}
        title="Universal Search & Command Palette"
        onClose={() => {
          setCmdOpen(false);
          setCmdQuery('');
        }}
        size="md"
      >
        <div className="space-y-3">
          <input
            autoFocus
            type="search"
            value={cmdQuery}
            onChange={(e) => setCmdQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && cmdResults.length > 0) {
                e.preventDefault();
                setCmdOpen(false);
                setCmdQuery('');
                navigate(cmdResults[0].to);
              }
            }}
            placeholder="Jump to screen, SKU, Order ID, or ask AI Copilot..."
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm focus:outline-none focus:border-brand-primary"
          />
          <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant max-h-72 overflow-y-auto">
            {cmdResults.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-light-on-surface-variant">
                No matching screens found for &ldquo;{cmdQuery}&rdquo;.
              </div>
            ) : (
              cmdResults.map((item) => (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => {
                    setCmdOpen(false);
                    setCmdQuery('');
                    navigate(item.to);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high rounded text-sm"
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  <span className="font-mono text-xs text-light-on-surface-variant">{item.to}</span>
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

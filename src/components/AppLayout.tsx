import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Boxes,
  Building2,
  CreditCard,
  FileSpreadsheet,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Package,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Truck,
  Users,
  Warehouse,
  Webhook,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  permission?: string;
  superAdminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Control Tower', icon: <LayoutDashboard className="w-4 h-4" /> },
  { to: '/platform/tenants', label: 'Tenant Governance', icon: <Building2 className="w-4 h-4" />, superAdminOnly: true },
  { to: '/orders', label: 'Orders (OMS)', icon: <ShoppingCart className="w-4 h-4" />, permission: 'OMS.ORDER.READ' },
  { to: '/inventory', label: 'Inventory (IMS)', icon: <Boxes className="w-4 h-4" />, permission: 'IMS.INVENTORY.READ' },
  { to: '/warehouses', label: 'Warehouses (WMS)', icon: <Warehouse className="w-4 h-4" />, permission: 'IMS.INVENTORY.READ' },
  { to: '/logistics', label: 'Logistics (TMS)', icon: <Truck className="w-4 h-4" />, permission: 'TMS.SHIPMENT.READ' },
  { to: '/procurement', label: 'Procurement', icon: <FileSpreadsheet className="w-4 h-4" />, permission: 'PROCUREMENT.PO.READ' },
  { to: '/suppliers', label: 'Suppliers', icon: <Activity className="w-4 h-4" />, permission: 'SUPPLIER.PROFILE.MANAGE' },
  { to: '/products', label: 'Catalog (PIM)', icon: <Package className="w-4 h-4" />, permission: 'PIM.PRODUCT.MANAGE' },
  { to: '/customers', label: 'Customers (CRM)', icon: <Users className="w-4 h-4" />, permission: 'CRM.CUSTOMER.MANAGE' },
  { to: '/returns', label: 'Returns (RMA)', icon: <RotateCcw className="w-4 h-4" />, permission: 'RETURNS.RMA.MANAGE' },
  { to: '/billing', label: 'Billing & Recon', icon: <CreditCard className="w-4 h-4" />, permission: 'BILLING.SETTLEMENT.READ' },
  { to: '/workflows', label: 'Workflow Engine', icon: <GitBranch className="w-4 h-4" />, permission: 'WORKFLOW.RULE.MANAGE' },
  { to: '/integrations', label: 'Integration Hub', icon: <Webhook className="w-4 h-4" />, permission: 'INTEGRATION.HUB.MANAGE' },
  { to: '/audit', label: 'Audit Trail', icon: <ShieldCheck className="w-4 h-4" />, permission: 'AUDIT.LOG.READ' },
  { to: '/settings', label: 'Tenant & Users', icon: <BarChart3 className="w-4 h-4" />, permission: 'TENANT.USER.MANAGE' },
];

export const AppLayout: React.FC = () => {
  const { user, logout, hasPermission } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const visibleItems = NAV_ITEMS.filter((item) => {
    if (item.superAdminOnly) return Boolean(user?.superAdmin);
    if (user?.superAdmin && item.to !== '/' && item.to !== '/audit') return false;
    if (!item.permission) return true;
    return hasPermission(item.permission);
  });

  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-r border-slate-800/80 bg-slate-900/60 flex flex-col">
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white shadow-lg shadow-indigo-600/30">
            N
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight text-white">Nexus SCM Cloud</div>
            <div className="text-[11px] text-slate-400">
              {user?.superAdmin ? 'Platform Super Admin' : 'Enterprise Control Tower'}
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {visibleItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800/80 space-y-3">
          <div className="text-xs">
            <div className="font-medium text-slate-200 truncate">{user?.fullName}</div>
            <div className="text-slate-400 truncate">{user?.email}</div>
            <div className="mt-1 flex flex-wrap gap-1">
              {user?.roles.map((r) => (
                <span key={r} className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300">
                  {r}
                </span>
              ))}
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        <div className="flex-1 p-6 lg:p-8 overflow-y-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

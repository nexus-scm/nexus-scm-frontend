import React, { createContext, useContext, useState, useCallback } from 'react';
import { MOCK_PRODUCTS, MOCK_TENANTS } from '../mocks/scmData';
import type { ProductRecord, TenantRecord } from '../types/domain';

export interface ToastItem {
  id: string;
  title: string;
  message: string;
  kind: 'info' | 'success' | 'warning' | 'error';
  simulated?: boolean;
}

export interface WorkspaceOption {
  id: string;
  code: string;
  name: string;
  plan: string;
  accentColor: string;
}

export interface ApprovalNotification {
  id: string;
  title: string;
  category: string;
  status: 'PENDING' | 'APPROVED';
}

export type UserRole =
  | 'VP Supply Chain'
  | 'Platform Super Admin'
  | 'Warehouse Manager'
  | 'Inventory Controller'
  | 'Finance & Reconciliation';

interface AppContextValue {
  workspaces: WorkspaceOption[];
  activeWorkspace: WorkspaceOption;
  setActiveWorkspace: (ws: WorkspaceOption) => void;
  activeRole: UserRole;
  setActiveRole: (role: UserRole) => void;
  isAuthenticated: boolean;
  signIn: (email: string, role?: UserRole) => void;
  signOut: () => void;
  userEmail: string;
  inspectorOpen: boolean;
  setInspectorOpen: (open: boolean) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toasts: ToastItem[];
  notify: (title: string, message: string, kind?: ToastItem['kind'], simulated?: boolean) => void;
  dismissToast: (id: string) => void;
  products: ProductRecord[];
  saveProduct: (product: ProductRecord) => void;
  tenants: TenantRecord[];
  addTenant: (tenant: TenantRecord) => void;
  toggleTenantStatus: (id: string) => TenantRecord | undefined;
  notifications: ApprovalNotification[];
  approveNotification: (id: string) => void;
}

const DEFAULT_WORKSPACES: WorkspaceOption[] = [
  { id: 'ws-1', code: 'global-retail', name: 'Global Retail Corp (Prod)', plan: 'Enterprise', accentColor: '#1A73E8' },
  { id: 'ws-2', code: 'freshcart-d2c', name: 'FreshCart D2C', plan: 'Growth', accentColor: '#1E8E3E' },
  { id: 'ws-3', code: 'global-3pl', name: 'Global 3PL Network', plan: 'Enterprise', accentColor: '#7B1FA2' },
];

const DEFAULT_NOTIFICATIONS: ApprovalNotification[] = [
  { id: 'n1', title: 'PO-90412 ($68,400) Approval Required', category: 'Procurement', status: 'PENDING' },
  { id: 'n2', title: 'Workflow v2.4 Priority Routing Sign-off', category: 'Workflow Engine', status: 'PENDING' },
  { id: 'n3', title: 'Marketplace Settlement #STL-8821 Ready', category: 'Billing', status: 'PENDING' },
];

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [workspaces] = useState<WorkspaceOption[]>(DEFAULT_WORKSPACES);
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceOption>(DEFAULT_WORKSPACES[0]);
  const [activeRole, setActiveRole] = useState<UserRole>('VP Supply Chain');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);
  const [userEmail, setUserEmail] = useState<string>('vp.supplychain@globalretail.io');
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>(MOCK_PRODUCTS);
  const [tenants, setTenants] = useState<TenantRecord[]>(MOCK_TENANTS);
  const [notifications, setNotifications] = useState<ApprovalNotification[]>(DEFAULT_NOTIFICATIONS);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (title: string, message: string, kind: ToastItem['kind'] = 'info', simulated = true) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, title, message, kind, simulated }]);
      setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast]
  );

  const signIn = (email: string, role: UserRole = 'VP Supply Chain') => {
    setUserEmail(email);
    setActiveRole(role);
    setIsAuthenticated(true);
  };

  const signOut = () => {
    setIsAuthenticated(false);
  };

  const saveProduct = useCallback((product: ProductRecord) => {
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) {
        return prev.map((p) => (p.id === product.id ? product : p));
      }
      return [product, ...prev];
    });
  }, []);

  const addTenant = useCallback((tenant: TenantRecord) => {
    setTenants((prev) => [tenant, ...prev]);
  }, []);

  const toggleTenantStatus = useCallback((id: string) => {
    let updated: TenantRecord | undefined;
    setTenants((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextStatus: TenantRecord['status'] = t.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
        updated = { ...t, status: nextStatus };
        return updated;
      })
    );
    return updated;
  }, []);

  const approveNotification = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'APPROVED' } : item))
    );
  }, []);

  return (
    <AppContext.Provider
      value={{
        workspaces,
        activeWorkspace,
        setActiveWorkspace,
        activeRole,
        setActiveRole,
        isAuthenticated,
        signIn,
        signOut,
        userEmail,
        inspectorOpen,
        setInspectorOpen,
        sidebarCollapsed,
        setSidebarCollapsed,
        toasts,
        notify,
        dismissToast,
        products,
        saveProduct,
        tenants,
        addTenant,
        toggleTenantStatus,
        notifications,
        approveNotification,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

import React, { createContext, useContext, useState, useCallback } from 'react';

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
}

const DEFAULT_WORKSPACES: WorkspaceOption[] = [
  { id: 'ws-1', code: 'global-retail', name: 'Global Retail Corp (Prod)', plan: 'Enterprise', accentColor: '#1A73E8' },
  { id: 'ws-2', code: 'freshcart-d2c', name: 'FreshCart D2C', plan: 'Growth', accentColor: '#1E8E3E' },
  { id: 'ws-3', code: 'global-3pl', name: 'Global 3PL Network', plan: 'Enterprise', accentColor: '#7B1FA2' },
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

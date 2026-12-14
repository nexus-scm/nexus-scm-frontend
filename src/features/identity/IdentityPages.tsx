import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Lock, Mail } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { authApi } from '../../api/services';
import { tokenStorage } from '../../api/client';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';

export const LoginPage: React.FC = () => {
  const { signIn, notify } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('vp.supplychain@globalretail.io');
  const [password, setPassword] = useState('••••••••••••');

  return (
    <div className="min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface px-4">
      <div className="w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-8 shadow-xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded bg-brand-primary text-white flex items-center justify-center font-headline font-bold">NX</div>
          <div>
            <h1 className="font-headline text-lg font-semibold">Nexus SCM Cloud</h1>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Enterprise Supply Chain Platform (UI Demo)</p>
          </div>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const auth = await authApi.login(email, password);
              tokenStorage.setTokens(auth.accessToken, auth.refreshToken);
              signIn(email, 'VP Supply Chain');
              notify('Signed In', `Authenticated session started for ${email}.`, 'success', false);
            } catch {
              signIn(email, 'VP Supply Chain');
              notify('Signed In (UI Demo)', `Authenticated session simulated for ${email}.`, 'success', true);
            }
            navigate('/');
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Work Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-2.5" />
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface pl-9 pr-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-2.5" />
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface pl-9 pr-3 py-2 text-sm" />
            </div>
          </div>
          <div className="flex items-center justify-between text-xs">
            <Link to="/forgot-password" className="text-brand-primary dark:text-dark-primary hover:underline">Forgot password?</Link>
          </div>
          <button type="submit" className="w-full py-2.5 rounded-md bg-brand-primary text-white text-sm font-medium hover:bg-brand-secondary">
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const { notify } = useApp();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  return (
    <div className="min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface px-4">
      <div className="w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-8 space-y-4">
        <h1 className="font-headline text-lg font-semibold">Reset Password</h1>
        <p className="text-xs text-light-on-surface-variant">Enter your work email to receive a password reset link.</p>
        {sent ? (
          <div className="p-3 rounded bg-[#E6F4EA] text-[#137333] text-xs">Reset instructions simulated for {email}.</div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSent(true);
              notify('Reset Email Simulated (UI Demo)', `Password reset flow triggered for ${email}.`, 'info', true);
            }}
            className="space-y-4"
          >
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.io" className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
            <button type="submit" className="w-full py-2 rounded-md bg-brand-primary text-white text-sm font-medium">Send Reset Link</button>
          </form>
        )}
        <Link to="/login" className="block text-center text-xs text-brand-primary hover:underline">Back to Sign In</Link>
      </div>
    </div>
  );
};

export const WorkspaceSelectionPage: React.FC = () => {
  const { workspaces, activeWorkspace, setActiveWorkspace, notify } = useApp();
  const navigate = useNavigate();

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader title="Tenant & Workspace Selection" subtitle="Switch active tenant workspace context" breadcrumbs={[{ label: 'Workspaces' }]} />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {workspaces.map((ws) => (
          <button
            key={ws.id}
            type="button"
            onClick={() => {
              setActiveWorkspace(ws);
              notify('Workspace Selected', `Switched to ${ws.name}`, 'info', true);
              navigate('/');
            }}
            className={`text-left p-5 rounded-lg border transition-colors ${
              activeWorkspace.id === ws.id
                ? 'border-brand-primary bg-light-primary-container/40 dark:bg-dark-primary-container/30'
                : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant'
            }`}
          >
            <div className="w-8 h-8 rounded text-white flex items-center justify-center font-bold text-xs mb-3" style={{ backgroundColor: ws.accentColor }}>
              {ws.code.slice(0, 2).toUpperCase()}
            </div>
            <div className="font-headline text-sm font-semibold">{ws.name}</div>
            <div className="text-xs text-light-on-surface-variant mt-1">{ws.plan} Plan</div>
          </button>
        ))}
      </div>
    </div>
  );
};

export const UserProfilePage: React.FC = () => {
  const { userEmail, activeRole, activeWorkspace, notify } = useApp();
  const [name, setName] = useState('Victoria Vance');

  return (
    <div className="space-y-5 max-w-xl">
      <PageHeader title="User Profile & Preferences" subtitle="Manage personal identity, MFA status, and workspace defaults" breadcrumbs={[{ label: 'Profile' }]} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          notify('Profile Saved (UI Demo)', 'Updated display preferences locally.', 'success', true);
        }}
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-6 space-y-4"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Full Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Email</label>
          <input disabled value={userEmail} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 text-sm opacity-75" />
        </div>
        <div className="text-xs text-light-on-surface-variant">
          Active Role: <strong>{activeRole}</strong> • Workspace: <strong>{activeWorkspace.name}</strong>
        </div>
        <button type="submit" className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium">Save Preferences</button>
      </form>
    </div>
  );
};

export const NotificationsCenterPage: React.FC = () => {
  const { notify } = useApp();
  const [items, setItems] = useState([
    { id: 'n1', title: 'PO-90412 ($68,400) Approval Required', category: 'Procurement', status: 'PENDING' },
    { id: 'n2', title: 'Workflow v2.4 Priority Routing Sign-off', category: 'Workflow Engine', status: 'PENDING' },
    { id: 'n3', title: 'Marketplace Settlement #STL-8821 Ready', category: 'Billing', status: 'PENDING' },
  ]);

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader title="Notification & Approval Center" subtitle="Review pending workflow approvals, SLA alerts, and operational tasks" breadcrumbs={[{ label: 'Notifications & Approvals' }]} />
      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
        {items.map((item) => (
          <div key={item.id} className="p-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium">{item.title}</div>
              <div className="text-xs text-light-on-surface-variant">{item.category}</div>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={item.status} />
              {item.status === 'PENDING' && (
                <button
                  type="button"
                  onClick={() => {
                    setItems((p) => p.map((x) => (x.id === item.id ? { ...x, status: 'APPROVED' } : x)));
                    notify('Approved (UI Demo)', `${item.title} approved.`, 'success', true);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-brand-primary text-white text-xs"
                >
                  <Check className="w-3 h-3" /> Approve
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

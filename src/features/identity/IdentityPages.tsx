import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Building2, Check, KeyRound, Lock, Mail, Shield } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { authApi } from '../../api/services';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { TENANT_MODULE_CATALOG } from '../../constants/moduleCatalog';

const QUICK_PERSONAS: Array<{
  label: string;
  subtitle: string;
  email: string;
  password: string;
  landingRoute: string;
}> = [
  {
    label: 'Platform Super Admin',
    subtitle: 'superadmin@nexus-scm.io — SaaS vendor control plane',
    email: 'superadmin@nexus-scm.io',
    password: 'password123',
    landingRoute: '/platform',
  },
  {
    label: 'Client Tenant Admin (Enterprise)',
    subtitle: 'admin@globalretail.io — Global Retail Corp full org & RBAC',
    email: 'admin@globalretail.io',
    password: 'password123',
    landingRoute: '/',
  },
  {
    label: 'VP Supply Chain (Enterprise)',
    subtitle: 'vp.supplychain@globalretail.io — Multi-DC executive ops',
    email: 'vp.supplychain@globalretail.io',
    password: 'password123',
    landingRoute: '/',
  },
  {
    label: 'Warehouse Manager (Scoped)',
    subtitle: 'm.alvarez@globalretail.io — Scoped WMS & RF pack-ship',
    email: 'm.alvarez@globalretail.io',
    password: 'password123',
    landingRoute: '/warehouses',
  },
  {
    label: 'Client Tenant Admin (Growth)',
    subtitle: 'admin@freshcart.co — FreshCart D2C module-gated tenant',
    email: 'admin@freshcart.co',
    password: 'password123',
    landingRoute: '/',
  },
];

export const LoginPage: React.FC = () => {
  const { signIn, notify } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialEmail = searchParams.get('email') || 'admin@globalretail.io';
  const nextRoute = searchParams.get('next');
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('password123');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const paramEmail = searchParams.get('email');
    if (paramEmail) setEmail(paramEmail);
  }, [searchParams]);

  const performLogin = async (loginEmail: string, loginPassword: string, preferredRoute?: string) => {
    setSubmitting(true);
    setErrorMsg(null);
    const result = await signIn(loginEmail.trim(), loginPassword);
    setSubmitting(false);
    if (result.ok) {
      notify('Signed In', `Authenticated as ${loginEmail.trim()}.`, 'success');
      const safeNext = nextRoute && nextRoute.startsWith('/') ? nextRoute : undefined;
      navigate(preferredRoute ?? safeNext ?? (result.isSuperAdmin ? '/platform' : '/'));
    } else {
      setErrorMsg(result.error || 'Authentication failed. Check your credentials.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface px-4 py-8">
      <div className="w-full max-w-3xl grid grid-cols-1 md:grid-cols-2 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl overflow-hidden shadow-xl">
        <div className="p-7 space-y-5 flex flex-col justify-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded bg-brand-primary text-white flex items-center justify-center font-headline font-bold">NX</div>
            <div>
              <h1 className="font-headline text-lg font-semibold">Nexus SCM Cloud</h1>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Multi-Tenant Supply Chain Portal</p>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-md bg-[#FCE8E6] dark:bg-rose-950/50 border border-rose-500/30 text-xs text-[#B91C1C] dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await performLogin(email, password);
            }}
            className="space-y-3.5"
          >
            <div>
              <label className="block text-xs font-medium mb-1">Work Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface pl-9 pr-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-2.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface pl-9 pr-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex items-center justify-between text-xs">
              <Link to="/forgot-password" className="text-brand-primary dark:text-dark-primary hover:underline">
                Forgot password?
              </Link>
              <span className="font-mono text-[11px] text-light-on-surface-variant">JWT + Refresh Rotation</span>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-md bg-brand-primary text-white text-sm font-medium hover:bg-brand-secondary disabled:opacity-50"
            >
              {submitting ? 'Authenticating...' : 'Sign In'}
            </button>
          </form>

          <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between text-xs text-light-on-surface-variant">
            <Link to="/welcome" className="hover:text-brand-primary">
              ← Nexus Product Portal
            </Link>
            <Link to="/register" className="text-brand-primary dark:text-dark-primary font-medium hover:underline">
              Register Company →
            </Link>
          </div>
        </div>

        <div className="p-7 bg-light-surface-container-low dark:bg-dark-surface-container-low border-t md:border-t-0 md:border-l border-light-outline-variant dark:border-dark-outline-variant space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
            <Shield className="w-4 h-4 text-brand-primary dark:text-dark-primary" />
            Quick-Fill Live Demo Accounts
          </div>
          <p className="text-[11px] text-light-on-surface-variant leading-relaxed">
            Click any seeded account below to sign in against the live backend API (password: <span className="font-mono">password123</span>).
          </p>
          <div className="space-y-2 pt-1">
            {QUICK_PERSONAS.map((p) => (
              <button
                key={p.email}
                type="button"
                disabled={submitting}
                onClick={async () => {
                  setEmail(p.email);
                  setPassword(p.password);
                  await performLogin(p.email, p.password, p.landingRoute);
                }}
                className="w-full text-left p-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-brand-primary transition-colors disabled:opacity-50"
              >
                <div className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">{p.label}</div>
                <div className="text-[11px] text-light-on-surface-variant mt-0.5">{p.subtitle}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const { notify, notifyApiError } = useApp();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  return (
    <div className="min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface px-4">
      <div className="w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-8 space-y-4">
        <h1 className="font-headline text-lg font-semibold">Reset Password</h1>
        <p className="text-xs text-light-on-surface-variant">Enter your work email to receive a password reset link.</p>
        {sent ? (
          <div className="p-3 rounded-md bg-[#E6F4EA] dark:bg-emerald-950/50 text-[#137333] dark:text-emerald-300 text-xs">
            Reset link dispatched to {email}.
          </div>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSubmitting(true);
              try {
                await authApi.forgotPassword(email.trim());
                setSent(true);
                notify('Reset Link Sent', `Password reset instructions dispatched to ${email}.`, 'info');
              } catch (err) {
                notifyApiError(err, 'Password Reset Failed');
              } finally {
                setSubmitting(false);
              }
            }}
            className="space-y-4"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.io"
              className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 rounded-md bg-brand-primary text-white text-sm font-medium disabled:opacity-50"
            >
              {submitting ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}
        <Link to="/login" className="block text-center text-xs text-brand-primary hover:underline">
          Back to Sign In
        </Link>
      </div>
    </div>
  );
};

export const WorkspaceSelectionPage: React.FC = () => {
  const { tenants, activeTenant, isSuperAdmin, startImpersonation, setActiveTenantById, notify } = useApp();
  const navigate = useNavigate();

  const displayedTenants = tenants.length > 0 ? tenants : [activeTenant];

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        title="Tenant & Workspace Directory"
        subtitle="Active isolated tenant context — module flags, branding, seats, and status enforced by backend JWT claims"
        breadcrumbs={[{ label: 'Workspaces' }]}
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {displayedTenants.map((t) => (
          <button
            key={t.id || t.code}
            type="button"
            onClick={async () => {
              if (isSuperAdmin && t.id && t.id !== activeTenant.id) {
                const ok = await startImpersonation(t.id);
                if (ok) navigate('/');
                return;
              }
              setActiveTenantById(t.id);
              notify('Workspace Selected', `Active tenant context: ${t.name} (${t.plan}).`, 'info');
              navigate('/');
            }}
            className={`text-left p-5 rounded-lg border space-y-3 ${
              activeTenant.id === t.id
                ? 'border-brand-primary bg-light-primary-container/40 dark:bg-dark-primary-container/30'
                : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant hover:border-brand-primary/50'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded text-white flex items-center justify-center font-bold text-xs shrink-0"
                  style={{ backgroundColor: t.accentColor }}
                >
                  {(t.portalName || t.code).slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="font-headline text-sm font-semibold">{t.name}</div>
                  <div className="font-mono text-[11px] text-light-on-surface-variant">{t.customDomain}</div>
                </div>
              </div>
              <StatusBadge status={t.status} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-light-on-surface-variant pt-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
              <span>{t.plan} Plan · {t.region}</span>
              <span className="font-mono tabular-nums">
                {t.enabledModules.length}/{TENANT_MODULE_CATALOG.length} modules · {t.activeUsers}/{t.seatLimit} seats
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export const UserProfilePage: React.FC = () => {
  const {
    userEmail,
    userFullName,
    activeRole,
    warehouseScope,
    activeTenant,
    notify,
    updateUserProfile,
    changeUserPassword,
  } = useApp();
  const [name, setName] = useState(userFullName || 'User');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (userFullName) setName(userFullName);
  }, [userFullName]);

  return (
    <div className="space-y-5 max-w-xl">
      <PageHeader
        title="User Profile & Security"
        subtitle="Update your live profile details and account password"
        breadcrumbs={[{ label: 'Profile' }]}
      />
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setSavingProfile(true);
          const ok = await updateUserProfile(name.trim());
          setSavingProfile(false);
          if (ok) {
            notify('Profile Saved', 'Updated display profile on Nexus SCM server.', 'success');
          }
        }}
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-6 space-y-4"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Full Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Email</label>
          <input
            disabled
            value={userEmail}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 text-sm opacity-75"
          />
        </div>
        <div className="flex items-center gap-2 text-xs text-light-on-surface-variant">
          <Building2 className="w-4 h-4 shrink-0" />
          <span>
            Role: <strong>{activeRole}</strong> · Scope: <strong>{warehouseScope}</strong> · Tenant:{' '}
            <strong>{activeTenant.name}</strong> ({activeTenant.plan})
          </span>
        </div>
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={savingProfile}
            className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium disabled:opacity-50"
          >
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (newPassword !== confirmPassword) {
            notify('Password Mismatch', 'New password and confirmation do not match.', 'warning');
            return;
          }
          setSavingPassword(true);
          const ok = await changeUserPassword(currentPassword, newPassword);
          setSavingPassword(false);
          if (ok) {
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            notify('Password Changed', 'Your password has been updated securely.', 'success');
          }
        }}
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-6 space-y-4"
      >
        <div className="flex items-center gap-2 font-headline text-sm font-semibold">
          <KeyRound className="w-4 h-4 text-brand-primary dark:text-dark-primary" />
          Change Account Password
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Current Password</label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Confirm Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPassword}
            className="px-4 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low disabled:opacity-50"
          >
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
};

export const NotificationsCenterPage: React.FC = () => {
  const { notify, notifications, approveNotification } = useApp();

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader
        title="Notification & Approval Center"
        subtitle="Review pending workflow approvals, PO sign-offs, and billing dispute authorizations"
        breadcrumbs={[{ label: 'Notifications & Approvals' }]}
      />
      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
        {notifications.length === 0 ? (
          <div className="p-6 text-center text-xs text-light-on-surface-variant">
            No pending approvals or notifications.
          </div>
        ) : (
          notifications.map((item) => (
            <div key={item.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium">{item.title}</div>
                <div className="text-xs text-light-on-surface-variant">{item.category}</div>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={item.status} />
                {item.status === 'PENDING' && (
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await approveNotification(item.id);
                      if (ok) {
                        notify('Approval Executed', `${item.title} approved and propagated across connected modules.`, 'success');
                      }
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-brand-primary text-white text-xs font-medium whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5" /> Approve
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

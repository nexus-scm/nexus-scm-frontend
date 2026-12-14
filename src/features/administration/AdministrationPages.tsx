import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { useApp } from '../../app/AppContext';
import { tenantApi } from '../../api/services';

const PERMISSIONS = [
  'OMS.ORDER.READ',
  'OMS.ORDER.CREATE',
  'IMS.INVENTORY.ADJUST',
  'WMS.WAVE.RELEASE',
  'BILLING.SETTLEMENT.APPROVE',
  'TENANT.USER.MANAGE',
];

const ROLES = ['Tenant Admin', 'Supply Chain Manager', 'Warehouse Manager', 'Inventory Controller', 'Finance User'];

export const AdministrationRbacPage: React.FC = () => {
  const { notify } = useApp();
  const [matrix, setMatrix] = useState<Record<string, Record<string, boolean>>>({
    'Tenant Admin': Object.fromEntries(PERMISSIONS.map((p) => [p, true])),
    'Supply Chain Manager': { 'OMS.ORDER.READ': true, 'OMS.ORDER.CREATE': true, 'IMS.INVENTORY.ADJUST': false, 'WMS.WAVE.RELEASE': true, 'BILLING.SETTLEMENT.APPROVE': false, 'TENANT.USER.MANAGE': false },
    'Warehouse Manager': { 'OMS.ORDER.READ': true, 'OMS.ORDER.CREATE': false, 'IMS.INVENTORY.ADJUST': false, 'WMS.WAVE.RELEASE': true, 'BILLING.SETTLEMENT.APPROVE': false, 'TENANT.USER.MANAGE': false },
    'Inventory Controller': { 'OMS.ORDER.READ': true, 'OMS.ORDER.CREATE': false, 'IMS.INVENTORY.ADJUST': true, 'WMS.WAVE.RELEASE': false, 'BILLING.SETTLEMENT.APPROVE': false, 'TENANT.USER.MANAGE': false },
    'Finance User': { 'OMS.ORDER.READ': true, 'OMS.ORDER.CREATE': false, 'IMS.INVENTORY.ADJUST': false, 'WMS.WAVE.RELEASE': false, 'BILLING.SETTLEMENT.APPROVE': true, 'TENANT.USER.MANAGE': false },
  });

  const toggle = (role: string, perm: string) => {
    setMatrix((prev) => ({
      ...prev,
      [role]: { ...prev[role], [perm]: !prev[role][perm] },
    }));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Administration Console & RBAC Matrix"
        subtitle="Configure granular role-permission entitlements across OMS, IMS, WMS, Billing, and Tenant Admin"
        breadcrumbs={[{ label: 'Administration' }, { label: 'RBAC Matrix' }]}
        actions={
          <>
            <Link to="/administration/users/invite" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium">
              <UserPlus className="w-4 h-4" /> Invite User
            </Link>
            <button
              type="button"
              onClick={() => notify('RBAC Matrix Saved (UI Demo)', 'Permission matrix updated in local state.', 'success', true)}
              className="px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium"
            >
              Save Matrix
            </button>
          </>
        }
      />

      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low uppercase text-[11px] text-light-on-surface-variant">
            <tr>
              <th className="px-4 py-3">Permission</th>
              {ROLES.map((r) => (
                <th key={r} className="px-4 py-3 text-center">{r}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            {PERMISSIONS.map((perm) => (
              <tr key={perm}>
                <td className="px-4 py-3 font-mono text-brand-primary dark:text-dark-primary">{perm}</td>
                {ROLES.map((role) => (
                  <td key={role} className="px-4 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={Boolean(matrix[role]?.[perm])}
                      onChange={() => toggle(role, perm)}
                      className="rounded border-light-outline-variant text-brand-primary focus:ring-brand-primary"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const UserInvitePage: React.FC = () => {
  const { notify } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('Warehouse Manager');

  return (
    <div className="space-y-5 max-w-xl">
      <PageHeader
        title="User Invitation & Onboarding"
        subtitle="Invite a team member to your workspace and assign an RBAC role"
        breadcrumbs={[{ label: 'Administration', to: '/administration' }, { label: 'Invite User' }]}
      />
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await tenantApi.createUser({ email, fullName, password: 'ChangeMe123!', roles: [role] });
            notify('Invitation Sent', `User ${email} (${role}) provisioned.`, 'success', false);
          } catch {
            notify('Invitation Sent (UI Demo)', `Onboarding invite queued for ${email} (${role}).`, 'success', true);
          }
          navigate('/administration');
        }}
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-6 space-y-4"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Full Name</label>
          <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Work Email</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Initial Role</label>
          <select value={role} onChange={(e) => setRole(e.target.value)} className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
            {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={() => navigate('/administration')} className="px-4 py-2 rounded border border-light-outline-variant text-xs">Cancel</button>
          <button type="submit" className="px-4 py-2 rounded bg-brand-primary text-white text-xs font-medium">Send Invitation</button>
        </div>
      </form>
    </div>
  );
};

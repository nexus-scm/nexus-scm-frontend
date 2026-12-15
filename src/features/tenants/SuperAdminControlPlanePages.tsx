import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart,
  Bar,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  RefreshCw,
  Rocket,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { KpiCard } from '../../components/common/KpiCard';
import { DataTable, ColumnDef } from '../../components/tables/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Drawer } from '../../components/common/Drawer';
import { Tabs } from '../../components/common/Tabs';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { PLAN_DEFAULTS, TENANT_MODULE_CATALOG } from '../../constants/moduleCatalog';
import {
  onboardingLifecycleStore,
  type OnboardingRequestRecord,
  type OnboardingStage,
} from '../../services/onboardingLifecycleStore';
import { authApi, platformApi } from '../../api/services';
import { useApp } from '../../app/AppContext';
import { useTheme } from '../../theme/ThemeContext';
import type { AdminAuditEntry, TenantRecord } from '../../types/domain';

const STAGE_LABEL: Record<OnboardingStage, string> = {
  NEW: 'New Request',
  LEAD_REVIEW: 'Lead Review',
  DEMO_SCHEDULED: 'Demo Scheduled',
  PROPOSAL_SENT: 'Proposal Sent',
  APPROVED: 'Approved',
  PROVISIONED: 'Provisioned',
  GO_LIVE: 'Go-Live Approved',
  REJECTED: 'Rejected',
};

export const ClientManagementPage: React.FC = () => {
  const { tenants, startImpersonation } = useApp();
  const navigate = useNavigate();

  const activeCount = tenants.filter((t) => t.status === 'ACTIVE').length;
  const totalSeatsUsed = tenants.reduce((s, t) => s + t.activeUsers, 0);
  const totalSeatCap = tenants.reduce((s, t) => s + t.seatLimit, 0);
  const requestsCount = onboardingLifecycleStore.listRequests().filter(
    (r) => r.stage !== 'GO_LIVE' && r.stage !== 'REJECTED'
  ).length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Client Portfolio Management"
        subtitle="Commercial lifecycle overview across all enterprise and growth client organizations"
        breadcrumbs={[{ label: 'Platform Super Admin', to: '/platform' }, { label: 'Client Management' }]}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              to="/platform/onboarding"
              className="px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap"
            >
              Onboarding Pipeline ({requestsCount})
            </Link>
            <Link
              to="/platform/tenants/new"
              className="px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-semibold hover:bg-brand-secondary whitespace-nowrap"
            >
              Provision Client
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard title="Active Client Organizations" value={String(activeCount)} subtitle={`${tenants.length} total accounts`} />
        <KpiCard title="Open Onboarding Deals" value={String(requestsCount)} subtitle="In review, demo, or provisioning" />
        <KpiCard
          title="Licensed Seat Adoption"
          value={`${totalSeatsUsed} / ${totalSeatCap}`}
          subtitle={`${Math.round((totalSeatsUsed / Math.max(1, totalSeatCap)) * 100)}% fleet seat utilization`}
        />
        <KpiCard
          title="Annualized Run Rate (ARR)"
          value={`$${(tenants.filter((t) => t.status === 'ACTIVE').reduce((s, t) => s + t.mrr, 0) * 12).toLocaleString()}`}
          subtitle="Active subscription contracts"
        />
      </div>

      <DataTable
        data={tenants}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search client organization, domain, plan, or region..."
        searchFilter={(r, q) =>
          r.name.toLowerCase().includes(q) ||
          r.code.toLowerCase().includes(q) ||
          r.plan.toLowerCase().includes(q) ||
          r.region.toLowerCase().includes(q)
        }
        columns={[
          {
            key: 'client',
            header: 'Client Organization',
            sortable: true,
            sortValue: (r) => r.name,
            render: (r) => (
              <div>
                <div className="font-medium">{r.name}</div>
                <div className="font-mono text-[11px] text-light-on-surface-variant">{r.customDomain}</div>
              </div>
            ),
          },
          { key: 'plan', header: 'Contract Tier', sortable: true, sortValue: (r) => r.plan, render: (r) => r.plan },
          { key: 'region', header: 'Residency', render: (r) => <span className="font-mono text-xs">{r.region}</span> },
          {
            key: 'modules',
            header: 'Modules',
            align: 'right',
            sortable: true,
            sortValue: (r) => r.enabledModules.length,
            render: (r) => <span className="tabular-nums text-xs">{r.enabledModules.length}/{TENANT_MODULE_CATALOG.length}</span>,
          },
          {
            key: 'mrr',
            header: 'MRR',
            align: 'right',
            sortable: true,
            sortValue: (r) => r.mrr,
            render: (r) => <span className="tabular-nums font-semibold">${r.mrr.toLocaleString()}</span>,
          },
          { key: 'status', header: 'Account Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'actions',
            header: 'Quick Actions',
            align: 'right',
            render: (r) => (
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await startImpersonation(r.id);
                    if (ok) navigate('/');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-brand-primary text-white text-xs font-medium whitespace-nowrap"
                >
                  <ExternalLink className="w-3 h-3" /> Open Workspace
                </button>
                <Link
                  to="/platform/modules"
                  className="px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs whitespace-nowrap"
                >
                  Modules
                </Link>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
};

export const OnboardingRequestsPage: React.FC = () => {
  const { notify } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'REGISTRATIONS' | 'INQUIRIES'>('REGISTRATIONS');
  const [stageFilter, setStageFilter] = useState<'ALL' | OnboardingStage>('ALL');
  const [requests, setRequests] = useState<OnboardingRequestRecord[]>(() =>
    onboardingLifecycleStore.listRequests()
  );
  const [inquiries] = useState(() => onboardingLifecycleStore.listInquiries());
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Workflow step inputs inside drawer
  const [demoDate, setDemoDate] = useState('');
  const [demoOwner, setDemoOwner] = useState('Solutions Engineering');
  const [proposalTier, setProposalTier] = useState<TenantRecord['plan']>('Enterprise');
  const [proposalPrice, setProposalPrice] = useState<number>(14500);
  const [proposalNotes, setProposalNotes] = useState('');
  const [rejectOpen, setRejectOpen] = useState(false);
  const rejectReason = 'Does not meet current regional compliance scope.';

  const selected = useMemo(
    () => requests.find((r) => r.id === selectedId) ?? null,
    [requests, selectedId]
  );

  useEffect(() => {
    if (!selected) return;
    setDemoDate(selected.demoDate || '');
    setDemoOwner(selected.demoOwner || 'Solutions Engineering');
    const inferredPlan: TenantRecord['plan'] =
      selected.proposalTier ||
      (selected.estimatedMonthlyOrders > 100000
        ? 'Enterprise'
        : selected.estimatedMonthlyOrders > 15000
          ? 'Growth'
          : 'Starter');
    setProposalTier(inferredPlan);
    setProposalPrice(selected.proposalMonthlyPrice ?? PLAN_DEFAULTS[inferredPlan].mrr);
    setProposalNotes(selected.proposalNotes || '');
  }, [selected]);

  const refreshRequests = () => {
    setRequests(onboardingLifecycleStore.listRequests());
  };

  const updateSelected = (patch: Partial<OnboardingRequestRecord>, toastTitle: string, toastMsg: string) => {
    if (!selected) return;
    onboardingLifecycleStore.updateRequest(selected.id, patch);
    refreshRequests();
    notify(toastTitle, toastMsg, 'success');
  };

  const filteredRequests = useMemo(
    () => (stageFilter === 'ALL' ? requests : requests.filter((r) => r.stage === stageFilter)),
    [requests, stageFilter]
  );

  const columns: ColumnDef<OnboardingRequestRecord>[] = [
    {
      key: 'ref',
      header: 'Reference',
      sortable: true,
      sortValue: (r) => r.referenceNumber,
      render: (r) => <span className="font-mono text-xs font-semibold text-brand-primary dark:text-dark-primary">{r.referenceNumber}</span>,
    },
    {
      key: 'company',
      header: 'Company',
      sortable: true,
      sortValue: (r) => r.companyName,
      render: (r) => (
        <div>
          <div className="font-medium">{r.companyName}</div>
          <div className="text-[11px] text-light-on-surface-variant">{r.industry}</div>
        </div>
      ),
    },
    { key: 'email', header: 'Contact', render: (r) => <span className="font-mono text-xs">{r.businessEmail}</span> },
    {
      key: 'volume',
      header: 'Est. Orders / Mo',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.estimatedMonthlyOrders,
      render: (r) => <span className="tabular-nums font-mono text-xs">{r.estimatedMonthlyOrders.toLocaleString()}</span>,
    },
    {
      key: 'mods',
      header: 'Modules',
      align: 'right',
      render: (r) => <span className="tabular-nums text-xs">{r.requestedModules.length} requested</span>,
    },
    {
      key: 'stage',
      header: 'Lifecycle Stage',
      render: (r) => <StatusBadge status={r.stage === 'GO_LIVE' ? 'ACTIVE' : r.stage === 'REJECTED' ? 'FAILED' : r.stage} />,
    },
    { key: 'submitted', header: 'Submitted', render: (r) => <span className="font-mono text-[11px] text-light-on-surface-variant">{r.submittedAt}</span> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customer Onboarding Pipeline"
        subtitle="Review public company registrations, schedule demos, issue commercial proposals, provision tenants, and approve Go-Live"
        breadcrumbs={[{ label: 'Platform Super Admin', to: '/platform' }, { label: 'Onboarding Requests' }]}
        actions={
          <Link
            to="/register"
            className="px-3.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low whitespace-nowrap"
          >
            View Public Registration Form
          </Link>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="New / In Review" value={String(requests.filter((r) => r.stage === 'NEW' || r.stage === 'LEAD_REVIEW').length)} subtitle="Awaiting qualification" />
        <KpiCard title="Demo & Proposal" value={String(requests.filter((r) => r.stage === 'DEMO_SCHEDULED' || r.stage === 'PROPOSAL_SENT').length)} subtitle="Active evaluations" />
        <KpiCard title="Approved / Provisioning" value={String(requests.filter((r) => r.stage === 'APPROVED' || r.stage === 'PROVISIONED').length)} subtitle="Ready for tenant launch" />
        <KpiCard title="Go-Live Approved" value={String(requests.filter((r) => r.stage === 'GO_LIVE').length)} subtitle="Completed onboardings" />
      </div>

      <Tabs
        activeTab={tab}
        onChange={(id) => setTab(id as typeof tab)}
        tabs={[
          { id: 'REGISTRATIONS', label: 'Company Registrations', count: requests.length },
          { id: 'INQUIRIES', label: 'Demo & Sales Inquiries', count: inquiries.length },
        ]}
      />

      {tab === 'REGISTRATIONS' ? (
        <DataTable
          data={filteredRequests}
          columns={columns}
          keyExtractor={(r) => r.id}
          onRowClick={(r) => setSelectedId(r.id)}
          searchPlaceholder="Search reference, company, email, or industry..."
          searchFilter={(r, q) =>
            r.referenceNumber.toLowerCase().includes(q) ||
            r.companyName.toLowerCase().includes(q) ||
            r.businessEmail.toLowerCase().includes(q) ||
            r.industry.toLowerCase().includes(q)
          }
          toolbarExtra={
            <select
              aria-label="Filter by onboarding stage"
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as 'ALL' | OnboardingStage)}
              className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Stages</option>
              {(Object.keys(STAGE_LABEL) as OnboardingStage[]).map((st) => (
                <option key={st} value={st}>
                  {STAGE_LABEL[st]}
                </option>
              ))}
            </select>
          }
        />
      ) : (
        <DataTable
          data={inquiries}
          keyExtractor={(r) => r.id}
          emptyTitle="No demo or sales inquiries yet"
          emptyDescription="Submissions from the public Request Demo and Contact Sales pages appear here."
          columns={[
            { key: 'ref', header: 'Reference', render: (r) => <span className="font-mono text-xs">{r.referenceNumber}</span> },
            { key: 'type', header: 'Type', render: (r) => <StatusBadge status={r.type} /> },
            { key: 'company', header: 'Company', render: (r) => <span className="font-medium">{r.companyName}</span> },
            { key: 'contact', header: 'Contact', render: (r) => `${r.fullName} · ${r.businessEmail}` },
            { key: 'msg', header: 'Notes', render: (r) => <span className="text-xs text-light-on-surface-variant">{r.message || '—'}</span> },
            { key: 'ts', header: 'Submitted', render: (r) => <span className="font-mono text-[11px]">{r.submittedAt}</span> },
          ]}
        />
      )}

      {/* Full Onboarding Lifecycle Drawer */}
      <Drawer
        open={Boolean(selected)}
        title={selected ? `${selected.companyName} (${selected.referenceNumber})` : ''}
        subtitle={selected ? `${STAGE_LABEL[selected.stage]} · ${selected.industry}` : ''}
        onClose={() => setSelectedId(null)}
        widthClass="max-w-2xl"
        footer={
          selected && (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <div className="flex flex-wrap gap-2">
                {selected.stage !== 'REJECTED' && selected.stage !== 'GO_LIVE' && (
                  <button
                    type="button"
                    onClick={() => setRejectOpen(true)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-md border border-error/40 text-error text-xs font-medium"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject Request
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {selected.stage === 'NEW' && (
                  <button
                    type="button"
                    onClick={() =>
                      updateSelected(
                        { stage: 'LEAD_REVIEW' },
                        'Lead Review Started',
                        `${selected.companyName} moved to Lead Review.`
                      )
                    }
                    className="px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-semibold"
                  >
                    Start Lead Review
                  </button>
                )}
                {(selected.stage === 'LEAD_REVIEW' || selected.stage === 'DEMO_SCHEDULED' || selected.stage === 'PROPOSAL_SENT') && (
                  <button
                    type="button"
                    onClick={() =>
                      updateSelected(
                        {
                          stage: 'APPROVED',
                          proposalTier,
                          proposalMonthlyPrice: proposalPrice,
                          proposalNotes,
                        },
                        'Onboarding Approved',
                        `${selected.companyName} approved for tenant provisioning.`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#16A34A] text-white text-xs font-semibold"
                  >
                    <Check className="w-3.5 h-3.5" /> Approve for Provisioning
                  </button>
                )}
                {selected.stage === 'APPROVED' && (
                  <button
                    type="button"
                    onClick={() => navigate(`/platform/tenants/new?requestId=${encodeURIComponent(selected.id)}`)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-semibold hover:bg-brand-secondary"
                  >
                    <Rocket className="w-3.5 h-3.5" /> Launch Provisioning Wizard →
                  </button>
                )}
                {selected.stage === 'PROVISIONED' && (
                  <button
                    type="button"
                    onClick={() =>
                      updateSelected(
                        {
                          stage: 'GO_LIVE',
                          checklist: selected.checklist.map((c) => ({ ...c, completed: true })),
                        },
                        'Go-Live Approved',
                        `${selected.companyName} signed off for full production operations.`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#16A34A] text-white text-xs font-semibold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve Production Go-Live
                  </button>
                )}
              </div>
            </div>
          )
        }
      >
        {selected && (
          <div className="space-y-5 text-xs">
            {/* Request Metadata */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
              <div>
                <div className="text-light-on-surface-variant">Business Email</div>
                <div className="font-mono font-medium mt-0.5 break-all">{selected.businessEmail}</div>
              </div>
              <div>
                <div className="text-light-on-surface-variant">Phone</div>
                <div className="font-mono mt-0.5">{selected.phone}</div>
              </div>
              <div>
                <div className="text-light-on-surface-variant">Website</div>
                <div className="font-mono mt-0.5 truncate">{selected.website || '—'}</div>
              </div>
              <div>
                <div className="text-light-on-surface-variant">Est. Orders / Mo</div>
                <div className="font-semibold tabular-nums mt-0.5">{selected.estimatedMonthlyOrders.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-light-on-surface-variant">Warehouses / Users</div>
                <div className="font-semibold tabular-nums mt-0.5">
                  {selected.warehouseCount} DCs · {selected.expectedUsers} users
                </div>
              </div>
              <div>
                <div className="text-light-on-surface-variant">Current Stage</div>
                <div className="font-semibold text-brand-primary dark:text-dark-primary mt-0.5">{STAGE_LABEL[selected.stage]}</div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="font-semibold">Requested Modules ({selected.requestedModules.length})</div>
              <div className="text-light-on-surface-variant font-mono">{selected.requestedModules.join(' · ')}</div>
            </div>

            {selected.requirements && (
              <div className="space-y-1.5">
                <div className="font-semibold">Business Requirements</div>
                <p className="text-light-on-surface-variant leading-relaxed">{selected.requirements}</p>
              </div>
            )}

            {/* Demo Scheduling Section */}
            <div className="p-4 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant space-y-3">
              <div className="font-semibold flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-brand-primary" /> Demo Scheduling
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={demoDate}
                  onChange={(e) => setDemoDate(e.target.value)}
                  placeholder="2026-12-20 15:00 UTC"
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1.5 text-xs"
                />
                <input
                  value={demoOwner}
                  onChange={(e) => setDemoOwner(e.target.value)}
                  placeholder="Solutions Engineer"
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1.5 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  updateSelected(
                    { stage: 'DEMO_SCHEDULED', demoDate: demoDate || 'Scheduled', demoOwner },
                    'Demo Scheduled',
                    `Logged architecture walkthrough for ${selected.companyName}.`
                  )
                }
                className="px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant font-medium hover:bg-light-surface-container-low"
              >
                Save Demo Schedule
              </button>
            </div>

            {/* Proposal Management Section */}
            <div className="p-4 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant space-y-3">
              <div className="font-semibold flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-brand-primary" /> Commercial Proposal
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={proposalTier}
                  onChange={(e) => {
                    const tier = e.target.value as TenantRecord['plan'];
                    setProposalTier(tier);
                    setProposalPrice(PLAN_DEFAULTS[tier].mrr);
                  }}
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1.5 text-xs"
                >
                  <option value="Starter">Starter Tier</option>
                  <option value="Growth">Growth Tier</option>
                  <option value="Enterprise">Enterprise Tier</option>
                </select>
                <input
                  type="number"
                  min={0}
                  value={proposalPrice}
                  onChange={(e) => setProposalPrice(Number(e.target.value))}
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1.5 text-xs tabular-nums"
                />
              </div>
              <textarea
                rows={2}
                value={proposalNotes}
                onChange={(e) => setProposalNotes(e.target.value)}
                placeholder="Commercial terms, custom SLA notes, implementation scope..."
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  updateSelected(
                    {
                      stage: 'PROPOSAL_SENT',
                      proposalTier,
                      proposalMonthlyPrice: proposalPrice,
                      proposalNotes,
                    },
                    'Proposal Recorded',
                    `Sent ${proposalTier} proposal ($${proposalPrice.toLocaleString()}/mo) to ${selected.businessEmail}.`
                  )
                }
                className="px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant font-medium hover:bg-light-surface-container-low"
              >
                Send / Update Proposal
              </button>
            </div>

            {/* Client Admin Invitation Link (once provisioned) */}
            {selected.inviteToken && (
              <div className="p-4 rounded-lg border border-emerald-500/40 bg-emerald-500/10 space-y-2">
                <div className="font-semibold text-[#137333] dark:text-emerald-300">
                  Client Administrator Invitation Issued
                </div>
                <div className="font-mono text-[11px] break-all">
                  {window.location.origin}/accept-invite?token={selected.inviteToken}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        `${window.location.origin}/accept-invite?token=${selected.inviteToken}`
                      );
                      notify('Invite Link Copied', 'Share this activation URL with the Client Administrator.', 'info');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-brand-primary text-white font-medium"
                  >
                    <Copy className="w-3 h-3" /> Copy Invite URL
                  </button>
                  <Link
                    to={`/accept-invite?token=${encodeURIComponent(selected.inviteToken)}`}
                    className="px-2.5 py-1 rounded border border-light-outline-variant font-medium"
                  >
                    Preview Invite Flow
                  </Link>
                </div>
              </div>
            )}

            {/* Onboarding Readiness Checklist */}
            <div className="p-4 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Provisioning &amp; Go-Live Checklist</span>
                <span className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">
                  {selected.checklist.filter((c) => c.completed).length}/{selected.checklist.length} done
                </span>
              </div>
              <div className="space-y-1.5">
                {selected.checklist.map((item) => (
                  <label key={item.id} className="flex items-center gap-2.5 cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={item.completed}
                      onChange={() => {
                        const nextChecklist = selected.checklist.map((c) =>
                          c.id === item.id ? { ...c, completed: !c.completed } : c
                        );
                        onboardingLifecycleStore.updateRequest(selected.id, { checklist: nextChecklist });
                        refreshRequests();
                      }}
                      className="rounded text-brand-primary"
                    />
                    <span className={item.completed ? 'line-through text-light-on-surface-variant' : ''}>
                      {item.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={rejectOpen}
        title="Reject Onboarding Request?"
        description={`This will mark ${selected?.companyName ?? 'this application'} as REJECTED and prevent tenant provisioning. Reason: "${rejectReason}"`}
        confirmLabel="Reject Application"
        variant="danger"
        onCancel={() => setRejectOpen(false)}
        onConfirm={() => {
          updateSelected(
            { stage: 'REJECTED', rejectionReason: rejectReason },
            'Request Rejected',
            `${selected?.companyName ?? 'Request'} marked as rejected.`
          );
          setRejectOpen(false);
        }}
      />
    </div>
  );
};

export const ProductCataloguePage: React.FC = () => {
  const { tenants } = useApp();
  const [category, setCategory] = useState<string>('ALL');

  const filtered = useMemo(
    () => (category === 'ALL' ? TENANT_MODULE_CATALOG : TENANT_MODULE_CATALOG.filter((m) => m.category === category)),
    [category]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Product & Module Catalogue"
        subtitle="Authoritative Nexus SCM Cloud module specifications, commercial add-on pricing, and fleet-wide adoption"
        breadcrumbs={[{ label: 'Platform Super Admin', to: '/platform' }, { label: 'Product Catalogue' }]}
        actions={
          <Link
            to="/platform/modules"
            className="px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-semibold hover:bg-brand-secondary whitespace-nowrap"
          >
            Configure Tenant Entitlements
          </Link>
        }
      />

      <div className="flex flex-wrap gap-1.5">
        {['ALL', 'Fulfillment', 'Supply & Catalog', 'Finance & Reverse', 'Intelligence & Automation'].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium border ${
              category === cat
                ? 'bg-brand-primary text-white border-brand-primary'
                : 'border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low'
            }`}
          >
            {cat === 'ALL' ? 'All Categories' : cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((mod) => {
          const adopted = tenants.filter((t) => t.enabledModules.includes(mod.code)).length;
          return (
            <div
              key={mod.code}
              className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-mono text-brand-primary dark:text-dark-primary">
                    {mod.code} · {mod.tier} · {mod.category}
                  </div>
                  <h3 className="font-headline text-sm font-semibold mt-0.5">{mod.name}</h3>
                </div>
                <span className="font-mono text-xs font-semibold tabular-nums shrink-0">
                  {mod.monthlyAddonPrice === 0 ? 'Included' : `+$${mod.monthlyAddonPrice}/mo`}
                </span>
              </div>
              <p className="text-xs text-light-on-surface-variant leading-relaxed">{mod.description}</p>
              <div className="text-[11px] text-light-on-surface-variant pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-2">
                <span>{mod.capabilities.join(' · ')}</span>
                <span className="font-mono font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {adopted}/{tenants.length} tenants active
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const GlobalUsersPage: React.FC = () => {
  const { tenantUsers, tenants, toggleTenantUserStatus, revokeTenantUserSessions, notify } = useApp();
  const [tenantFilter, setTenantFilter] = useState<string>('ALL');
  const pendingInvites = onboardingLifecycleStore.listPendingInvites();

  const tenantMap = useMemo(() => new Map(tenants.map((t) => [t.id, t.name])), [tenants]);
  const filteredUsers = useMemo(
    () => (tenantFilter === 'ALL' ? tenantUsers : tenantUsers.filter((u) => u.tenantId === tenantFilter)),
    [tenantUsers, tenantFilter]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Global User Directory"
        subtitle="Cross-tenant user oversight, MFA posture, session revocation, and pending Client Administrator invitations"
        breadcrumbs={[{ label: 'Platform Super Admin', to: '/platform' }, { label: 'Global Users' }]}
      />

      <DataTable
        data={filteredUsers}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search user name, email, or role..."
        searchFilter={(r, q) =>
          r.fullName.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q) ||
          r.role.toLowerCase().includes(q)
        }
        toolbarExtra={
          <select
            aria-label="Filter users by tenant"
            value={tenantFilter}
            onChange={(e) => setTenantFilter(e.target.value)}
            className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1.5 text-xs"
          >
            <option value="ALL">All Loaded Tenants</option>
            {tenants.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        }
        columns={[
          {
            key: 'user',
            header: 'User',
            sortable: true,
            sortValue: (r) => r.fullName,
            render: (r) => (
              <div>
                <div className="font-medium">{r.fullName}</div>
                <div className="font-mono text-[11px] text-light-on-surface-variant">{r.email}</div>
              </div>
            ),
          },
          {
            key: 'tenant',
            header: 'Tenant',
            render: (r) => <span className="text-xs">{tenantMap.get(r.tenantId) ?? r.tenantId}</span>,
          },
          { key: 'role', header: 'Role', render: (r) => <span className="text-xs font-medium">{r.role}</span> },
          { key: 'scope', header: 'Warehouse Scope', render: (r) => <span className="text-xs">{r.warehouseScope}</span> },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'act',
            header: 'Security Actions',
            align: 'right',
            render: (r) => (
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await revokeTenantUserSessions(r.id);
                    if (ok) notify('Sessions Revoked', `Revoked active JWT sessions for ${r.email}.`, 'warning');
                  }}
                  className="px-2 py-1 rounded border border-light-outline-variant text-xs whitespace-nowrap"
                >
                  Revoke Sessions
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await toggleTenantUserStatus(r.id);
                    if (ok) notify('Status Changed', `Updated access status for ${r.fullName}.`, 'info');
                  }}
                  className="px-2 py-1 rounded border border-light-outline-variant text-xs whitespace-nowrap"
                >
                  {r.status === 'SUSPENDED' ? 'Restore' : 'Suspend'}
                </button>
              </div>
            ),
          },
        ]}
      />

      {pendingInvites.length > 0 && (
        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5 space-y-3">
          <h3 className="font-headline text-sm font-semibold">Issued Client Administrator Invitations</h3>
          <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-xs">
            {pendingInvites.map((inv) => (
              <div key={inv.token} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-medium">{inv.tenantName}</span> ·{' '}
                  <span className="font-mono">{inv.adminEmail}</span> ({inv.plan})
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={inv.acceptedAt ? 'ACTIVE' : 'PENDING'} />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(`${window.location.origin}/accept-invite?token=${inv.token}`);
                      notify('Copied', 'Activation link copied to clipboard.', 'info');
                    }}
                    className="px-2 py-1 rounded border border-light-outline-variant text-[11px]"
                  >
                    Copy Link
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const PlatformBillingPage: React.FC = () => {
  const { tenants, notify } = useApp();

  const invoiceRows = useMemo(
    () =>
      tenants.map((t, idx) => ({
        id: `inv-${t.id}`,
        invoiceNumber: `NX-INV-2026-${String(1040 + idx)}`,
        tenantName: t.name,
        plan: t.plan,
        amount: t.mrr,
        billingCycle: 'Dec 2026',
        status: t.status === 'ACTIVE' ? 'PAID' : 'OVERDUE',
      })),
    [tenants]
  );

  const totalBilled = invoiceRows.reduce((s, r) => s + r.amount, 0);
  const collected = invoiceRows.filter((r) => r.status === 'PAID').reduce((s, r) => s + r.amount, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Platform Billing & SaaS Invoices"
        subtitle="Monthly subscription billing schedule derived from active tenant plan contracts"
        breadcrumbs={[{ label: 'Platform Super Admin', to: '/platform' }, { label: 'Billing & Invoices' }]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title="Current Cycle Billed" value={`$${totalBilled.toLocaleString()}`} subtitle={`${invoiceRows.length} tenant accounts`} />
        <KpiCard title="Collected MRR" value={`$${collected.toLocaleString()}`} subtitle="Active tenant subscriptions" />
        <KpiCard title="At-Risk / Suspended" value={`$${(totalBilled - collected).toLocaleString()}`} subtitle="Suspended tenant balance" />
      </div>

      <DataTable
        data={invoiceRows}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search invoice number or tenant..."
        searchFilter={(r, q) =>
          r.invoiceNumber.toLowerCase().includes(q) || r.tenantName.toLowerCase().includes(q)
        }
        onExportCsv={(rows) => {
          const csv = [
            'InvoiceNumber,Tenant,Plan,Cycle,AmountUSD,Status',
            ...rows.map((r) => `"${r.invoiceNumber}","${r.tenantName}","${r.plan}","${r.billingCycle}",${r.amount},"${r.status}"`),
          ].join('\n');
          const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'nexus-platform-invoices.csv';
          a.click();
          URL.revokeObjectURL(url);
          notify('Invoices Exported', `Exported ${rows.length} billing records.`, 'success');
        }}
        columns={[
          { key: 'inv', header: 'Invoice #', render: (r) => <span className="font-mono text-xs font-medium">{r.invoiceNumber}</span> },
          { key: 'tenant', header: 'Client Tenant', render: (r) => <span className="font-medium">{r.tenantName}</span> },
          { key: 'plan', header: 'Tier', render: (r) => r.plan },
          { key: 'cycle', header: 'Billing Period', render: (r) => r.billingCycle },
          { key: 'amt', header: 'Amount', align: 'right', render: (r) => <span className="font-mono font-semibold tabular-nums">${r.amount.toLocaleString()}</span> },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />
    </div>
  );
};

export const UsageConsumptionPage: React.FC = () => {
  const { tenants } = useApp();
  const { theme } = useTheme();

  const chartData = useMemo(
    () =>
      tenants.map((t) => ({
        name: t.code,
        orders: t.monthlyOrders,
        quotaPct: Math.min(100, Math.round((t.monthlyOrders / Math.max(1, t.orderQuota)) * 100)),
      })),
    [tenants]
  );

  const tooltipStyle =
    theme === 'dark'
      ? { backgroundColor: '#1E293B', border: '1px solid #2D3B50', color: '#F1F5F9', borderRadius: 8, fontSize: 12 }
      : { backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', color: '#0F172A', borderRadius: 8, fontSize: 12 };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Usage & Quota Consumption"
        subtitle="Monitor real-time monthly order volume, seat saturation, and module footprint across every tenant"
        breadcrumbs={[{ label: 'Platform Super Admin', to: '/platform' }, { label: 'Usage & Consumption' }]}
      />

      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5">
        <h3 className="font-headline text-sm font-semibold mb-4">Monthly Order Volume by Tenant</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.25} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="orders" fill="#1A73E8" radius={[4, 4, 0, 0]} name="Monthly Orders" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <DataTable
        data={tenants}
        keyExtractor={(r) => r.id}
        columns={[
          { key: 'name', header: 'Tenant', render: (r) => <span className="font-medium">{r.name}</span> },
          { key: 'plan', header: 'Plan', render: (r) => r.plan },
          {
            key: 'orders',
            header: 'Order Quota Usage',
            render: (r) => {
              const pct = Math.min(100, Math.round((r.monthlyOrders / Math.max(1, r.orderQuota)) * 100));
              return (
                <div className="flex items-center gap-3">
                  <div className="w-32 h-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
                    <div className={`h-full ${pct >= 85 ? 'bg-warning' : 'bg-brand-primary'}`} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="font-mono text-xs tabular-nums">
                    {pct}% ({r.monthlyOrders.toLocaleString()}/{r.orderQuota.toLocaleString()})
                  </span>
                </div>
              );
            },
          },
          {
            key: 'seats',
            header: 'Seat Utilization',
            align: 'right',
            render: (r) => <span className="font-mono text-xs tabular-nums">{r.activeUsers} / {r.seatLimit}</span>,
          },
          {
            key: 'mods',
            header: 'Enabled Modules',
            align: 'right',
            render: (r) => <span className="font-mono text-xs tabular-nums">{r.enabledModules.length}</span>,
          },
        ]}
      />
    </div>
  );
};

export const PlatformIntegrationsPage: React.FC = () => {
  const { webhooks, domainEvents, retryWebhook, notify } = useApp();
  const failedHooks = webhooks.filter((w) => w.status === 'FAILED').length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Platform Integrations & Event Bus Governance"
        subtitle="Inspect outbound webhook delivery health, dead-letter retries, and Kafka event outbox throughput"
        breadcrumbs={[{ label: 'Platform Super Admin', to: '/platform' }, { label: 'Integrations' }]}
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title="Registered Webhooks" value={String(webhooks.length)} subtitle="SSRF-protected outbound relays" />
        <KpiCard title="Failed / DLQ Connectors" value={String(failedHooks)} subtitle="Requires retry or endpoint verification" />
        <KpiCard title="Recent Domain Events" value={String(domainEvents.length)} subtitle="Streamed via Kafka outbox & SSE" />
      </div>
      <DataTable
        data={webhooks}
        keyExtractor={(r) => r.id}
        columns={[
          { key: 'name', header: 'Connector', render: (r) => <span className="font-medium">{r.name}</span> },
          { key: 'event', header: 'Topic', render: (r) => <span className="font-mono text-xs text-brand-primary dark:text-dark-primary">{r.event}</span> },
          { key: 'url', header: 'Endpoint', render: (r) => <span className="font-mono text-xs">{r.url}</span> },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'act',
            header: 'Action',
            align: 'right',
            render: (r) =>
              r.status === 'FAILED' ? (
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await retryWebhook(r.id);
                    if (ok) notify('Webhook Retried', `${r.name} replayed cleanly.`, 'success');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-brand-primary text-white text-xs font-medium"
                >
                  <RefreshCw className="w-3 h-3" /> Retry DLQ
                </button>
              ) : (
                <span className="text-xs text-light-on-surface-variant">{r.lastDelivery}</span>
              ),
          },
        ]}
      />
    </div>
  );
};

export const PlatformAuditLogsPage: React.FC = () => {
  const { auditLogs, notify } = useApp();
  const [logs, setLogs] = useState<AdminAuditEntry[]>(auditLogs);
  const [loading, setLoading] = useState(false);
  const [severity, setSeverity] = useState<string>('ALL');

  useEffect(() => {
    let active = true;
    setLoading(true);
    platformApi
      .listAuditLogs()
      .then((res) => {
        if (active && res.length > 0) setLogs(res);
      })
      .catch(() => {
        if (active) setLogs(auditLogs);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [auditLogs]);

  const filtered = useMemo(
    () => (severity === 'ALL' ? logs : logs.filter((l) => l.severity === severity)),
    [logs, severity]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Platform Governance Audit Logs"
        subtitle="Immutable trail of tenant provisioning, impersonation sessions, RBAC changes, and subscription updates"
        breadcrumbs={[{ label: 'Platform Super Admin', to: '/platform' }, { label: 'Audit Logs' }]}
      />
      <DataTable
        data={filtered}
        loading={loading}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search action, actor email, role, or target..."
        searchFilter={(r, q) =>
          r.action.toLowerCase().includes(q) ||
          r.actorEmail.toLowerCase().includes(q) ||
          r.target.toLowerCase().includes(q)
        }
        onExportCsv={(rows) => {
          const csv = [
            'Timestamp,Severity,Action,ActorEmail,ActorRole,Target',
            ...rows.map((r) => `"${r.timestamp}","${r.severity}","${r.action}","${r.actorEmail}","${r.actorRole}","${r.target.replace(/"/g, '""')}"`),
          ].join('\n');
          const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'nexus-platform-audit.csv';
          a.click();
          URL.revokeObjectURL(url);
          notify('Audit Log Exported', `Downloaded ${rows.length} platform governance records.`, 'success');
        }}
        toolbarExtra={
          <select
            aria-label="Filter audit logs by severity"
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1.5 text-xs"
          >
            <option value="ALL">All Categories</option>
            <option value="GOVERNANCE">GOVERNANCE</option>
            <option value="SECURITY">SECURITY</option>
            <option value="INFO">INFO</option>
          </select>
        }
        columns={[
          { key: 'ts', header: 'Timestamp', render: (r) => <span className="font-mono text-xs tabular-nums whitespace-nowrap">{r.timestamp}</span> },
          { key: 'action', header: 'Action', render: (r) => <span className="font-mono text-xs font-semibold text-brand-primary dark:text-dark-primary">{r.action}</span> },
          { key: 'actor', header: 'Actor', render: (r) => `${r.actorEmail} (${r.actorRole})` },
          { key: 'target', header: 'Target Details', render: (r) => <span className="text-xs">{r.target}</span> },
          { key: 'sev', header: 'Category', render: (r) => <StatusBadge status={r.severity} /> },
        ]}
      />
    </div>
  );
};

export const SystemHealthPage: React.FC = () => {
  const { sseConnected, tenants, webhooks, notify } = useApp();
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [apiStatus, setApiStatus] = useState<'CHECKING' | 'HEALTHY' | 'DEGRADED'>('CHECKING');

  const runProbe = async () => {
    setApiStatus('CHECKING');
    const t0 = performance.now();
    try {
      await authApi.me();
      setLatencyMs(Math.round(performance.now() - t0));
      setApiStatus('HEALTHY');
    } catch {
      setLatencyMs(null);
      setApiStatus('DEGRADED');
    }
  };

  useEffect(() => {
    void runProbe();
  }, []);

  const failedWebhooks = webhooks.filter((w) => w.status === 'FAILED').length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Platform System Health"
        subtitle="Live backend API responsiveness, SSE event stream connectivity, and tenant fleet availability"
        breadcrumbs={[{ label: 'Platform Super Admin', to: '/platform' }, { label: 'System Health' }]}
        actions={
          <button
            type="button"
            onClick={async () => {
              await runProbe();
              notify('Health Check Complete', 'Probed live Spring Boot API gateway.', 'info');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Re-Check Gateway
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard title="API Gateway Status" value={apiStatus} subtitle={latencyMs != null ? `${latencyMs}ms round-trip (/auth/me)` : 'Checking endpoint'} />
        <KpiCard title="Live SSE Event Stream" value={sseConnected ? 'CONNECTED' : 'STANDBY'} subtitle="/api/v1/events/stream" />
        <KpiCard title="Active Tenants" value={`${tenants.filter((t) => t.status === 'ACTIVE').length}/${tenants.length}`} subtitle="Multi-tenant isolation active" />
        <KpiCard title="Webhook DLQ Errors" value={String(failedWebhooks)} subtitle={failedWebhooks === 0 ? 'All endpoints nominal' : 'Action required in Integrations'} />
      </div>

      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5 space-y-3 text-xs">
        <div className="flex items-center gap-2 font-headline text-sm font-semibold">
          <Activity className="w-4 h-4 text-brand-primary" /> Verified Service Endpoints
        </div>
        <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
          {[
            { name: 'Spring Boot Core API (/api/v1)', status: apiStatus === 'HEALTHY' ? 'HEALTHY' : 'PENDING', detail: latencyMs != null ? `Live response in ${latencyMs}ms` : 'Probing...' },
            { name: 'Real-Time Event Stream (SSE)', status: sseConnected ? 'HEALTHY' : 'PENDING', detail: sseConnected ? 'Subscribed to live domain event stream' : 'Paused or reconnecting' },
            { name: 'JWT Refresh Rotation & RBAC Guard', status: 'HEALTHY', detail: 'Active bearer interception & reuse protection' },
            { name: 'Webhook Outbox Relays', status: failedWebhooks === 0 ? 'HEALTHY' : 'WARNING', detail: `${webhooks.length - failedWebhooks}/${webhooks.length} connectors healthy` },
          ].map((svc) => (
            <div key={svc.name} className="py-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-medium text-light-on-surface dark:text-dark-on-surface">{svc.name}</div>
                <div className="text-light-on-surface-variant">{svc.detail}</div>
              </div>
              <StatusBadge status={svc.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const PlatformSettingsPage: React.FC = () => {
  const { notify } = useApp();
  const [defaultRegion, setDefaultRegion] = useState('us-east-1');
  const [requireApproval, setRequireApproval] = useState(true);
  const [enforceMfaNewTenants, setEnforceMfaNewTenants] = useState(true);
  const [ssrfProtection, setSsrfProtection] = useState(true);

  return (
    <div className="space-y-5 max-w-2xl">
      <PageHeader
        title="Platform Global Settings"
        subtitle="Configure default multi-tenant provisioning policies, security baselines, and registration governance"
        breadcrumbs={[{ label: 'Platform Super Admin', to: '/platform' }, { label: 'Platform Settings' }]}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          notify('Platform Policies Saved', 'Updated global provisioning and security defaults.', 'success');
        }}
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-6 space-y-5"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Default Data Residency Region for New Tenants</label>
          <select
            value={defaultRegion}
            onChange={(e) => setDefaultRegion(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono"
          >
            <option value="us-east-1">us-east-1 (US East — Virginia)</option>
            <option value="us-west-2">us-west-2 (US West — Oregon)</option>
            <option value="eu-central-1">eu-central-1 (EU Central — Frankfurt)</option>
            <option value="ap-south-1">ap-south-1 (Asia Pacific — Mumbai)</option>
            <option value="ap-southeast-1">ap-southeast-1 (Asia Pacific — Singapore)</option>
          </select>
        </div>

        <div className="space-y-3">
          <label className="flex items-center justify-between p-3.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
            <div>
              <div className="text-xs font-semibold">Manual Super Admin Approval for Public Registrations</div>
              <div className="text-[11px] text-light-on-surface-variant">
                Never auto-activate tenants from public signup; require onboarding review
              </div>
            </div>
            <input type="checkbox" checked={requireApproval} onChange={(e) => setRequireApproval(e.target.checked)} className="rounded text-brand-primary" />
          </label>
          <label className="flex items-center justify-between p-3.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
            <div>
              <div className="text-xs font-semibold">Mandate MFA on Newly Provisioned Tenants</div>
              <div className="text-[11px] text-light-on-surface-variant">
                Default MFA enforcement ON in Stage 3 of the Tenant Provisioning Wizard
              </div>
            </div>
            <input type="checkbox" checked={enforceMfaNewTenants} onChange={(e) => setEnforceMfaNewTenants(e.target.checked)} className="rounded text-brand-primary" />
          </label>
          <label className="flex items-center justify-between p-3.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
            <div>
              <div className="text-xs font-semibold">Strict Outbound Webhook SSRF Guard</div>
              <div className="text-[11px] text-light-on-surface-variant">
                Block private RFC1918 and cloud metadata IPs on webhook registrations
              </div>
            </div>
            <input type="checkbox" checked={ssrfProtection} onChange={(e) => setSsrfProtection(e.target.checked)} className="rounded text-brand-primary" />
          </label>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-semibold hover:bg-brand-secondary"
        >
          <ShieldCheck className="w-4 h-4" /> Save Platform Policies
        </button>
      </form>
    </div>
  );
};

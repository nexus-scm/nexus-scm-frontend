import type { TenantModuleKey, TenantRecord } from '../types/domain';

export type OnboardingStage =
  | 'NEW'
  | 'LEAD_REVIEW'
  | 'DEMO_SCHEDULED'
  | 'PROPOSAL_SENT'
  | 'APPROVED'
  | 'PROVISIONED'
  | 'GO_LIVE'
  | 'REJECTED';

export interface OnboardingChecklistItem {
  id: string;
  label: string;
  completed: boolean;
}

export interface OnboardingRequestRecord {
  id: string;
  referenceNumber: string;
  companyName: string;
  businessEmail: string;
  phone: string;
  website: string;
  industry: string;
  estimatedMonthlyOrders: number;
  warehouseCount: number;
  expectedUsers: number;
  requestedModules: TenantModuleKey[];
  requirements: string;
  stage: OnboardingStage;
  submittedAt: string;
  updatedAt: string;
  demoDate?: string;
  demoOwner?: string;
  proposalTier?: TenantRecord['plan'];
  proposalMonthlyPrice?: number;
  proposalNotes?: string;
  rejectionReason?: string;
  provisionedTenantId?: string;
  provisionedTenantCode?: string;
  inviteToken?: string;
  checklist: OnboardingChecklistItem[];
}

export interface SalesInquiryRecord {
  id: string;
  referenceNumber: string;
  type: 'DEMO' | 'SALES';
  fullName: string;
  companyName: string;
  businessEmail: string;
  phone: string;
  preferredDate?: string;
  monthlyOrders?: string;
  message: string;
  submittedAt: string;
}

export interface TenantExtendedConfig {
  tenantId: string;
  logoUrl?: string;
  locale: string;
  timezone: string;
  currency: 'USD' | 'EUR' | 'GBP' | 'INR' | 'SGD';
  dateFormat: 'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD/MM/YYYY';
  defaultCarrier?: string;
  autoAllocateOrders?: boolean;
  fefoStrictMode?: boolean;
  blindCycleCounts?: boolean;
}

export interface ClientOnboardingProgress {
  tenantId: string;
  currentStepIndex: number;
  completedStepIds: string[];
  companyProfile: {
    legalName: string;
    taxId: string;
    supportEmail: string;
    headquarters: string;
  };
  locations: Array<{ name: string; city: string; type: 'HQ' | 'HUB' | 'STORE' }>;
  operationalConfig: {
    timezone: string;
    currency: 'USD' | 'EUR' | 'GBP' | 'INR' | 'SGD';
    locale: string;
    dateFormat: 'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD/MM/YYYY';
    workingHours: string;
  };
  orderPreferences: {
    autoAllocate: boolean;
    allowSplitShipment: boolean;
    defaultSlaHours: number;
    backorderPolicy: 'HOLD_EXCEPTION' | 'AUTO_SPLIT' | 'CANCEL_SHORTAGE';
  };
  inventorySettings: {
    fefoEnforcement: boolean;
    blindCycleCounts: boolean;
    defaultSafetyBufferPct: number;
    negativeStockBlocked: boolean;
  };
  isCompleted: boolean;
  updatedAt: string;
}

export interface PendingAdminInvite {
  token: string;
  tenantId: string;
  tenantName: string;
  tenantCode: string;
  adminEmail: string;
  adminName: string;
  plan: TenantRecord['plan'];
  createdAt: string;
  acceptedAt?: string;
}

const ONBOARDING_REQUESTS_KEY = 'nexus_saas_onboarding_requests_v1';
const SALES_INQUIRIES_KEY = 'nexus_saas_sales_inquiries_v1';
const TENANT_EXT_CONFIG_KEY = 'nexus_tenant_extended_config_v1';
const CLIENT_ONBOARDING_KEY = 'nexus_client_onboarding_progress_v1';
const PENDING_INVITES_KEY = 'nexus_pending_admin_invites_v1';

const DEFAULT_CHECKLIST: OnboardingChecklistItem[] = [
  { id: 'chk-1', label: 'Tenant database & workspace provisioned', completed: false },
  { id: 'chk-2', label: 'Subscription tier & module entitlements configured', completed: false },
  { id: 'chk-3', label: 'White-label branding & custom domain verified', completed: false },
  { id: 'chk-4', label: 'Client Administrator invited & MFA enforced', completed: false },
  { id: 'chk-5', label: 'Initial warehouses, bins & master SKUs validated', completed: false },
  { id: 'chk-6', label: 'Production go-live sign-off approved', completed: false },
];

const SEED_ONBOARDING_REQUESTS: OnboardingRequestRecord[] = [
  {
    id: 'onb-seed-1',
    referenceNumber: 'NX-REG-84102',
    companyName: 'Apex OmniLogistics Ltd.',
    businessEmail: 'ops.director@apexomnilogistics.com',
    phone: '+1 (312) 555-0194',
    website: 'https://apexomnilogistics.com',
    industry: '3PL & Cold-Chain Distribution',
    estimatedMonthlyOrders: 185000,
    warehouseCount: 6,
    expectedUsers: 90,
    requestedModules: ['OMS', 'IMS', 'WMS', 'TMS', 'PROCUREMENT', 'RETURNS', 'BILLING_3PL', 'ANALYTICS'],
    requirements: 'Need multi-client 3PL billing, FEFO lot quarantine for pharma SKUs, and RF handheld pack-ship validation.',
    stage: 'LEAD_REVIEW',
    submittedAt: '2026-12-13 14:20 UTC',
    updatedAt: '2026-12-14 09:10 UTC',
    checklist: DEFAULT_CHECKLIST.map((c) => ({ ...c })),
  },
  {
    id: 'onb-seed-2',
    referenceNumber: 'NX-REG-84119',
    companyName: 'Verve Apparel Group',
    businessEmail: 'it@verveapparel.co',
    phone: '+44 20 7946 0821',
    website: 'https://verveapparel.co',
    industry: 'Omnichannel Retail & Apparel',
    estimatedMonthlyOrders: 65000,
    warehouseCount: 3,
    expectedUsers: 45,
    requestedModules: ['OMS', 'IMS', 'WMS', 'TMS', 'PIM', 'RETURNS', 'ANALYTICS'],
    requirements: 'Looking to unify Shopify, Amazon EU, and 18 retail stores for BOPIS and Ship-from-Store.',
    stage: 'DEMO_SCHEDULED',
    demoDate: '2026-12-18 15:00 UTC',
    demoOwner: 'Enterprise Solutions Team',
    submittedAt: '2026-12-11 11:05 UTC',
    updatedAt: '2026-12-14 16:45 UTC',
    checklist: DEFAULT_CHECKLIST.map((c) => ({ ...c })),
  },
  {
    id: 'onb-seed-3',
    referenceNumber: 'NX-REG-84077',
    companyName: 'Meridian MedTech Supply',
    businessEmail: 'vp.ops@meridianmedtech.io',
    phone: '+1 (617) 555-0148',
    website: 'https://meridianmedtech.io',
    industry: 'Medical Devices & Healthcare',
    estimatedMonthlyOrders: 240000,
    warehouseCount: 8,
    expectedUsers: 140,
    requestedModules: ['OMS', 'IMS', 'WMS', 'TMS', 'PROCUREMENT', 'RETURNS', 'ANALYTICS', 'AI_COPILOT', 'WORKFLOWS'],
    requirements: 'Strict audit trail, SAML 2.0 SSO, blind cycle counts, and automated Kafka ERP outbox.',
    stage: 'APPROVED',
    demoDate: '2026-12-09 16:00 UTC',
    demoOwner: 'Enterprise Solutions Team',
    proposalTier: 'Enterprise',
    proposalMonthlyPrice: 14500,
    proposalNotes: 'Annual enterprise contract approved with full 11-module entitlement bundle.',
    submittedAt: '2026-12-06 08:30 UTC',
    updatedAt: '2026-12-15 07:15 UTC',
    checklist: DEFAULT_CHECKLIST.map((c) => ({ ...c })),
  },
];

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

function formatNowUtc(): string {
  return new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
}

export const onboardingLifecycleStore = {
  // Public Registration Requests
  listRequests(): OnboardingRequestRecord[] {
    const stored = safeRead<OnboardingRequestRecord[] | null>(ONBOARDING_REQUESTS_KEY, null);
    if (!stored) {
      safeWrite(ONBOARDING_REQUESTS_KEY, SEED_ONBOARDING_REQUESTS);
      return SEED_ONBOARDING_REQUESTS;
    }
    return stored;
  },

  submitCompanyRegistration(
    input: Omit<
      OnboardingRequestRecord,
      'id' | 'referenceNumber' | 'stage' | 'submittedAt' | 'updatedAt' | 'checklist'
    >
  ): OnboardingRequestRecord {
    const now = formatNowUtc();
    const refNum = `NX-REG-${Math.floor(10000 + Math.random() * 89999)}`;
    const record: OnboardingRequestRecord = {
      ...input,
      id: `onb-${Date.now()}`,
      referenceNumber: refNum,
      stage: 'NEW',
      submittedAt: now,
      updatedAt: now,
      checklist: DEFAULT_CHECKLIST.map((c) => ({ ...c })),
    };
    const all = [record, ...this.listRequests()];
    safeWrite(ONBOARDING_REQUESTS_KEY, all);
    return record;
  },

  updateRequest(id: string, patch: Partial<OnboardingRequestRecord>): OnboardingRequestRecord | null {
    const all = this.listRequests();
    let updated: OnboardingRequestRecord | null = null;
    const next = all.map((r) => {
      if (r.id !== id) return r;
      updated = { ...r, ...patch, updatedAt: formatNowUtc() };
      return updated;
    });
    safeWrite(ONBOARDING_REQUESTS_KEY, next);
    return updated;
  },

  // Demo & Sales Inquiries
  listInquiries(): SalesInquiryRecord[] {
    return safeRead<SalesInquiryRecord[]>(SALES_INQUIRIES_KEY, []);
  },

  submitInquiry(input: Omit<SalesInquiryRecord, 'id' | 'referenceNumber' | 'submittedAt'>): SalesInquiryRecord {
    const prefix = input.type === 'DEMO' ? 'NX-DEMO' : 'NX-SALES';
    const record: SalesInquiryRecord = {
      ...input,
      id: `inq-${Date.now()}`,
      referenceNumber: `${prefix}-${Math.floor(10000 + Math.random() * 89999)}`,
      submittedAt: formatNowUtc(),
    };
    safeWrite(SALES_INQUIRIES_KEY, [record, ...this.listInquiries()]);
    return record;
  },

  // Extended Tenant Branding & Localization Settings (locale, timezone, currency, logoUrl, dateFormat)
  getTenantExtendedConfig(tenantId: string): TenantExtendedConfig {
    const map = safeRead<Record<string, TenantExtendedConfig>>(TENANT_EXT_CONFIG_KEY, {});
    return (
      map[tenantId] ?? {
        tenantId,
        locale: 'en-US',
        timezone: 'America/New_York',
        currency: 'USD',
        dateFormat: 'YYYY-MM-DD',
        autoAllocateOrders: true,
        fefoStrictMode: true,
        blindCycleCounts: true,
      }
    );
  },

  saveTenantExtendedConfig(config: TenantExtendedConfig): TenantExtendedConfig {
    const map = safeRead<Record<string, TenantExtendedConfig>>(TENANT_EXT_CONFIG_KEY, {});
    map[config.tenantId] = config;
    safeWrite(TENANT_EXT_CONFIG_KEY, map);
    return config;
  },

  // Client First-Login Onboarding Wizard Progress
  getClientOnboarding(tenantId: string, tenantName?: string): ClientOnboardingProgress {
    const map = safeRead<Record<string, ClientOnboardingProgress>>(CLIENT_ONBOARDING_KEY, {});
    return (
      map[tenantId] ?? {
        tenantId,
        currentStepIndex: 0,
        completedStepIds: [],
        companyProfile: {
          legalName: tenantName || '',
          taxId: '',
          supportEmail: '',
          headquarters: '',
        },
        locations: [{ name: 'Primary Headquarters', city: 'New York, US', type: 'HQ' }],
        operationalConfig: {
          timezone: 'America/New_York',
          currency: 'USD',
          locale: 'en-US',
          dateFormat: 'YYYY-MM-DD',
          workingHours: '08:00 - 18:00 Local',
        },
        orderPreferences: {
          autoAllocate: true,
          allowSplitShipment: true,
          defaultSlaHours: 24,
          backorderPolicy: 'HOLD_EXCEPTION',
        },
        inventorySettings: {
          fefoEnforcement: true,
          blindCycleCounts: true,
          defaultSafetyBufferPct: 10,
          negativeStockBlocked: true,
        },
        isCompleted: false,
        updatedAt: formatNowUtc(),
      }
    );
  },

  saveClientOnboarding(progress: ClientOnboardingProgress): ClientOnboardingProgress {
    const map = safeRead<Record<string, ClientOnboardingProgress>>(CLIENT_ONBOARDING_KEY, {});
    const saved = { ...progress, updatedAt: formatNowUtc() };
    map[progress.tenantId] = saved;
    safeWrite(CLIENT_ONBOARDING_KEY, map);
    return saved;
  },

  // Client Admin Invitations (bridges Super Admin provisioning -> Client Admin invite acceptance)
  listPendingInvites(): PendingAdminInvite[] {
    return safeRead<PendingAdminInvite[]>(PENDING_INVITES_KEY, []);
  },

  createAdminInvite(input: Omit<PendingAdminInvite, 'token' | 'createdAt'>): PendingAdminInvite {
    const token = `inv_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    const record: PendingAdminInvite = {
      ...input,
      token,
      createdAt: formatNowUtc(),
    };
    safeWrite(PENDING_INVITES_KEY, [record, ...this.listPendingInvites()]);
    return record;
  },

  getInviteByToken(token: string): PendingAdminInvite | null {
    return this.listPendingInvites().find((i) => i.token === token) ?? null;
  },

  markInviteAccepted(token: string): PendingAdminInvite | null {
    const all = this.listPendingInvites();
    let accepted: PendingAdminInvite | null = null;
    const next = all.map((i) => {
      if (i.token !== token) return i;
      accepted = { ...i, acceptedAt: formatNowUtc() };
      return accepted;
    });
    safeWrite(PENDING_INVITES_KEY, next);
    return accepted;
  },
};

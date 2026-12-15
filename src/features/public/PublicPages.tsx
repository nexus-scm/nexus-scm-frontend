import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Building2, Check, CheckCircle2, Mail, ShieldCheck } from 'lucide-react';
import { PLAN_DEFAULTS, TENANT_MODULE_CATALOG } from '../../constants/moduleCatalog';
import {
  onboardingLifecycleStore,
  type OnboardingRequestRecord,
  type SalesInquiryRecord,
} from '../../services/onboardingLifecycleStore';
import type { TenantModuleKey } from '../../types/domain';
import heroWarehouseImg from '../../assets/images/hero_scm_warehouse_1797353466678.jpg';
import controlTowerImg from '../../assets/images/feature_control_tower_1797353466991.jpg';

const INDUSTRIES = [
  'Omnichannel Retail & Apparel',
  '3PL & Contract Logistics',
  'Pharmaceuticals & Cold-Chain',
  'Consumer Electronics & Hardware',
  'Food, Beverage & FMCG',
  'Industrial & B2B Distribution',
  'E-Commerce & D2C Brands',
];

const PublicShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 backdrop-blur border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/welcome"
            className="font-headline text-lg font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface whitespace-nowrap shrink-0"
          >
            Nexus SCM Cloud
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <Link to="/welcome" className="hover:text-light-on-surface dark:hover:text-dark-on-surface hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Platform
            </Link>
            <Link to="/request-demo" className="hover:text-light-on-surface dark:hover:text-dark-on-surface hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Request Demo
            </Link>
            <Link to="/contact-sales" className="hover:text-light-on-surface dark:hover:text-dark-on-surface hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Contact Sales
            </Link>
            <Link to="/login" className="hover:text-light-on-surface dark:hover:text-dark-on-surface hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Sign In
            </Link>
          </nav>

          <div className="flex items-center shrink-0">
            <Link
              to="/register"
              className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-semibold hover:bg-brand-secondary whitespace-nowrap shrink-0"
            >
              Register Company
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <div className="space-y-1">
            <div className="font-headline text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              Nexus SCM Cloud
            </div>
            <p>Multi-tenant enterprise OMS, IMS, WMS, TMS, and 3PL supply chain control plane.</p>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/register" className="hover:text-light-on-surface dark:hover:text-dark-on-surface">
              Register Company
            </Link>
            <Link to="/request-demo" className="hover:text-light-on-surface dark:hover:text-dark-on-surface">
              Request Demo
            </Link>
            <Link to="/contact-sales" className="hover:text-light-on-surface dark:hover:text-dark-on-surface">
              Contact Sales
            </Link>
            <Link to="/accept-invite" className="hover:text-light-on-surface dark:hover:text-dark-on-surface">
              Accept Admin Invite
            </Link>
            <Link to="/login" className="hover:text-light-on-surface dark:hover:text-dark-on-surface font-medium text-brand-primary dark:text-dark-primary">
              Customer &amp; Admin Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export const PublicLandingPage: React.FC = () => {
  const [heroError, setHeroError] = useState(false);
  const [towerError, setTowerError] = useState(false);

  return (
    <PublicShell>
      {/* Hero Section — Balanced 2-Column Split */}
      <section className="max-w-7xl mx-auto px-6 pt-12 pb-14 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Enterprise Supply Chain SaaS · Multi-Tenant OMS, IMS, WMS &amp; TMS
            </div>
            <h1 className="font-headline text-4xl lg:text-[52px] font-bold tracking-tight leading-[1.08] text-light-on-surface dark:text-dark-on-surface">
              Orchestrate orders, warehouses, and carriers from one control plane.
            </h1>
            <p className="text-base text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed max-w-xl">
              Nexus SCM Cloud unifies distributed order routing, FEFO inventory ledgers, RF barcode pack-ship stations, carrier rate shopping, and 3PL billing with strict tenant isolation and real-time event streaming.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-brand-primary text-white text-sm font-semibold hover:bg-brand-secondary whitespace-nowrap"
              >
                Register Your Company <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/request-demo"
                className="px-5 py-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-sm font-medium hover:bg-light-surface-container-low whitespace-nowrap"
              >
                Schedule Walkthrough
              </Link>
              <Link
                to="/login"
                className="text-sm font-medium text-brand-primary dark:text-dark-primary hover:underline underline-offset-4 whitespace-nowrap"
              >
                Existing Customer Sign In
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
              {!heroError ? (
                <img
                  src={heroWarehouseImg}
                  alt="Automated high-bay enterprise fulfillment center with organized pallet racking and conveyors"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                  <Building2 className="w-10 h-10 text-brand-primary mb-3" />
                  <div className="font-headline text-base font-semibold">High-Throughput Fulfillment Operations</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Quantified Proof Strip */}
        <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-px bg-light-outline-variant dark:bg-dark-outline-variant border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
          {[
            { value: '18', label: 'Integrated SCM, WMS, TMS & Finance modules' },
            { value: '99.98%', label: 'Target enterprise multi-region uptime SLA' },
            { value: 'FEFO + RF', label: 'Lot-level expiry control & barcode scan validation' },
            { value: '100%', label: 'Tenant-isolated RBAC, module flags & audit logs' },
          ].map((metric) => (
            <div key={metric.label} className="bg-light-surface-container-lowest dark:bg-dark-surface-container p-6">
              <div className="font-headline text-2xl font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                {metric.value}
              </div>
              <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1.5 leading-relaxed">
                {metric.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Capabilities Asymmetric Section */}
      <section className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low py-16">
        <div className="max-w-7xl mx-auto px-6 space-y-10">
          <div className="max-w-2xl space-y-2">
            <div className="text-xs font-medium text-light-on-surface-variant">Platform Architecture</div>
            <h2 className="font-headline text-3xl font-bold tracking-tight">
              Built for high-volume omnichannel brands and 3PL operators.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-7 bg-light-surface dark:bg-dark-surface space-y-4">
              <div className="text-xs font-medium text-brand-primary dark:text-dark-primary">01. Fulfillment Execution</div>
              <h3 className="font-headline text-xl font-semibold">
                Distributed Order Management, Warehouse Waves &amp; RF Pack-Ship
              </h3>
              <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                Route incoming Shopify, Amazon, B2B EDI, and Store POS orders to the optimal fulfillment node. Split partial stock automatically, release warehouse pick waves, and enforce barcode scan-verification before sealing cartons and printing carrier AWBs.
              </p>
              <div className="pt-2 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs text-light-on-surface-variant border-t border-light-outline-variant dark:border-dark-outline-variant">
                <span>Split &amp; reroute DOM</span>
                <span>Yard &amp; GRN putaway</span>
                <span>RF overscan guard</span>
                <span>Carrier rate shopping</span>
                <span>NDR to RTO automation</span>
                <span>BOPIS &amp; Ship-from-Store</span>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container min-h-[260px]">
              {!towerError ? (
                <img
                  src={controlTowerImg}
                  alt="Enterprise supply chain control tower team overseeing port logistics"
                  referrerPolicy="no-referrer"
                  onError={() => setTowerError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-6 text-sm font-medium">
                  Global Supply Chain Control Tower
                </div>
              )}
            </div>

            {[
              {
                num: '02. Inventory & Quality',
                title: 'Unified ATP Ledger, FEFO Quarantine & Blind Cycle Counts',
                body: 'Protect channel buffers, block negative stock transactions, quarantine expiring pharma or cold-chain lots, and run auditable blind physical counts where system quantities stay hidden until supervisor approval.',
              },
              {
                num: '03. Finance & Procurement',
                title: '3-Way PO Matching, Marketplace Settlements & 3PL Billing',
                body: 'Convert safety-stock breaches into approved purchase orders, hand off ASNs to receiving docks, reconcile marketplace fee discrepancies, and bill 3PL clients across storage, handling, and freight lines.',
              },
              {
                num: '04. Enterprise Governance',
                title: 'Multi-Tenant Isolation, Live RBAC & Event-Driven Automation',
                body: 'Control module entitlements per tenant, enforce warehouse-scoped roles, stream live Kafka domain events via SSE, and orchestrate visual approval workflows without custom per-client code.',
              },
            ].map((item) => (
              <div
                key={item.num}
                className="lg:col-span-4 border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-6 bg-light-surface dark:bg-dark-surface space-y-2.5"
              >
                <div className="text-xs font-medium text-brand-primary dark:text-dark-primary">{item.num}</div>
                <h3 className="font-headline text-base font-semibold">{item.title}</h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Commercial Plans Comparison */}
      <section className="max-w-7xl mx-auto px-6 py-16 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="text-xs font-medium text-light-on-surface-variant">Commercial Plans</div>
            <h2 className="font-headline text-3xl font-bold tracking-tight">
              Modular licensing that scales with order volume.
            </h2>
          </div>
          <Link to="/contact-sales" className="text-xs font-semibold text-brand-primary dark:text-dark-primary hover:underline">
            Need custom volume pricing? Talk to Sales →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(['Starter', 'Growth', 'Enterprise'] as const).map((tier) => {
            const p = PLAN_DEFAULTS[tier];
            return (
              <div
                key={tier}
                className="border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-6 bg-light-surface-container-lowest dark:bg-dark-surface-container flex flex-col justify-between space-y-6"
              >
                <div className="space-y-4">
                  <div>
                    <div className="font-headline text-lg font-bold">{tier}</div>
                    <div className="text-xs text-light-on-surface-variant mt-0.5">{p.audience}</div>
                  </div>
                  <div className="font-headline text-3xl font-bold tabular-nums">
                    ${p.mrr.toLocaleString()}
                    <span className="text-xs font-normal text-light-on-surface-variant"> / month</span>
                  </div>
                  <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-light-on-surface-variant">Monthly Order Quota</span>
                      <span className="font-mono font-medium tabular-nums">{p.orderQuota.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-light-on-surface-variant">Included User Seats</span>
                      <span className="font-mono font-medium tabular-nums">{p.seatLimit}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-light-on-surface-variant">Fulfillment Nodes</span>
                      <span className="font-mono font-medium tabular-nums">Up to {p.warehouseLimit}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-light-on-surface-variant">Included Modules</span>
                      <span className="font-mono font-medium tabular-nums">{p.modules.length} modules</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-light-on-surface-variant">Availability</span>
                      <span className="font-medium">{p.sla}</span>
                    </div>
                  </div>
                </div>
                <Link
                  to={`/register?plan=${tier}`}
                  className="block text-center px-4 py-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold hover:border-brand-primary hover:text-brand-primary"
                >
                  Request {tier} Onboarding
                </Link>
              </div>
            );
          })}
        </div>
      </section>
    </PublicShell>
  );
};

export const RegisterCompanyPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const requestedPlan = searchParams.get('plan') as 'Starter' | 'Growth' | 'Enterprise' | null;

  const [companyName, setCompanyName] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [industry, setIndustry] = useState(INDUSTRIES[0]);
  const [estimatedMonthlyOrders, setEstimatedMonthlyOrders] = useState('50000');
  const [warehouseCount, setWarehouseCount] = useState('3');
  const [expectedUsers, setExpectedUsers] = useState('35');
  const [requestedModules, setRequestedModules] = useState<TenantModuleKey[]>(
    requestedPlan && PLAN_DEFAULTS[requestedPlan]
      ? PLAN_DEFAULTS[requestedPlan].modules
      : ['OMS', 'IMS', 'WMS', 'TMS', 'PROCUREMENT', 'RETURNS']
  );
  const [requirements, setRequirements] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<OnboardingRequestRecord | null>(null);

  const toggleModule = (code: TenantModuleKey) => {
    setRequestedModules((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !businessEmail.trim() || !businessEmail.includes('@')) {
      setValidationError('Enter a valid company name and business email address.');
      return;
    }
    if (!phone.trim() || phone.trim().length < 7) {
      setValidationError('Enter a valid contact phone number.');
      return;
    }
    if (requestedModules.length === 0) {
      setValidationError('Select at least one Nexus SCM module for your deployment.');
      return;
    }
    setValidationError(null);
    const created = onboardingLifecycleStore.submitCompanyRegistration({
      companyName: companyName.trim(),
      businessEmail: businessEmail.trim(),
      phone: phone.trim(),
      website: website.trim(),
      industry,
      estimatedMonthlyOrders: Math.max(100, Number(estimatedMonthlyOrders) || 10000),
      warehouseCount: Math.max(1, Number(warehouseCount) || 1),
      expectedUsers: Math.max(1, Number(expectedUsers) || 5),
      requestedModules,
      requirements: requirements.trim(),
    });
    setConfirmation(created);
  };

  return (
    <PublicShell>
      <div className="max-w-4xl mx-auto px-6 py-12">
        {confirmation ? (
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-8 space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-lg bg-[#E6F4EA] dark:bg-emerald-950/50 text-[#137333] dark:text-emerald-300 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="text-xs font-medium text-[#137333] dark:text-emerald-400">
                  Registration Received — Pending Platform Provisioning Review
                </div>
                <h1 className="font-headline text-2xl font-bold">
                  Thank you, {confirmation.companyName}.
                </h1>
                <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  Your onboarding application has been logged for Platform Super Admin verification. Isolated tenant workspaces are provisioned only after architecture review and commercial approval.
                </p>
              </div>
            </div>

            <div className="p-5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <div className="text-light-on-surface-variant">Registration Reference</div>
                <div className="font-mono text-base font-bold text-brand-primary dark:text-dark-primary mt-0.5">
                  {confirmation.referenceNumber}
                </div>
              </div>
              <div>
                <div className="text-light-on-surface-variant">Primary Contact</div>
                <div className="font-medium mt-0.5">{confirmation.businessEmail}</div>
              </div>
              <div>
                <div className="text-light-on-surface-variant">Current Status</div>
                <div className="font-mono font-semibold mt-0.5">Submitted for Review (NEW)</div>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="font-semibold">Requested Scope Summary</div>
              <div className="text-light-on-surface-variant">
                {confirmation.industry} · {confirmation.estimatedMonthlyOrders.toLocaleString()} orders/mo ·{' '}
                {confirmation.warehouseCount} warehouse(s) · {confirmation.expectedUsers} expected users ·{' '}
                {confirmation.requestedModules.join(', ')}
              </div>
            </div>

            <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-3">
              <Link
                to="/welcome"
                className="px-4 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low"
              >
                Return to Nexus Website
              </Link>
              <Link
                to="/login"
                className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-semibold hover:bg-brand-secondary"
              >
                Sign In to Platform Portal →
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="text-xs font-medium text-brand-primary dark:text-dark-primary">
                Enterprise Onboarding Application
              </div>
              <h1 className="font-headline text-3xl font-bold tracking-tight">Register Your Company</h1>
              <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-2xl">
                Tell us about your order volume, warehouse footprint, and required modules. Our Super Admin provisioning team will review your application, schedule a walkthrough, and provision your dedicated Nexus SCM Cloud tenant.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-7 space-y-6"
            >
              {validationError && (
                <div className="p-3 rounded-md bg-[#FCE8E6] dark:bg-rose-950/50 border border-rose-500/30 text-xs text-[#B91C1C] dark:text-rose-300">
                  {validationError}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Company Name *</label>
                  <input
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Northstar Cold-Chain Logistics Inc."
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Business Email *</label>
                  <input
                    type="email"
                    required
                    value={businessEmail}
                    onChange={(e) => setBusinessEmail(e.target.value)}
                    placeholder="vp.operations@company.com"
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (415) 555-0192"
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Company Website</label>
                  <input
                    type="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://company.com"
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="sm:col-span-2 lg:col-span-1">
                  <label className="block text-xs font-medium mb-1">Industry *</label>
                  <select
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
                  >
                    {INDUSTRIES.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Est. Monthly Orders *</label>
                  <input
                    type="number"
                    min={100}
                    required
                    value={estimatedMonthlyOrders}
                    onChange={(e) => setEstimatedMonthlyOrders(e.target.value)}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Number of Warehouses *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={warehouseCount}
                    onChange={(e) => setWarehouseCount(e.target.value)}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Expected Users *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={expectedUsers}
                    onChange={(e) => setExpectedUsers(e.target.value)}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium">Requested Modules * ({requestedModules.length} selected)</label>
                  <button
                    type="button"
                    onClick={() =>
                      setRequestedModules(
                        requestedModules.length === TENANT_MODULE_CATALOG.length
                          ? ['OMS', 'IMS', 'WMS', 'TMS']
                          : TENANT_MODULE_CATALOG.map((m) => m.code)
                      )
                    }
                    className="text-xs text-brand-primary dark:text-dark-primary hover:underline"
                  >
                    {requestedModules.length === TENANT_MODULE_CATALOG.length ? 'Select Core Only' : 'Select All Modules'}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {TENANT_MODULE_CATALOG.map((mod) => {
                    const checked = requestedModules.includes(mod.code);
                    return (
                      <label
                        key={mod.code}
                        className={`flex items-start gap-2.5 p-3 rounded-md border text-xs cursor-pointer ${
                          checked
                            ? 'border-brand-primary bg-light-primary-container/35 dark:bg-dark-primary-container/25'
                            : 'border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleModule(mod.code)}
                          className="mt-0.5 rounded text-brand-primary"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{mod.code}</div>
                          <div className="text-[11px] text-light-on-surface-variant line-clamp-2 mt-0.5">
                            {mod.name}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Business Requirements &amp; ERP / Channel Notes</label>
                <textarea
                  rows={3}
                  value={requirements}
                  onChange={(e) => setRequirements(e.target.value)}
                  placeholder="Describe your sales channels (Shopify, Amazon, EDI), carrier integrations, FEFO/lot needs, or 3PL billing requirements..."
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
                />
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <span className="text-xs text-light-on-surface-variant">
                  Submissions are reviewed by Nexus Platform Super Admins prior to tenant provisioning.
                </span>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-md bg-brand-primary text-white text-sm font-semibold hover:bg-brand-secondary whitespace-nowrap"
                >
                  Submit Company Registration
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </PublicShell>
  );
};

export const RequestDemoPage: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [monthlyOrders, setMonthlyOrders] = useState('25,000 - 100,000');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState<SalesInquiryRecord | null>(null);

  return (
    <PublicShell>
      <div className="max-w-2xl mx-auto px-6 py-12 space-y-6">
        <div className="space-y-2">
          <div className="text-xs font-medium text-brand-primary dark:text-dark-primary">Live Architecture Walkthrough</div>
          <h1 className="font-headline text-3xl font-bold tracking-tight">Request a Product Demo</h1>
          <p className="text-sm text-light-on-surface-variant">
            See OMS routing, RF barcode pack-ship, FEFO inventory control, and 3PL billing configured for your warehouse network.
          </p>
        </div>

        {submitted ? (
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-7 space-y-4">
            <div className="flex items-center gap-3 text-[#137333] dark:text-emerald-300 font-semibold text-sm">
              <CheckCircle2 className="w-5 h-5" /> Demo Request Logged ({submitted.referenceNumber})
            </div>
            <p className="text-xs text-light-on-surface-variant leading-relaxed">
              Our solutions engineering team received your request for <strong>{submitted.companyName}</strong> and will confirm the calendar invite at <strong>{submitted.businessEmail}</strong>.
            </p>
            <div className="flex gap-3 pt-2">
              <Link to="/register" className="px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-semibold">
                Start Company Registration
              </Link>
              <Link to="/welcome" className="px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">
                Back to Platform Overview
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(
                onboardingLifecycleStore.submitInquiry({
                  type: 'DEMO',
                  fullName: fullName.trim(),
                  companyName: companyName.trim(),
                  businessEmail: businessEmail.trim(),
                  phone: phone.trim(),
                  preferredDate,
                  monthlyOrders,
                  message: message.trim(),
                })
              );
            }}
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-7 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Full Name *</label>
                <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Company Name *</label>
                <input required value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Business Email *</label>
                <input type="email" required value={businessEmail} onChange={(e) => setBusinessEmail(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Phone *</label>
                <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Preferred Date</label>
                <input type="date" value={preferredDate} onChange={(e) => setPreferredDate(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Monthly Order Volume</label>
                <select value={monthlyOrders} onChange={(e) => setMonthlyOrders(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm">
                  <option value="Under 10,000">Under 10,000</option>
                  <option value="10,000 - 25,000">10,000 - 25,000</option>
                  <option value="25,000 - 100,000">25,000 - 100,000</option>
                  <option value="100,000 - 500,000">100,000 - 500,000</option>
                  <option value="500,000+">500,000+</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Workflows You Want to Focus On</label>
              <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="e.g., Wave picking, RF handheld scanning, multi-client 3PL billing, ERP Kafka webhooks..." className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end pt-2">
              <button type="submit" className="px-5 py-2.5 rounded-md bg-brand-primary text-white text-sm font-semibold hover:bg-brand-secondary">
                Schedule Demo
              </button>
            </div>
          </form>
        )}
      </div>
    </PublicShell>
  );
};

export const ContactSalesPage: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState<SalesInquiryRecord | null>(null);

  return (
    <PublicShell>
      <div className="max-w-2xl mx-auto px-6 py-12 space-y-6">
        <div className="space-y-2">
          <div className="text-xs font-medium text-brand-primary dark:text-dark-primary">Enterprise Commercial Team</div>
          <h1 className="font-headline text-3xl font-bold tracking-tight">Contact Sales</h1>
          <p className="text-sm text-light-on-surface-variant">
            Discuss custom enterprise SLAs, dedicated data residency regions, ERP integration engineering, or multi-brand 3PL licensing.
          </p>
        </div>

        {submitted ? (
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-7 space-y-4">
            <div className="flex items-center gap-3 text-[#137333] dark:text-emerald-300 font-semibold text-sm">
              <Mail className="w-5 h-5" /> Inquiry Received ({submitted.referenceNumber})
            </div>
            <p className="text-xs text-light-on-surface-variant leading-relaxed">
              An Enterprise Account Director will respond to <strong>{submitted.businessEmail}</strong> within one business day.
            </p>
            <Link to="/welcome" className="inline-block px-4 py-2 rounded-md border border-light-outline-variant text-xs font-medium">
              Return to Overview
            </Link>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(
                onboardingLifecycleStore.submitInquiry({
                  type: 'SALES',
                  fullName: fullName.trim(),
                  companyName: companyName.trim(),
                  businessEmail: businessEmail.trim(),
                  phone: phone.trim(),
                  message: message.trim(),
                })
              );
            }}
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-7 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Full Name *</label>
                <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Company Name *</label>
                <input required value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Business Email *</label>
                <input type="email" required value={businessEmail} onChange={(e) => setBusinessEmail(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Phone *</label>
                <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">How can we help? *</label>
              <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Share target go-live timeline, compliance needs, or commercial questions..." className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end pt-2">
              <button type="submit" className="px-5 py-2.5 rounded-md bg-brand-primary text-white text-sm font-semibold hover:bg-brand-secondary">
                Send Inquiry
              </button>
            </div>
          </form>
        )}
      </div>
    </PublicShell>
  );
};

export const AcceptInvitePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialToken = searchParams.get('token') || '';
  const [tokenInput, setTokenInput] = useState(initialToken);
  const [adminName, setAdminName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);

  const pendingInvites = useMemo(() => onboardingLifecycleStore.listPendingInvites(), []);
  const matchedInvite = useMemo(
    () => (tokenInput.trim() ? onboardingLifecycleStore.getInviteByToken(tokenInput.trim()) : null),
    [tokenInput]
  );

  const handleAccept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchedInvite) {
      setErrorMsg('Invitation token not found. Verify the link provided by your Platform Super Admin.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    setErrorMsg(null);
    onboardingLifecycleStore.markInviteAccepted(matchedInvite.token);
    setAccepted(true);
  };

  return (
    <PublicShell>
      <div className="max-w-xl mx-auto px-6 py-12 space-y-6">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-brand-primary dark:text-dark-primary">Client Administrator Activation</div>
          <h1 className="font-headline text-2xl font-bold">Accept Tenant Invitation</h1>
          <p className="text-xs text-light-on-surface-variant">
            Activate your Client Administrator credentials to begin the guided workspace onboarding wizard.
          </p>
        </div>

        {accepted && matchedInvite ? (
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-7 space-y-4">
            <div className="flex items-center gap-3 text-[#137333] dark:text-emerald-300 font-semibold text-sm">
              <Check className="w-5 h-5" /> Administrator Invitation Accepted
            </div>
            <p className="text-xs text-light-on-surface-variant leading-relaxed">
              Your account <strong>{matchedInvite.adminEmail}</strong> is ready for <strong>{matchedInvite.tenantName}</strong> ({matchedInvite.plan} plan). Sign in to launch the guided first-login onboarding checklist.
            </p>
            <button
              type="button"
              onClick={() => navigate(`/login?email=${encodeURIComponent(matchedInvite.adminEmail)}&next=/onboarding`)}
              className="px-4 py-2.5 rounded-md bg-brand-primary text-white text-xs font-semibold hover:bg-brand-secondary"
            >
              Sign In &amp; Launch Onboarding Wizard →
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleAccept}
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-7 space-y-4"
          >
            {errorMsg && (
              <div className="p-3 rounded-md bg-[#FCE8E6] dark:bg-rose-950/50 border border-rose-500/30 text-xs text-[#B91C1C] dark:text-rose-300">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium mb-1">Invitation Token</label>
              <input
                required
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="inv_..."
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm font-mono"
              />
            </div>

            {!matchedInvite && pendingInvites.length > 0 && (
              <div className="p-3 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-1.5 text-xs">
                <div className="font-medium text-light-on-surface-variant">Recent Provisioned Invitations:</div>
                {pendingInvites.slice(0, 3).map((inv) => (
                  <button
                    key={inv.token}
                    type="button"
                    onClick={() => {
                      setTokenInput(inv.token);
                      setAdminName(inv.adminName);
                    }}
                    className="block w-full text-left px-2.5 py-1.5 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high font-mono text-[11px]"
                  >
                    {inv.tenantName} — {inv.adminEmail} ({inv.token})
                  </button>
                ))}
              </div>
            )}

            {matchedInvite && (
              <div className="p-3.5 rounded-md border border-brand-primary/30 bg-light-primary-container/30 dark:bg-dark-primary-container/25 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-brand-primary dark:text-dark-primary">
                  <ShieldCheck className="w-4 h-4" /> Verified Tenant Assignment
                </div>
                <div>
                  Organization: <strong>{matchedInvite.tenantName}</strong> ({matchedInvite.plan} Plan)
                </div>
                <div>
                  Admin Email: <span className="font-mono">{matchedInvite.adminEmail}</span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium mb-1">Administrator Full Name</label>
              <input
                required
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder="Jordan Taylor"
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Set Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Confirm Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={!matchedInvite}
              className="w-full py-2.5 rounded-md bg-brand-primary text-white text-sm font-semibold hover:bg-brand-secondary disabled:opacity-40"
            >
              Activate Client Admin Account
            </button>
          </form>
        )}
      </div>
    </PublicShell>
  );
};

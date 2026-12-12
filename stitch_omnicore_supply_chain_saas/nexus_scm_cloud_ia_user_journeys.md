# Nexus SCM Cloud — Complete Enterprise Information Architecture & Traceability Specification

## 1. Product Positioning & Architecture Overview
Nexus SCM Cloud is a multi-tenant, white-label Enterprise Supply Chain Management SaaS platform engineered for high-volume desktop operations. Built on Material Design 3 Enterprise principles (`#1A73E8` primary, `#F8FAFC` light / `#202124` dark surfaces, `Plus Jakarta Sans` + `Inter` + `JetBrains Mono`), it unifies 14 core operational domains across 37 desktop-first screens.

---

## 2. Full Application Sitemap & Module Hierarchy

1. **Platform & Tenant Administration**
   - Platform Super Admin Dashboard (`PlatformSuperAdminDashboard.html`)
   - Tenant Directory & Lifecycle (`TenantManagement.html`)
   - Tenant Onboarding Wizard (`TenantCreationWizard.html`)
   - Tenant Branding & White-Label Config (`TenantBrandingConfiguration.html`)
   - Module & Feature Entitlements (`ModuleFeatureManagement.html`)
   - Customer Workspace Master Dashboard (`CustomerWorkspaceDashboard.html`)
2. **Organization & Master Data**
   - Organization Hierarchy, Entities, Locations, Suppliers & Carriers (`OrgMasterDataHierarchy.html`)
3. **Product Information Management (PIM)**
   - Product Catalog, Variants, Attributes, Barcodes & Channel Syndication (`PimCatalogSyndication.html`)
4. **Procurement & Inbound Supply**
   - Purchase Orders, Requisitions, 3-Way Match & Approvals (`ProcurementPurchaseOrders.html`)
   - Supplier Portal & GS1 SSCC-18 ASN Submission (`SupplierPortalAsn.html`)
5. **Inventory Management (IMS)**
   - Unified Inventory Ledger, Batch/Serial/Expiry & Reservations (`ImsInventoryLedger.html`)
6. **Order Management (OMS)**
   - Multi-Channel Order Grid, Allocation, Split/Backorder & Detail Drawer (`OmsOrderManagement.html`)
   - OMS Sourcing & Allocation Rules Engine (`OmsSourcingAllocationRules.html`)
7. **Warehouse Management (WMS) & Unified Scanning**
   - WMS Control Tower (`WarehouseOperatorMobileHome.html`)
   - Inbound Receiving, GRN & Put-Away (`WarehouseMobileReceiving.html`)
   - Wave Picking, Packing & Dispatch (`WarehouseMobileWavePicking.html`)
   - Yard, Dock Scheduling & Labor Execution (`WmsYardDockLabor.html`)
   - Replenishment & ABC Slotting Optimizer (`WmsReplenishmentSlotting.html`)
   - Unified Scan Workstation (`ScanWorkstation.html`)
   - Scan Inbound Receiving (`ScanInboundReceiving.html`)
   - Scan Put-away (`ScanPutaway.html`)
   - Scan Picking & Packing (`ScanPickingPacking.html`)
   - Scan Cycle Counting (`ScanCycleCounting.html`)
   - Scan Device Management (`ScanDeviceManagement.html`)
8. **TMS & Logistics**
   - Carrier Selection, Rate Shopping, Manifests & Tracking (`LogisticsCarrierManifests.html`)
   - TMS Freight Audit, Rate Shopping & Claims (`TmsFreightAuditClaims.html`)
9. **Omnichannel & Store Operations**
   - BOPIS, Ship-from-Store, Endless Aisle & Store Inventory (`OmnichannelStoreOperations.html`)
10. **Returns & Reverse Logistics**
    - RMA Queue, QC Inspection, Disposition & Vendor Returns (`ReturnsReverseLogistics.html`)
11. **Marketplace, 3PL & Financial Reconciliation**
    - Marketplace Reconciliation & Settlements (`MarketplaceReconciliation.html`)
    - 3PL Multi-Client Operations & Billing (`ThreePlMultiClientBilling.html`)
12. **Integration Hub & Developer Platform**
    - Connectors, API Keys, Webhooks & Dead-Letter Retries (`IntegrationHubApi.html`)
13. **Workflow & Business Rules Automation**
    - Visual Workflow Builder, Triggers, Approvals & Execution Logs (`VisualWorkflowBuilder.html`)
14. **Planning, AI & Security**
    - Executive Dashboard (`NexusExecutiveDashboard.html`)
    - AI Demand Forecasting & Analytics (`AiDemandForecastingAnalytics.html`)
    - Nexus AI Copilot (`NexusAiCopilot.html`)
    - Drag-and-Drop Dashboard Builder (`CustomDashboardBuilder.html`)
    - Administration Console, RBAC Matrix & Audit Logs (`AdminRbacConsole.html`)

---

## 3. User-Role & Navigation Visibility Matrix (15 Roles)

| Role | Primary Entry | Visible Modules | Restricted / Hidden |
| :--- | :--- | :--- | :--- |
| **Platform Super Admin** | Platform Super Admin Dashboard | Platform Admin, Tenant Mgmt, Entitlements, Integration Hub, Audit | Tenant-level floor execution |
| **Tenant Admin** | Customer Workspace Dashboard | All tenant modules, Org/Master Data, RBAC, Workflows | Cross-tenant platform billing |
| **Executive (VP SCM)** | Executive Dashboard | Dashboard, Analytics, AI Copilot, Dashboard Builder, Orders/Inv (Read) | Device config, RBAC edit |
| **Supply Chain Admin** | Executive Dashboard | Org/Master Data, PIM, Procurement, IMS, OMS, WMS, TMS, Workflows | Platform Super Admin |
| **Procurement Manager** | Procurement & PO | Procurement, Suppliers, Catalog (Read), Inventory (Read), Returns (Vendor) | Wave picking, 3PL billing |
| **Inventory Controller** | IMS Inventory Ledger | IMS, Cycle Counting, Put-away, Catalog (Read), Returns (QC) | Marketplace settlements |
| **OMS Operator** | OMS Order Management | OMS, Inventory (Read), Omnichannel Stores, Returns, Logistics (Read) | Yard/Labor, RBAC |
| **Warehouse Supervisor** | WMS Control Tower | WMS, Yard/Dock/Labor, All 6 Scan Screens, IMS (Zone), Logistics | Finance reconciliation |
| **Warehouse Associate** | Unified Scan Workstation | Scan Workstation, Receiving, Put-away, Pick/Pack, Cycle Count | Admin, Billing, Procurement |
| **Store Manager** | Omnichannel Store Ops | Omnichannel (BOPIS/SFS/BORIS), Scan Workstation, OMS (Store) | Yard/Dock, 3PL Billing |
| **Transportation Manager** | Logistics & Carriers | TMS, Yard & Dock Scheduling, OMS (Fulfillment), 3PL Billing | PIM enrichment, RBAC |
| **Logistics Coordinator** | Logistics & Carriers | Manifests, Tracking, Dock Appointments, Returns (Reverse Pickup) | Platform Admin, Pricing |
| **3PL Operator** | 3PL Multi-Client Billing | 3PL Client Ops, WMS, IMS (Client-scoped), Billing & SLA | Other tenants' data |
| **Finance & Reconciliation** | Marketplace Reconciliation | Billing & Reco, 3PL Billing, Procurement (3-Way Match), Returns (Refunds) | Floor scanning, Yard |
| **Integration Engineer** | Integration Hub & API | Integration Hub, Webhooks, Dead-Letter Queue, Workflows, Audit Logs | Financial approvals |

---

## 4. End-to-End Business Workflows & Master Data Dependencies

- **Order-to-Cash (O2C):** Channel Order (Integration Hub) → OMS Allocation & Sourcing Rules → WMS Wave Release → Scan Pick & Pack → Carrier Manifest & AWB (TMS) → Marketplace Settlement & Reconciliation.
- **Procure-to-Pay (P2P):** Requisition / Replenishment Trigger (AI Analytics) → PO Approval (Procurement) → ASN & Dock Appointment (Yard/Dock) → Scan Inbound Receiving & GRN → QC Inspection → Directed Put-away → 3-Way Match.
- **Return-to-Restock / Refund:** Customer / Store BORIS or Marketplace RMA → Reverse Pickup (TMS) → Scan & QC Inspection (`ReturnsReverseLogistics`) → Disposition (Restock to IMS / Refurbish / Vendor Return / Scrap) → Credit Note / Refund.
- **Master Data Dependencies:** Tenant → Legal Entity / Company → Business Unit → Facility (Warehouse / Store) → Zone / Aisle / Bin; SKU (PIM) → GTIN / Barcode → Packaging UOM → Lot/Serial → Inventory Ledger (IMS).

---

## 5. Global Search (`Cmd+K`) & Command Navigation Structure
- **Entity Prefixes:** `ORD-` (OMS Order), `SKU-` / `GTIN` (PIM & IMS), `PO-` / `GRN-` (Procurement & Receiving), `WAVE-` / `TOTE-` (WMS & Pick/Pack), `RMA-` (Returns), `TRL-` / `DOCK-` (Yard & Dock), `SCN-` (Scanner Fleet).
- **Quick Commands:** `> Launch Scan Workstation`, `> Release Pick Wave`, `> Open AI Copilot`, `> Toggle Dark Theme`.

---

## 6. Phase 5 Workflow States & Exception Recovery Matrix

| Workflow | Covered States | Exception & Recovery Handling |
| :--- | :--- | :--- |
| **Procurement PO & GRN** | Draft, Pending Approval, Approved, Partially Received, Completed, On Hold | Budget exceeded approval gate; GRN overage/shortage variance flag & QC hold routing |
| **Unified Scanning** | Ready, Lookup Latency, Verified, Duplicate Scan, Invalid Barcode, Wrong SKU/Bin | Audio/visual alert banner, supervisor override, fallback WebRTC camera barcode capture |
| **OMS Allocation** | New, Allocated, Split, Backordered, Exception, Cancelled | Inventory shortage auto-split or store SFS reroute; duplicate marketplace order quarantine |
| **Yard & Dock** | Scheduled, Checked-In, At Dock, Unloading, Dwell Alert, Departed | Trailer dwell > SLA warning; dock reassignment & carrier detention log |
| **Returns & QC** | RMA Requested, In Transit, Pending QC, Approved Restock, QC Failed, Refunded | Failed QC routes to Refurbish/Scrap/Vendor Return instead of sellable IMS pool |
| **Integration & Sync** | Healthy, Retrying, Rate Limited, Failed, Dead-Letter | Exponential backoff retry, payload inspector, manual replay from dead-letter queue |

---

## 7. Phase 6 Screen Completeness & Traceability Matrix (Core Modules)

| Screen | Role | Entry Point | Related Screens | States Covered |
| :--- | :--- | :--- | :--- | :--- |
| `NexusExecutiveDashboard` | Executive, Supply Admin | Left Rail: Dashboard | AI Copilot, Analytics, OMS | Live KPIs, Alert, Loading, Empty |
| `OrgMasterDataHierarchy` | Supply Admin, Tenant Admin | Left Rail: Administration / Org | PIM, WMS, Procurement | Active Tree, Edit Modal, Validation Error |
| `PimCatalogSyndication` | Catalog Manager | Left Rail: Catalog | IMS, Integration Hub | Published, Draft, Enrichment Error |
| `ProcurementPurchaseOrders` | Procurement Mgr | Left Rail: Procurement | Supplier Portal & ASN, Receiving | Draft, Pending Approval, Budget Warning |
| `SupplierPortalAsn` | Vendor / Procurement | Procurement → Supplier Portal | Procurement POs, Yard/Dock | Needs Ack, ASN Submitted, Invoice Hold |
| `ImsInventoryLedger` | Inventory Controller | Left Rail: Inventory | Scan Cycle Count, OMS | In Stock, Low Stock, Lot Expired, Empty |
| `OmsOrderManagement` | OMS Operator | Left Rail: Orders | Sourcing Rules, Wave Picking | Allocated, Backorder, Exception, Drawer |
| `OmsSourcingAllocationRules` | OMS / Supply Admin | Orders → Sourcing Rules | OMS Orders, Omnichannel Stores | Active Rule, Fallback SFS, Live Sim |
| `WarehouseOperatorMobileHome` | Warehouse Supervisor | Left Rail: Warehouses | Replen & Slotting, Scan, Yard | Normal, SLA Warning, Quick Launch |
| `WmsReplenishmentSlotting` | Warehouse Supervisor | Warehouses → Replen & Slotting | WMS Control Tower, Put-away | Urgent Wave, Scheduled, ABC Move |
| `WmsYardDockLabor` | Yard/Warehouse Supv | Warehouses → Yard & Labor | Inbound Receiving, TMS | At Dock, Dwell Alert, Shift Roster |
| `ScanWorkstation` (+5 Scan) | Warehouse Associate | Warehouses → Scan | Put-away, Pick/Pack, Devices | Success, Duplicate, Invalid, Wrong SKU |
| `LogisticsCarrierManifests` | Transportation Mgr | Left Rail: Logistics | Freight Audit & Claims, Yard | Manifested, Carrier API Error, NDR |
| `TmsFreightAuditClaims` | Transportation / Finance | Logistics → Freight Audit | Logistics Manifests, Reco | Approved, Overbilled, Claim Filed |
| `OmnichannelStoreOperations` | Store Manager | Orders / Stores | Scan Workstation, Returns | BOPIS Ready, SFS, BORIS |
| `ReturnsReverseLogistics` | Returns / QC Lead | Orders / Warehouses | IMS, Procurement, Reco | Pending QC, QC Failed, Restocked |
| `MarketplaceReconciliation` | Finance & Reco | Left Rail: Billing & Reco | 3PL Billing, OMS | Matched, Fee Discrepancy, Settled |
| `ThreePlMultiClientBilling` | 3PL Operator / Finance | Billing & Reco | WMS, Admin RBAC | Active SLA, Invoice Draft, Overdue |
| `IntegrationHubApi` | Integration Engineer | Administration / Hub | Workflows, OMS | Healthy, Dead-Letter, Retry Modal |
| `VisualWorkflowBuilder` | Operations Architect | Left Rail: Workflows | OMS, Procurement, Admin | Published, Draft, Execution Failed |
| `AdminRbacConsole` | Security / Tenant Admin | Left Rail: Administration | Org Master Data, Audit | Active Matrix, Permission Denied |

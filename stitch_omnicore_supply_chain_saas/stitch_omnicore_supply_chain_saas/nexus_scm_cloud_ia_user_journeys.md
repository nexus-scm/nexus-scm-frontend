# Nexus SCM Cloud — Information Architecture & User Journeys

## 1. Platform Navigation Architecture (14 Core Modules)

1. **Dashboard** — Executive KPIs, revenue & SLA trends, regional performance, AI operational insights, and right-hand context inspector.
2. **Orders (OMS)** — Multi-channel order grid, saved views, split/partial allocation, routing rules, and order detail drawer.
3. **Inventory (IMS)** — Unified stock pool, batch/serial/lot tracking, ABC analysis, expiry monitoring, and replenishment.
4. **Warehouses (WMS)** — Control tower, inbound receiving & GRN, put-away, wave picking, packing, cycle count, and zone heatmaps.
5. **Logistics (TMS)** — Carrier rate shopping, AWB generation, dispatch manifests, NDR exceptions, and reverse pickups.
6. **Procurement** — Purchase orders, 3-way invoice matching, and automated replenishment triggers.
7. **Suppliers & Vendor Portal** — Supplier scorecards, ASN submission, and lead-time SLA tracking.
8. **Catalog (PIM)** — Product master, variants, attribute completeness, and marketplace syndication.
9. **Customers & Portals** — B2B/B2C account hierarchies, omnichannel BOPIS/BORIS, and ship-from-store.
10. **Returns** — Reverse logistics, QC inspection, instant refunds, and restock workflows.
11. **Billing & Reconciliation** — Marketplace payout matching, COD remittance, and 3PL multi-client invoicing.
12. **Analytics & Dashboard Builder** — Power BI-grade drilldowns, demand forecasting, and drag-and-drop custom dashboards.
13. **Reports & AI Copilot** — Natural language queries, root-cause diagnostics, and scheduled BI exports.
14. **Administration & Workflow Engine** — Visual workflow builder, RBAC matrix, multi-tenant branding, custom domains, and audit logs.

## 2. Primary User Journeys

- **VP of Supply Chain:** Opens Executive Dashboard → inspects SLA alert in Right Context Panel → launches **AI Copilot** (`"Show delayed orders in US-East"`) → triggers automated stock rebalancing transfer.
- **Operations Architect:** Opens **Visual Workflow Builder** → adds condition (`Order Value > $50,000` or `SLA < 2h`) → routes to Priority Express DC + Finance Approval → publishes v2.4.
- **Platform / Security Admin:** Opens **Administration Console** → configures **RBAC Matrix** across OMS/WMS/Billing roles → provisions multi-tenant white-label branding and custom domains.

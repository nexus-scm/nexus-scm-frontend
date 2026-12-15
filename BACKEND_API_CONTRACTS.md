# Nexus SCM Cloud — Required Backend API Contracts for New Lifecycle Modules

This frontend is connected end-to-end to the existing Spring Boot 3.5.x backend at `VITE_API_BASE_URL` for all 18 operational modules (`/auth/*`, `/dashboard/*`, `/orders/*`, `/inventory/*`, `/warehouses`, `/wms/*`, `/logistics/*`, `/procurement/*`, `/suppliers`, `/catalog/*`, `/customers`, `/store-ops/*`, `/returns/*`, `/billing/*`, `/analytics/*`, `/copilot/*`, `/workflows/*`, `/integrations/*`, `/admin/*`, `/platform/*`, `/events/stream`).

To avoid inventing non-existent endpoints, the newly added **Public Onboarding**, **Super Admin Lifecycle Pipeline**, **Extended Tenant Localization**, and **Client First-Login Wizard Draft** workflows currently persist locally in the browser while continuing to call the real live backend endpoints for tenant provisioning (`POST /platform/tenants`), module flags (`PATCH /platform/tenants/:id/modules`), subscriptions (`PATCH /platform/tenants/:id/subscription`), warehouses (`POST /warehouses`), bins (`POST /wms/bins`), user invites (`POST /admin/users/invite`), and webhooks (`POST /integrations/webhooks`).

Below are the exact Spring Boot 3.5.x REST contracts needed to move those remaining lifecycle views to server-side persistence:

## 1. Public Registration, Demo & Sales Inquiries (Unauthenticated)
- `POST /api/v1/public/registrations`
  - **Request**: `{ companyName, businessEmail, phone, website, industry, estimatedMonthlyOrders, warehouseCount, expectedUsers, requestedModules: TenantModuleKey[], requirements }`
  - **Response**: `ApiResponse<{ id, referenceNumber, stage: "NEW", submittedAt }>`
  - **Rule**: Must NOT activate a tenant directly; creates an onboarding request for Super Admin review.
- `POST /api/v1/public/demo-requests`
  - **Request**: `{ fullName, companyName, businessEmail, phone, preferredDate, monthlyOrders, message }`
  - **Response**: `ApiResponse<{ id, referenceNumber, submittedAt }>`
- `POST /api/v1/public/sales-inquiries`
  - **Request**: `{ fullName, companyName, businessEmail, phone, message }`
  - **Response**: `ApiResponse<{ id, referenceNumber, submittedAt }>`
- `GET /api/v1/public/invitations/{token}` & `POST /api/v1/public/invitations/{token}/accept`
  - **Request (Accept)**: `{ fullName, password }`
  - **Response**: `ApiResponse<AuthResponse>` (activates invited Client Administrator account and returns JWT pair).

## 2. Super Admin Onboarding Pipeline & Platform Administration (`ROLE_SUPER_ADMIN`)
- `GET /api/v1/platform/onboarding-requests?stage=&page=&size=`
- `GET /api/v1/platform/onboarding-requests/{id}`
- `PATCH /api/v1/platform/onboarding-requests/{id}`
  - **Request**: `{ stage, demoDate?, demoOwner?, proposalTier?, proposalMonthlyPrice?, proposalNotes?, rejectionReason?, checklist?, provisionedTenantId? }`
- `POST /api/v1/platform/onboarding-requests/{id}/go-live`
- `GET /api/v1/platform/users?tenantId=&search=&page=&size=` (Global User Management across tenants)
- `GET /api/v1/platform/billing/invoices?status=&page=&size=` (Platform SaaS invoices & collections)
- `GET /api/v1/platform/usage` (Aggregated API calls, orders, storage, and seat consumption across tenants)
- `GET /api/v1/platform/health` (Backend services, Kafka consumer lag, DB pool, and SSE connection metrics)
- `GET /api/v1/platform/settings` & `PUT /api/v1/platform/settings` (Global platform policies, default regions, webhook SSRF allowlist)
- `PATCH /api/v1/platform/tenants/{id}/branding` (Extend existing DTO to persist optional `logoUrl`, `locale`, `timezone`, `currency`, `dateFormat`)

## 3. Client First-Login Onboarding Wizard (Authenticated Tenant Admin)
- `GET /api/v1/tenant/onboarding-progress`
- `PUT /api/v1/tenant/onboarding-progress`
  - **Request**: `{ currentStepIndex, completedStepIds, companyProfile, locations, operationalConfig, orderPreferences, inventorySettings, isCompleted }`
  - **Response**: `ApiResponse<ClientOnboardingProgress>`

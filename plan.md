# Quadritech Integrated Hosted Portfolio — Implementation Plan

**Status:** Approved 7 December 2026 for exactly one dedicated, non-production QI Webdev project backed by self-hosted Keycloak, its own staging database, synthetic data only, on-demand hosting, and usage-based billing with no fixed cap. This does not authorize the other eleven service projects, production publishing/deployment, DNS changes, public demos, or customer data.

## Goal and current evidence

Develop Quadritech’s customer-facing website and its integrated hosted service portfolio. `/admin/` is the Command Center (QCC); the 12 core products are reached at `/admin/{slug}`. The public website may link to customer demonstrations, but a link, route or account must not be presented as a working demo until the real isolated synthetic experience exists and is approved.

The bound project `/home/ubuntu/qtechsite` is a corporate website with a QCC directory, a read-only Identity readiness page and a fail-closed Workspace gate. It is not the completed portfolio. As of 7 December 2026, the checked-out source contains no accepted end-to-end service. Its TypeScript check, build and 15 existing tests pass, but those verify the website and Workspace boundary only. No service is production-ready on the evidence reviewed. The earlier local-first rollout language is superseded: product services are to be developed and hosted, not delivered as local-only services.

## Scope and user requirements

Implement all twelve services from the supplied product briefs without reducing their requested capabilities to a local prototype, a readiness assessment, static CRUD pages or placeholder dashboards. The product briefs remain the source of truth for feature scope. A capability is not complete merely because its route, catalogue card, UI or test fixture exists; its owning service, API, authorization and required persistent behavior must work together. Keep fixture behavior explicitly labelled and do not describe a mock as an integration.

QCC is the portfolio entry and routing/status surface, not a thirteenth service. The customer-facing site provides product information. QCC must direct users to product-owned services and report status from their real health/readiness interfaces; it must not query their databases or become their identity, authorization or data owner. Proposed routes are:

| # | Product | Slug | Admin route |
|---:|---|---|---|
| 1 | Quadritech Identity (QI) | `identity` | `/admin/identity` |
| 2 | Enterprise Workspace | `workspace` | `/admin/workspace` |
| 3 | Digital Operations (QDO) | `digital-operations` | `/admin/digital-operations` |
| 4 | Security & Compliance Console (QSCC) | `security` | `/admin/security` |
| 5 | Developer Platform (QDP) | `developer-platform` | `/admin/developer-platform` |
| 6 | Enterprise AI Assistant (QEAA) | `enterprise-ai-assistant` | `/admin/enterprise-ai-assistant` |
| 7 | Flow | `flow` | `/admin/flow` |
| 8 | API & Integration Platform | `api-integration` | `/admin/api-integration` |
| 9 | Cloud Management Platform | `cloud-management` | `/admin/cloud-management` |
| 10 | Data & Analytics Platform | `data-analytics` | `/admin/data-analytics` |
| 11 | AI Agent Platform | `ai-agent` | `/admin/ai-agent` |
| 12 | Endpoint & Device Management | `endpoint-management` | `/admin/endpoint-management` |

`/admin/demos` is an authenticated administrator catalogue. Public `/demo/{slug}` pages and customer demo access are separate, synthetic-only experiences; neither is enabled by this plan alone. No public demo account may reuse privileged credentials or expose an admin service.

## Architecture and service ownership

**Recommended hosted topology:** retain the existing Qtechsite Webdev project as the customer website and QCC gateway; develop each core service as a separately deployable service with its own project/runtime, server-side API, secrets, data store, audit boundary and health/readiness signal. The gateway presents the unified `/admin/{slug}` paths and forwards only versioned service API requests. Every product remains the source of truth for its own records and enforces its own authorization. Use only documented product APIs/events for cross-product actions. Never share or directly query another product’s database.

Keep shared code limited to versioned transport and identity contracts (for example, error envelopes, API versioning and QI token/claim types); do not create a shared product-data store. Each product owns its schema, migrations, business rules, audit events, operational status and data lifecycle. A failure or migration in one product must not corrupt another. Any use of an external source, model, connector or provider requires a documented owner-approved API and source-side authorization; do not embed credentials in the browser or bypass the source.

The approved identity-engine direction is self-hosted Keycloak, not ZITADEL Cloud and not the website’s Manus OAuth. Keycloak must run as the QI service under a QI-controlled issuer/client contract. QI is the only portfolio identity authority. Each consuming product validates issuer, audience, signature, expiry and approved claims server-side, derives tenant membership from trusted QI claims/contracts, and checks tenant, role and resource access on every protected operation. Requests fail closed when QI, membership or policy is absent or invalid. The gateway and route visibility never grant product authorization.

The nominated first internal administrator is established only after a hosted QI issuer exists, through one-time enrollment with MFA. Never reuse the password previously shared in chat, place credentials in Markdown, create self-registration, or seed real client data. External clients are invited to synthetic/nonproduction tenants only after the QI and Workspace paths are genuinely functional and isolated.

## Hosted environment and release boundary

The current Qtechsite project has server and database features enabled, an on-demand published deployment, and automatic publishing disabled. Its managed MySQL database is shared between development and its published application. Do not use it for product data, test writes, destructive migrations or service fixtures. The current project is the public-site/QCC boundary only. The user has approved exactly one separate QI staging project with a QI-owned staging database, synthetic-only data, on-demand hosting, and usage-based billing with no fixed cap; that approval does not extend to other services or production.

A service project’s development and published runtime also share that project’s managed database. Therefore any initial service projects must be nonproduction-only, isolated from the current public-site data and any future production project, and contain only synthetic data. Production services must receive separately isolated production deployments and owned stores. The available Webdev managed database has no separate dev database, point-in-time recovery or full backup/export API; production acceptance requires a designed, protected backup/restore approach with demonstrated recovery or an explicitly approved data platform that supplies those controls.

Manus Webdev is the approved hosted development/staging surface for the single QI increment. Create only the separately scoped QI project described above and accept its usage-based billing under the user's explicit no-fixed-cap authorization. This does not authorize the other eleven projects, additional infrastructure, production publishing/deployment, DNS, a connection to `quadritech.africa`, public demos or customer data. Existing `publishing.auto_publish=false` remains unchanged; do not publish the QI project.

“Production ready” is an evidence-based state, not a label: it requires the real service behavior and integrations requested in the briefs, persistent service-owned data, verified QI and source-side authorization, tenant/resource isolation, audit and secrets controls, operational health/monitoring, backup and tested recovery, supported upgrades, and end-to-end acceptance in the intended environment. A route, successful build, unit test, hosted process or synthetic fixture alone is insufficient.

## Dependency-aware implementation order

Implement one complete, bounded hosted service increment at a time, expanding to the entire supplied product brief. Preserve the product numbers as catalogue identifiers; build order follows dependencies:

1. QI: reconcile the earlier Keycloak decision with the current hosted target; deliver the actual hosted issuer, test tenant/client, administrator enrollment/MFA, token/session lifecycle and contracts.
2. API & Integration Platform: establish versioned API/error and contract conventions without claiming a gateway or source connector until each exists.
3. Enterprise Workspace: deliver the first tenant-scoped application workflow using QI, Workspace-owned persistence and server-side authorization.
4. Flow: deliver the approved workflow/task/approval capability using QI and Workspace contracts.
5. QDO: implement the service’s incident/operations workflow with QI and QDO-owned data.
6. QSCC: implement findings/evidence and integrations only against real approved source APIs.
7. QDP: implement its developer workflows and provider integrations with source-side permissions.
8. QEAA: implement the requested assistant on an approved model/data boundary and source-authorized Workspace retrieval.
9. Cloud Management: implement its governed service workflows with QI and independently owned data.
10. Data & Analytics: implement governed analytics with approved source-side row/column/purpose authorization.
11. AI Agent Platform: implement its governed agent lifecycle and execution within approved tool/model boundaries.
12. Endpoint & Device Management: implement the requested device-management workflows, beginning with synthetic-only behavior until real source access and controls are approved.

Public demonstrations and coordinated portfolio release follow separately, only for capabilities that are genuinely implemented and accepted. Do not reorder a dependent service merely to make its route appear earlier.

## Existing project structure and planned responsibilities

- `client/src/data/`: public product catalogue and the single typed service registry used by public pages and QCC.
- `client/src/pages/`: public website plus QCC, per-service route views and (after approval) demo catalogue/pages; service pages call their owning API rather than simulate business behavior.
- `client/src/components/` and `client/src/admin.css`: shared accessible navigation/status presentation; no shared product logic or data.
- `server/_core/`: existing website server bootstrap and platform-specific integration; keep the website’s Manus identity separate from QI.
- `server/gateway/`: narrowly scoped same-origin path/API routing and real health aggregation; no product database reads and no authorization bypass.
- `contracts/`: versioned QI claims, API envelopes and cross-product API/event interfaces only.
- `services/{slug}/`: independently owned service source, API, policy, schema/migrations, audit behavior, health endpoint, tests and service-specific Dockerfile/deployment entry point. QI is a dedicated Keycloak-backed service; do not embed a competing identity provider into another product.
- `drizzle/`: retain only the website’s own schema. Do not add product tables to the Qtechsite database.
- `scripts/` and `client/public/manus-routes.json`: route metadata and manifest synchronized with actually mounted pages.
- `TODO.md`: full outcome clauses copied from the supplied product briefs and approved plan. Update it only after plan approval; mark outcomes complete only with evidence of their real behavior.

## Design to preserve

**Design movement:** architectural editorial, drawing on enterprise engineering diagrams and precise Swiss-influenced publication design. **Core principles:** make product relationships legible; use generous whitespace and typographic hierarchy; communicate through useful structures rather than decoration; preserve trust through explicit, restrained claims. **Color philosophy:** deep ink-blue and royal blue for authority and connection, white/cool-neutral surfaces for readable dense information, and cyan only as a limited signal accent. **Layout paradigm:** asymmetrical editorial hero, wide horizontal sections, offset product groupings, an interactive 12-domain ecosystem map and compact repeated patterns only where useful. **Signature elements:** connected-node/coordinate lattice; small uppercase section markers and product codes; temporary four-quadrant text mark until approved branding is supplied. **Interaction:** keyboard accessible, clear focus, no hover-only content, restrained short purposeful motion and reduced-motion support. **Typography:** readable modern system-sans with restrained display hierarchy and tabular/monospaced product metadata. **Brand essence:** interconnected enterprise technology for organisations building for what comes next; African-founded and globally ambitious without implying multinational scale. **Personality:** exacting, confident, forward-looking. **Voice examples:** “One connected foundation. Room to evolve.” and “Explore the architecture behind the portfolio.” **Signature color:** deep Quadritech blue.

## Current blockers

No hosted QI issuer or accepted relying-party integration is available in the bound project. Workspace is only an access gate. The reported QDO TypeScript/Fastify foundation is absent from the current source inventory and cannot be rerun here. QSCC, Flow and QEAA are assessments; QDP and the remaining portfolio services have no implementation in the bound site. The current site database cannot safely be repurposed for service development. The isolated, synthetic-only QI staging project and its usage-based spending are approved but have not been provisioned. The current Webdev tool set exposes configuration for the already-bound project but no project initializer; do not substitute Qtechsite or its database. Until QI and its isolated environment are operational, downstream protected workflows cannot honestly be end-to-end accepted.

# Quadritech Hosted Portfolio — Outcome Tracker

**As of 7 December 2026.** The requested target is a hosted, integrated portfolio. The approved next implementation increment is exactly one non-production QI service project; no service project has yet been provisioned in this turn. Production publishing, DNS, public demos, customer data, and the other eleven service projects remain outside the current authorization.

## 1. Customer-facing website and portfolio catalogue

- [ ] Keep the public website navigable across desktop, tablet and mobile. Primary navigation covers Home, Company, Products, Solutions, Industries, Technology, Developers, Resources and Contact. Product, solution and industry discovery remains keyboard accessible.
- [x] Communicate Quadritech’s supplied positioning without unsupported scale, market-leadership, customer, certification, deployment or result claims.
- [x] Retain the proposed headline and homepage story, original 12-domain ecosystem visual, product and capability information, industries, solutions, differentiators and contact action.
- [x] Product detail pages show the supplied names, categories, descriptions and capabilities as portfolio information, not proof of release, deployment or integration.
- [ ] Continue to avoid invented customers, testimonials, leadership biographies, statistics, certifications, addresses, phone numbers, contact emails, press coverage, APIs, SDKs, screenshots, integrations and product availability.
- [ ] Keep contact capture disabled until verified contact routes, privacy/retention terms, spam controls and authorized reviewers exist. Do not claim an enquiry reached email or CRM when it did not.
- [x] Do not emit `quadritech.africa` as a canonical origin or change that domain’s DNS without verified domain access and separate launch authorization.

## 2. Command Center and portfolio routing

- [x] Keep `/admin/` as the Command Center (QCC) entry in the existing customer-facing website project; show the 12 services and their truthful current states.
- [x] Keep `/admin/identity` as a read-only readiness state and `/admin/workspace` fail-closed while QI is unavailable. These existing pages are not accepted product consoles.
- [ ] Mount an actual owning-service route for each product at `/admin/{slug}`. Use the approved slugs and titles in `plan.md`; synchronize `client/src/App.tsx`, navigation, generated page metadata and `client/public/manus-routes.json`.
- [ ] Make QCC a gateway/launcher/status consumer only. It may forward versioned requests and query real service health/readiness APIs; it must not own product records, bypass product authorization, or query product databases.
- [ ] Report real states distinctly: not deployed, not configured, healthy, degraded, unhealthy and status unavailable. Do not report a route, placeholder, fixture or missing API as healthy.
- [ ] Create `/admin/demos` only as a QI-authenticated administrator catalogue. It must not expose a demo credential, grant product authorization or imply that a listed service is operational.

## 3. Quadritech Identity (QI) — Product 1, `/admin/identity`

- [ ] Deliver QI as the portfolio’s sole identity authority using the approved self-hosted Keycloak engine—not the website’s Manus OAuth and not ZITADEL Cloud. The first approved increment is one isolated hosted non-production QI project with its own staging database and synthetic identities.
- [ ] Implement the supplied QI capability set: identity lifecycle management; authentication; single sign-on; multi-factor authentication; access management; identity federation; workforce identity; customer identity; machine identity; application identity; privileged identity integrations; AI-agent identity; identity governance; and access intelligence.
- [ ] Provide approved OIDC/OAuth integration contracts, issuer/client/audience and signing-key behavior, verified claims/scopes, tenant membership, groups/roles and session/logout lifecycle. Where the full prompts require additional federation/provisioning protocols, implement them against the approved QI design rather than presenting a configured screen as support.
- [ ] Create the nominated first internal administrator only after the hosted issuer exists, through one-time enrollment and MFA. Do not reuse the password disclosed in chat, store credentials in Markdown, enable self-registration, or create a user in the website database.
- [ ] Validate QI-backed sign-in, membership, session/logout and policy behavior in the approved non-production environment. Downstream services must fail closed on missing, invalid, expired, wrong-audience or wrong-tenant identity.

## 4. Enterprise Workspace — Product 2, `/admin/workspace`

- [ ] Deliver the supplied integrated enterprise-workspace capabilities: collaboration; team communication; document management; knowledge management; enterprise search; meetings and communication; task coordination; shared workspaces; and productivity intelligence.
- [ ] Implement a coherent tenant-scoped Workspace API and functional user workflow(s), not only a readiness gate, assessment, superficial dashboard or disconnected CRUD pages. Enforce QI-authenticated tenant, role and resource authorization server-side for every protected operation.
- [ ] Keep Workspace-owned persistent records, migrations, audit and recovery separate from QCC and every other service. Integrations from Flow and QEAA use approved versioned APIs and source-side permissions; no cross-product database access.
- [ ] Support internal administration and invitation-only external-client tenant onboarding when the QI/Workspace workflow has passed non-production acceptance. Begin with synthetic users and a synthetic invited-client tenant; no self-registration or real client data.

## 5. Digital Operations (QDO) — Product 3, `/admin/digital-operations`

- [ ] Deliver the supplied service-management capabilities: IT service management; enterprise service management; incident management; problem management; change management; service catalogue; configuration management; asset management; operational intelligence; and service analytics.
- [ ] Establish a QDO-owned API, database/schema and audit boundary. Implement QI-backed tenant/resource authorization, real persistence, reliable state transitions and truthful health/readiness. Keep the existing reported TypeScript/Fastify foundation uncredited until its source and tests are recovered and rerun; partial foundation is not E2E acceptance.
- [ ] Integrate only with documented, versioned, owner-approved product/source APIs and source-side authorization. Do not represent fixtures or a simulated source as an integration; require human approval for consequential changes.

## 6. Security & Compliance Console (QSCC) — Product 4, `/admin/security`

- [ ] Deliver the supplied capabilities: security operations; SIEM integrations; XDR integrations; threat intelligence; vulnerability management; cloud security; enterprise risk; governance and compliance; audit management; privacy management; third-party risk; business continuity; and AI governance.
- [ ] Implement a QSCC-owned API, store, finding/evidence lifecycle, policy and audit boundary. Connect to each security source only through its documented approved API with current source-side authorization; record provenance and distinguish unavailable sources from healthy integrations.
- [ ] Require QI-backed tenant/resource authorization and human approval for high-impact response actions. Evidence modification/deletion and consequential response must obey the approved separation-of-duties policy; no simulated finding or response is proof of live capability.

## 7. Developer Platform (QDP) — Product 5, `/admin/developer-platform`

- [ ] Deliver the supplied engineering ecosystem capabilities: developer portal; software catalog; source-code integrations; project management; CI/CD; DevSecOps; artifact management; release management; infrastructure automation; engineering analytics; and AI-assisted development.
- [ ] Implement the requested engineering modules and workflows from the QDP master prompt, preserving Git semantics for repository actions and provider-side permissions for each user/repository. Do not invent repository, pull-request, pipeline, test, scan, deployment or quality results; do not claim native scanners or provenance assurance without implemented controls.
- [ ] Use QI for identity, keep QDP service/data ownership separate, and require human approval for operations that modify repositories, pipelines, infrastructure or production environments. Do not create a competing identity provider or access another product database.

## 8. Enterprise AI Assistant (QEAA) — Product 6, `/admin/enterprise-ai-assistant`

- [ ] Deliver the supplied permission-aware capabilities: enterprise conversational AI; enterprise knowledge search; document intelligence; context-aware assistance; enterprise application integrations; workflow assistance; AI-powered analytics; enterprise automation; knowledge management; and governed AI interactions.
- [ ] Implement authorized source retrieval through documented product APIs and source-enforced caller permissions. Preserve citations/provenance and immediately respect permission revocation; never query another product database or return information the caller cannot access.
- [ ] Use only an approved model/provider and data-processing, region, retention, audit, secret and budget policy. All write actions require human approval; do not train on customer data without explicit opt-in and contractual agreement. Do not use fake retrieval or hard-coded answers as evidence of an integration.
- [ ] Keep QEAA distinct from the AI Agent Platform; consume agent orchestration/tool-registry/evaluation/memory capabilities only through approved APIs after they exist.

## 9. Flow — Product 7, `/admin/flow`

- [ ] Deliver the supplied capabilities: workflow orchestration; business-process automation; integration workflows; event-driven automation; approval management; RPA integrations; AI-powered workflows; and enterprise process intelligence.
- [ ] Implement a separately owned workflow model, API, persistence, execution history and audit behavior using an approved mature runtime. QI governs participants and roles; Workspace remains the collaboration/document surface; Flow does not query either product’s database.
- [ ] Require scoped authorization and human approval for consequential actions. No autonomous production state changes; no simulated process execution or connector call represented as a real integration.

## 10. API & Integration Platform — Product 8, `/admin/api-integration`

- [ ] Deliver the supplied API/integration capabilities: API gateway; API lifecycle management; API developer portal; integration management; event-driven architecture; connectors; API security; API analytics; and developer access management.
- [ ] Implement a Product 8-owned service, contract/catalog lifecycle, persistence and policy. Separate catalog/fixture behavior from live gateway, event delivery and connector execution. Any real integration requires an approved API contract, scoped credential handling and source-side authorization.
- [ ] Use versioned service APIs/events; never use direct access to another product’s database. Do not mark an integration healthy unless its real health check succeeds.

## 11. Cloud Management Platform — Product 9, `/admin/cloud-management`

- [ ] Deliver the supplied capabilities: multi-cloud management; cloud resource inventory; infrastructure automation; Kubernetes management integrations; cloud governance; cloud security integrations; FinOps; infrastructure monitoring; and environment management.
- [ ] Implement a separately owned service, tenant authorization, persistence and audit trail. Any live provider/account connection requires separate approval, least-privilege scopes, source-side authorization and protected credentials. Never present a synthetic inventory as real cloud state.
- [ ] Require explicit human approval for infrastructure creation, change, deletion, deployment and billing-impacting actions. Expose truthful provider-specific readiness and outage state.

## 12. Data & Analytics Platform — Product 10, `/admin/data-analytics`

- [ ] Deliver the supplied capabilities: data integration; data engineering; data pipelines; data governance; data quality; metadata management; business intelligence; advanced analytics; machine learning; and enterprise data intelligence.
- [ ] Keep its APIs, storage, schemas, policies and audit data owned by Product 10. For every source-backed query enforce current source-side row, column, purpose and tenant permissions; exports are deny-by-default until explicitly authorized. Synthetic catalog/metric results are clearly labelled and never passed off as live analytics.
- [ ] Restrict queries and outputs to approved schemas, fields, purposes, retention and resource limits; prevent cross-tenant inference and unauthorized exports.

## 13. AI Agent Platform — Product 11, `/admin/ai-agent`

- [ ] Deliver the supplied capabilities: agent development; agent orchestration; agent lifecycle management; tool integration; multi-agent systems; agent memory; evaluation; monitoring; AI governance; agent identity/access; and human-in-the-loop controls.
- [ ] Implement a separately owned, versioned agent lifecycle, execution boundary, tool permissions, trace/evaluation, memory retention/deletion and audit controls. Agent authority is no greater than the authenticated operator’s unless separately approved; require approval and source-side revalidation before consequential actions.
- [ ] Use only approved model/tool/source providers and protected secrets. Do not portray deterministic fixtures as real model/tool execution, give agents broad credentials, or merge the Agent Platform with QEAA.

## 14. Endpoint & Device Management — Product 12, `/admin/endpoint-management`

- [ ] Deliver the supplied capabilities: endpoint inventory; device lifecycle; configuration management; endpoint security integrations; mobile device management; patch management; remote management; device compliance; and IoT/edge management.
- [ ] Implement a separately owned service, tenant/resource authorization, minimized device inventory, lifecycle, policy/compliance and audit behavior. Synthetic-only inventory must be clearly labelled and isolated.
- [ ] Any real device/source connection or remote action requires an approved owner, versioned API, least-privilege source authorization, privacy/security review and human approval. Do not expose remote control through a fixture or demo.

## 15. Identity, tenancy, audit and portfolio boundaries

- [ ] QI is the only identity authority. Every service independently verifies QI tokens and server-derived membership/role/resource authorization; no Manus OAuth, client-selected tenant ID, route, gateway session or UI role substitutes for QI.
- [ ] Each product owns its API, authorization decisions, database/schema/migrations, audit, secrets and lifecycle. No cross-product database access; product-to-product interaction uses documented/versioned APIs or events with source-side enforcement.
- [ ] Use only synthetic data in the isolated QI staging project. No credentials, passwords, production identities or client/customer records in Markdown, source control, tests, logs or public demo assets.
- [ ] Require auditable, attributable and appropriately redacted security-relevant behavior; fail closed if required identity, audit, policy or source authorization is unavailable.
- [ ] Require human approval for high-impact external, security, infrastructure, device, repository, workflow, identity and production changes.

## 16. Demos and customer access

- [ ] Build `/admin/demos` as an administrator-only catalogue after the actual product lifecycle/status interfaces exist. Do not confuse this catalog with a functioning product demo.
- [ ] Build public `/demo/{slug}` routes only per separately approved product, with persistent disclosure “Synthetic demonstration — not connected to production or customer systems”; no real credentials, data, providers, source systems or production actions.
- [ ] Demo sessions/data are isolated per visitor, short-lived, rate-limited, resettable and unable to reach product admin or production systems. Verify expiry/reset and tenant isolation before public access.
- [ ] Publish customer demo links or create sample demo accounts only after per-product security, privacy and release approval. Never publish reusable administrator usernames/passwords in Markdown.

## 17. Hosted operations and production readiness

- [x] Restore the existing qtechsite development process through Webdev runtime controls; `/api/health` and `/manus-routes.json` return HTTP 200; `pnpm check`, `pnpm build` and all 15 existing tests pass. These are portal baseline checks only.
- [ ] Keep the existing qtechsite project as website/QCC gateway. Do not write service data to its managed MySQL database because it is shared between development and its published application.
- [ ] Provision only the approved QI nonproduction Webdev project. Do not create the other eleven service projects or any production services without additional authorization. Keep the environment on-demand and synthetic-only.
- [ ] Design and demonstrate service-owned persistence, migrations, backup, restore, upgrade/rollback, health/readiness, monitoring, secrets handling and dependency-outage behavior. A successful build, route, unit test or process health check is not service E2E acceptance.
- [ ] Before labeling any service production-ready, demonstrate its requested real behavior, QI and source authorization, durable owned state, audit and tenant/resource isolation, recovery, monitoring and end-to-end acceptance in the intended environment. The current Webdev database has no separate dev database, point-in-time recovery or full backup/export API; production recovery design remains open.
- [ ] Do not publish this work to the current public website, change `quadritech.africa` DNS, create public demos, or enable automatic publishing without separate explicit authorization. Current `publishing.auto_publish=false` remains unchanged.

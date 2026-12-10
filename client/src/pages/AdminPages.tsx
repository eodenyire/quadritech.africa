import { ArrowLeft, ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";
import type React from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import "@/admin.css";

function BrandMark() {
  return (
    <span className="admin-brand-mark" aria-hidden="true">
      <i /><i /><i /><i />
    </span>
  );
}

function AdminFrame({ children, section }: { children: React.ReactNode; section: string }) {
  return (
    <div className="admin-frame">
      <header className="admin-topbar">
        <Link href="/" className="admin-brand" aria-label="Quadritech Solutions home">
          <BrandMark />
          <span><b>QUADRITECH</b><small>SOLUTIONS</small></span>
        </Link>
        <div className="admin-topbar-context">
          <span>COMMAND CENTER</span>
          <span className="admin-context-separator">/</span>
          <span>{section}</span>
        </div>
        <span className="admin-access-chip"><i /> ACCESS CLOSED</span>
      </header>
      {children}
      <footer className="admin-footer">
        <span>QUADRITECH / CONTROLLED SERVICE ACCESS</span>
        <span>No customer workspace data or administrative actions are exposed.</span>
      </footer>
    </div>
  );
}

function IdentityReadiness() {
  const readiness = trpc.workspace.readiness.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: false,
  });
  const title = readiness.isError
    ? "Readiness could not be confirmed"
    : readiness.isLoading
      ? "Checking Identity readiness"
      : readiness.data?.identityConfigured
        ? "Identity connection enabled"
        : "Quadritech Identity is not configured";
  const detail = readiness.isError
    ? "The service status endpoint is unavailable. Access remains closed."
    : readiness.isLoading
      ? "No Workspace session or customer data is available while the check runs."
      : "No Identity issuer or validated Workspace authentication integration is configured. Workspace sign-in is unavailable.";

  return (
    <div className="admin-identity-status" role="status" aria-live="polite">
      <span className="admin-identity-icon"><LockKeyhole size={18} /></span>
      <span className="admin-identity-copy">
        <strong>{title}</strong>
        <small>{detail}</small>
      </span>
      <span className="admin-identity-state">{readiness.isLoading ? "CHECKING" : "CLOSED"}</span>
    </div>
  );
}

type DirectoryService = {
  code: string;
  category: string;
  name: string;
  status: string;
  href?: string;
};

const serviceDirectory: DirectoryService[] = [
  { code: "QI", category: "FOUNDATION SERVICE", name: "Quadritech Identity", status: "Readiness route only · service not deployed", href: "/admin/identity" },
  { code: "WRK", category: "FIRST CORE SERVICE", name: "Enterprise Workspace", status: "Access gate only · service not deployed", href: "/admin/workspace" },
  { code: "OPS", category: "DIGITAL OPERATIONS", name: "Digital Operations", status: "Not implemented · no admin console" },
  { code: "SEC", category: "SECURITY & COMPLIANCE", name: "Security & Compliance Console", status: "Not implemented · no admin console" },
  { code: "DEV", category: "DEVELOPER PLATFORM", name: "Developer Platform", status: "Not implemented · no admin console" },
  { code: "AI", category: "ENTERPRISE AI", name: "Enterprise AI Assistant", status: "Not implemented · no admin console" },
  { code: "FLOW", category: "WORKFLOW ORCHESTRATION", name: "Flow", status: "Not implemented · no admin console" },
  { code: "API", category: "INTEGRATION PLATFORM", name: "API & Integration Platform", status: "Not implemented · no admin console" },
  { code: "CLD", category: "CLOUD MANAGEMENT", name: "Cloud Management Platform", status: "Not implemented · no admin console" },
  { code: "DATA", category: "DATA & ANALYTICS", name: "Data & Analytics Platform", status: "Not implemented · no admin console" },
  { code: "AGT", category: "AI AGENT PLATFORM", name: "AI Agent Platform", status: "Not implemented · no admin console" },
  { code: "END", category: "ENDPOINT & DEVICE MANAGEMENT", name: "Endpoint & Device Management", status: "Not implemented · no admin console" },
];

function ServiceDirectoryEntry({ service }: { service: DirectoryService }) {
  const content = (
    <>
      <span className="admin-directory-code" aria-hidden="true">{service.code}</span>
      <span className="admin-directory-copy">
        <small>{service.category}</small>
        <strong>{service.name}</strong>
        <em>{service.status}</em>
      </span>
    </>
  );

  if (service.href) {
    return (
      <Link href={service.href} className="admin-directory-entry admin-directory-entry--linked">
        {content}
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    );
  }

  return (
    <div className="admin-directory-entry admin-directory-entry--unavailable" aria-disabled="true">
      {content}
      <span className="admin-directory-unavailable">UNAVAILABLE</span>
    </div>
  );
}

export function CommandCenterPage() {
  return (
    <AdminFrame section="SERVICE GATEWAY">
      <main className="admin-main">
        <div className="admin-page-kicker"><span>PLATFORM / SERVICE ACCESS</span><span>01 — CONTROL PLANE</span></div>
        <section className="admin-command-layout">
          <div className="admin-command-intro">
            <p className="admin-eyebrow"><span /> QUADRITECH COMMAND CENTER</p>
            <h1>One entry point.<br /><em>Clear service boundaries.</em></h1>
            <p className="admin-lead">The Command Center is Quadritech’s corporate launcher, not a replacement for product consoles. This review build has no Quadritech login, identity administration, workspace creation or client onboarding.</p>
            <IdentityReadiness />
            <p className="admin-notice"><ShieldCheck size={16} /> QI owns identities; each product enforces its own authorization. The website’s separate Manus account login does not grant Quadritech service access.</p>
          </div>
          <aside className="admin-control-panel" aria-labelledby="control-boundary-title">
            <div className="admin-control-panel-heading">
              <span className="admin-eyebrow">CURRENT BOUNDARY / 02</span>
              <h2 id="control-boundary-title">Administration is not active.</h2>
              <p>These are readiness and access-gate pages only. No user, tenant or customer data is managed here.</p>
            </div>
            <dl className="admin-control-status">
              <div><dt>Command Center sign-in</dt><dd>Not available</dd></div>
              <div><dt>Identity issuer</dt><dd>Not deployed</dd></div>
              <div><dt>Workspace authorization</dt><dd>Fail-closed</dd></div>
            </dl>
          </aside>
        </section>
        <section className="admin-catalog" aria-labelledby="service-directory-title">
          <div className="admin-catalog-heading">
            <div>
              <span className="admin-eyebrow">SERVICE DIRECTORY / 12 DOMAINS</span>
              <h2 id="service-directory-title">Core service entry points</h2>
            </div>
            <p>Only readiness and gate routes are linked. Product consoles and their APIs are not deployed in this review build.</p>
          </div>
          <div className="admin-directory-grid">
            {serviceDirectory.map((service) => <ServiceDirectoryEntry key={service.code} service={service} />)}
          </div>
          <p className="admin-catalog-note"><ShieldCheck size={15} /> This directory is not an authorization decision. Future access must be granted by Quadritech Identity and enforced by each product.</p>
        </section>
        <div className="admin-bottomline"><span>ROUTE MODEL</span><code>/admin/&lt;service&gt;</code><span>IDENTITY AUTHORITY</span><strong>QUADRITECH IDENTITY — NOT DEPLOYED</strong></div>
      </main>
    </AdminFrame>
  );
}

export function IdentityReadinessPage() {
  return (
    <AdminFrame section="QUADRITECH IDENTITY">
      <main className="admin-main admin-workspace-main">
        <Link href="/admin" className="admin-back-link"><ArrowLeft size={15} /> Command Center</Link>
        <div className="admin-page-kicker"><span>QI / FOUNDATION SERVICE</span><span>NOT DEPLOYED</span></div>
        <section className="workspace-gate-layout identity-gate-layout">
          <div className="workspace-gate-intro identity-gate-intro">
            <p className="admin-eyebrow"><span /> QUADRITECH IDENTITY</p>
            <h1>Trust begins<br /><em>with identity.</em></h1>
            <p className="admin-lead">Quadritech Identity is intended to become the shared identity foundation for core services. Service and issuer setup are still under review; this route reports readiness only.</p>
          </div>
          <div className="workspace-gate-card identity-gate-card">
            <span className="workspace-gate-symbol identity-gate-symbol"><ShieldCheck size={24} /></span>
            <span className="admin-eyebrow">SERVICE STATE / NOT READY</span>
            <h2>Identity is not deployed.</h2>
            <p>No issuer, account directory, credential enrollment or sign-in flow is active. This page cannot create accounts or grant access.</p>
          </div>
        </section>
        <section className="workspace-boundary identity-boundary" aria-labelledby="identity-boundary-title">
          <div>
            <span className="admin-eyebrow">FOUNDATION BOUNDARIES</span>
            <h2 id="identity-boundary-title">No substitute identity.<br />{" "}<em>No implied access.</em></h2>
          </div>
          <ul>
            <li><span>01</span><div><strong>Identity issuer</strong><small>No issuer origin or token service is configured.</small></div><b>NOT CONFIGURED</b></li>
            <li><span>02</span><div><strong>Accounts and credentials</strong><small>No user records, passwords, authenticators or sessions are managed here.</small></div><b>NOT ACTIVE</b></li>
            <li><span>03</span><div><strong>Workspace access</strong><small>Workspace remains closed until a QI principal is validated server-side.</small></div><b>FAIL-CLOSED</b></li>
          </ul>
        </section>
        <p className="workspace-gate-disclaimer"><ShieldCheck size={15} /> The corporate website’s Manus sign-in is separate and does not grant Quadritech Identity or Workspace access.</p>
      </main>
    </AdminFrame>
  );
}

export function WorkspaceGatePage() {
  return (
    <AdminFrame section="ENTERPRISE WORKSPACE">
      <main className="admin-main admin-workspace-main">
        <Link href="/admin" className="admin-back-link"><ArrowLeft size={15} /> Command Center</Link>
        <div className="admin-page-kicker"><span>WRK / PHASE 1 FOUNDATION</span><span>PROTECTED SERVICE ROUTE</span></div>
        <section className="workspace-gate-layout">
          <div className="workspace-gate-intro">
            <p className="admin-eyebrow"><span /> QUADRITECH ENTERPRISE WORKSPACE</p>
            <h1>One workspace.<br /><em>Identity first.</em></h1>
            <p className="admin-lead">This is the first core service in the Command Center route structure. Its protected application remains closed until Quadritech Identity can establish and validate a Workspace session.</p>
          </div>
          <div className="workspace-gate-card">
            <span className="workspace-gate-symbol"><LockKeyhole size={24} /></span>
            <span className="admin-eyebrow">ACCESS STATE / FAIL-CLOSED</span>
            <h2>Identity integration is not ready.</h2>
            <p>No sign-in, tenant selection, directory, customer content or administrative action is enabled on this route.</p>
            <IdentityReadiness />
          </div>
        </section>
        <section className="workspace-boundary" aria-labelledby="boundary-title">
          <div>
            <span className="admin-eyebrow">FOUNDATION BOUNDARIES</span>
            <h2 id="boundary-title">No substitute identity.<br /><em>No implied access.</em></h2>
          </div>
          <ul>
            <li><span>01</span><div><strong>Identity source</strong><small>Quadritech Identity only; no issuer or client contract is configured yet.</small></div><b>BLOCKED</b></li>
            <li><span>02</span><div><strong>Tenant context</strong><small>No tenant is selected or trusted without a validated identity and server-side membership.</small></div><b>BLOCKED</b></li>
            <li><span>03</span><div><strong>Protected operations</strong><small>Workspace API procedures deny requests without a validated Identity principal.</small></div><b>DENY BY DEFAULT</b></li>
            <li><span>04</span><div><strong>Customer data</strong><small>No Workspace records, files or customer information are loaded or seeded here.</small></div><b>NOT EXPOSED</b></li>
          </ul>
        </section>
        <p className="workspace-gate-disclaimer"><ShieldCheck size={15} /> Do not use the corporate website’s Manus sign-in for Workspace. It is not Quadritech Identity and does not authorize access to this service.</p>
      </main>
    </AdminFrame>
  );
}

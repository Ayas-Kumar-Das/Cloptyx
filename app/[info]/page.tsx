import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { CONSENT_VERSION, cookieCategories, cookieInventory } from "@/lib/privacy/catalog";

type InformationSection = { heading: string; content: React.ReactNode };
type InformationPage = { title: string; introduction: string; sections: InformationSection[] };

const pages: Record<string, InformationPage> = {
  privacy: {
    title: "Privacy Notice",
    introduction: "How Cloptyx processes identity, Microsoft 365 tenant, security, and operational information to provide the service.",
    sections: [
      { heading: "Information we process", content: "Account identity, organization and tenant identifiers, administrator-approved Microsoft Graph data, support correspondence, consent records, and security diagnostics." },
      { heading: "Why we process it", content: "To authenticate users, provide tenant assessments, display authorized administration data, protect the platform, meet legal obligations, and support customers." },
      { heading: "Microsoft 365 data", content: "Cloptyx accesses only the Microsoft Graph permissions approved by a tenant administrator. Microsoft passwords are never received or stored." },
      { heading: "Sharing and processors", content: "Information may be processed by infrastructure, database, email, and Microsoft identity providers required to operate Cloptyx. We do not sell personal information." },
      { heading: "Retention and deletion", content: "Information is retained only while needed for the service, security, contractual, or legal purposes. Authorized administrators may request account or organization deletion." },
      { heading: "Your choices and rights", content: "Depending on location, you may request access, correction, export, restriction, objection, or deletion. Microsoft consent can also be reviewed or revoked in Entra ID." },
      { heading: "International processing", content: "Service providers may process information in multiple regions using contractual and technical safeguards appropriate to the deployment." },
      { heading: "Contact", content: <a href="mailto:cloptyx@gmail.com" className="font-semibold text-[var(--accent)] hover:underline">cloptyx@gmail.com</a> },
    ],
  },
  "cookie-policy": {
    title: "Cookie Policy",
    introduction: `Cloptyx consent framework version ${CONSENT_VERSION}. Only essential first-party cookies are currently used; no analytics or advertising trackers are active.`,
    sections: [
      ...cookieCategories.map((category) => ({
        heading: category.title,
        content: category.description,
      })),
      { heading: "Cookie inventory", content: cookieInventory.map((cookie) => `${cookie.name}: ${cookie.purpose} (${cookie.retention}).`).join(" ") },
      { heading: "Browser preferences", content: "Theme, navigation, and privacy choices may be stored in localStorage. These values contain no tokens, passwords, roles, Microsoft Graph responses, or invitation codes." },
      { heading: "Managing preferences", content: <span>Use the <Link href="/cookie-settings" className="font-semibold text-[var(--accent)] hover:underline">Cookie settings</Link> page at any time. Essential security cookies cannot be disabled while using authenticated features.</span> },
      { heading: "Do Not Track", content: "Because Cloptyx does not currently deploy analytics or marketing trackers, browser tracking signals do not change current behavior." },
    ],
  },
  terms: {
    title: "Terms of Service",
    introduction: "The conditions governing authorized access to and use of the Cloptyx Microsoft 365 management platform.",
    sections: [
      { heading: "Authorized use", content: "Use Cloptyx only for organizations and Microsoft 365 tenants you are permitted to administer or assess." },
      { heading: "Account responsibility", content: "Protect credentials, maintain accurate account information, approve permissions carefully, and promptly report suspected unauthorized access." },
      { heading: "Administrative actions", content: "Recommendations require professional review. You remain responsible for approving changes and their impact on users, devices, policies, and compliance." },
      { heading: "Acceptable conduct", content: "Do not bypass access controls, disrupt the service, introduce malicious code, scrape data without authorization, or use Cloptyx unlawfully." },
      { heading: "Intellectual property", content: "Cloptyx software, interface, documentation, and branding remain protected by applicable intellectual-property law." },
      { heading: "Availability", content: "Service availability can depend on maintenance, Microsoft services, customer configuration, licensing, and network conditions." },
      { heading: "Suspension and termination", content: "Access may be limited for security, legal, non-payment, misuse, or material breach. Customers may stop using the service and revoke Microsoft consent." },
      { heading: "Liability", content: "To the extent permitted by law, Cloptyx is provided subject to the applicable customer agreement and is not a substitute for legal, regulatory, or security advice." },
    ],
  },
  security: {
    title: "Security",
    introduction: "Cloptyx is designed around least privilege, server-side Microsoft Graph access, and controlled tenant isolation.",
    sections: [
      { heading: "Identity and sessions", content: "Microsoft Entra ID OAuth and invitation-based platform accounts are supported. Production session, CSRF, OAuth-state, and tenant-selection cookies are Secure, HttpOnly, and SameSite protected." },
      { heading: "Data protection", content: "Microsoft refresh tokens are encrypted before storage. Secrets and Graph access remain server-side and are excluded from browser storage." },
      { heading: "Authorization", content: "Role and tenant-scope checks protect application routes. Microsoft Graph permissions are requested by capability and require administrator consent where Microsoft mandates it." },
      { heading: "Application security", content: "Same-origin checks, rate limiting, input validation, short-lived OAuth state, security headers, and explicit error states reduce common web risks." },
      { heading: "Operational security", content: "Security-sensitive changes should be reviewed, tested, logged, and deployed through controlled environments. Dependencies and permissions require periodic review." },
      { heading: "Report a concern", content: <a href="mailto:cloptyx@gmail.com" className="font-semibold text-[var(--accent)] hover:underline">Report security concerns to cloptyx@gmail.com</a> },
    ],
  },
  trust: {
    title: "Trust Center",
    introduction: "A clear view of Cloptyx data handling, Microsoft access, and current assurance boundaries.",
    sections: [
      { heading: "Data ownership", content: "Customers retain ownership of their organization and Microsoft 365 data. Cloptyx processes it only to provide authorized platform functions." },
      { heading: "Permission transparency", content: "The product identifies required Microsoft Graph permissions and service or license limitations instead of fabricating unavailable tenant values." },
      { heading: "Tenant isolation", content: "Tenant selection and server-side authorization restrict data access to the signed-in user’s permitted organization and tenant scope." },
      { heading: "Subprocessors", content: "Core dependencies may include Microsoft identity and Graph services, hosting, managed database, and transactional email providers configured by the operator." },
      { heading: "Assurance status", content: "Cloptyx does not claim a certification that has not been independently completed. Formal audits and additional compliance attestations remain roadmap items until verified." },
      { heading: "Policies", content: <span><Link href="/privacy" className="text-[var(--accent)] hover:underline">Privacy Notice</Link>, <Link href="/cookie-policy" className="text-[var(--accent)] hover:underline">Cookie Policy</Link>, and <Link href="/terms" className="text-[var(--accent)] hover:underline">Terms of Service</Link>.</span> },
    ],
  },
  support: {
    title: "Support",
    introduction: "Help with account access, Microsoft permissions, tenant connections, and platform operation.",
    sections: [
      { heading: "Support email", content: <a href="mailto:cloptyx@gmail.com" className="font-semibold text-[var(--accent)] hover:underline">cloptyx@gmail.com</a> },
      { heading: "Include with requests", content: "Provide the affected module, tenant name, approximate time, and correlation or request identifier. Never send passwords, client secrets, or access tokens." },
      { heading: "Security concerns", content: "Clearly mark suspected security incidents as urgent and include safe reproduction details." },
      { heading: "Self-service", content: "Use Cookie settings for browser preferences and Microsoft Entra ID to review or revoke tenant consent." },
    ],
  },
};

export default async function InformationPage({ params }: { params: Promise<{ info: string }> }) {
  const { info } = await params;
  const page = pages[info];
  if (!page) notFound();

  return (
    <main className="min-h-screen bg-[var(--app-bg)] p-5 text-[var(--text)]">
      <article className="surface-raised mx-auto max-w-5xl border border-[var(--border)] p-7 md:mt-6 md:p-10">
        <header className="flex items-center gap-3"><Logo size={52} /><span className="font-semibold text-[var(--text-strong)]">Cloptyx</span></header>
        <div className="mt-9 max-w-3xl">
          <p className="text-xs font-semibold uppercase text-[var(--text-muted)]">Last updated 29 July 2026</p>
          <h1 className="mt-3 text-3xl font-semibold text-[var(--text-strong)]">{page.title}</h1>
          <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">{page.introduction}</p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">{page.sections.map((section) => <section key={section.heading} className="surface-panel border border-[var(--border)] p-5"><h2 className="text-sm font-semibold text-[var(--text-strong)]">{section.heading}</h2><div className="mt-2 text-sm leading-6 text-[var(--text-muted)]">{section.content}</div></section>)}</div>
        <footer className="mt-9 flex flex-wrap gap-5 text-sm font-medium">
          <Link href="/" className="text-[var(--accent)] hover:underline">Return to sign in</Link>
          <Link href="/cookie-settings" className="text-[var(--accent)] hover:underline">Cookie settings</Link>
          <Link href="/trust" className="text-[var(--accent)] hover:underline">Trust Center</Link>
        </footer>
      </article>
    </main>
  );
}

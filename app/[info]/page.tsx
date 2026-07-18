import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo } from "@/components/brand/Logo";

type InformationSection = { heading: string; content: React.ReactNode };
type InformationPage = { title: string; introduction: string; sections: InformationSection[] };

const pages: Record<string, InformationPage> = {
  privacy: {
    title: "Privacy",
    introduction: "This summary explains how Cloptyx handles information when you use the service.",
    sections: [
      { heading: "Information collected", content: "Cloptyx processes account identity, tenant identifiers, approved Microsoft Graph data, and service diagnostics required to operate the platform." },
      { heading: "Authentication", content: "Microsoft authentication uses the official OAuth sign-in flow. Cloptyx never stores Microsoft account passwords." },
      { heading: "Data usage", content: "Information is used to provide requested tenant-management features, maintain security, and support service operation." },
      { heading: "Data security", content: "Access is restricted by approved permissions and protected using appropriate technical and organizational safeguards." },
      { heading: "Third-party services", content: "Cloptyx uses Microsoft Entra ID and Microsoft Graph to authenticate users and retrieve approved tenant information." },
      { heading: "Your rights", content: "You can review or revoke Cloptyx access through your Microsoft account and may request access, correction, or deletion where applicable." },
    ],
  },
  terms: {
    title: "Terms of Service",
    introduction: "These terms establish the basic conditions for using Cloptyx.",
    sections: [
      { heading: "Acceptance", content: "By accessing Cloptyx, you agree to use the service in accordance with these terms and applicable law." },
      { heading: "Service usage", content: "Cloptyx may be used only for authorized Microsoft 365 administration and assessment activities." },
      { heading: "User responsibilities", content: "You are responsible for account security, permission approvals, authorized use, and the accuracy of information provided to the service." },
      { heading: "Intellectual property", content: "Cloptyx and its original software, interface, and branding remain the property of their respective owner." },
      { heading: "Service availability", content: "Availability may be affected by maintenance, Microsoft services, network conditions, or other operational dependencies." },
      { heading: "Liability", content: "Cloptyx is provided subject to applicable agreements. Users remain responsible for reviewing recommendations and administrative changes." },
    ],
  },
  support: {
    title: "Support",
    introduction: "Contact Cloptyx support for assistance with access and platform operation.",
    sections: [
      { heading: "Support email", content: <a href="mailto:support@cloptyx.com" className="text-blue-700 hover:underline dark:text-blue-300">support@cloptyx.com</a> },
      { heading: "Business hours", content: "Monday to Friday, 9:00 AM to 6:00 PM UTC" },
      { heading: "Response time", content: "Within one business day" },
      { heading: "Support topics", content: "Sign-in, permissions, Microsoft Graph access, and general technical support." },
    ],
  },
};

export default async function InformationPage({ params }: { params: Promise<{ info: string }> }) {
  const { info } = await params;
  const page = pages[info];
  if (!page) notFound();

  return <main className="min-h-screen bg-[var(--app-bg)] p-5 text-slate-950 dark:text-slate-100">
    <article className="surface-raised mx-auto max-w-4xl border border-slate-200 p-7 dark:border-slate-700 md:mt-6 md:p-10">
      <header className="flex items-center gap-3"><Logo size={52} /><span className="font-semibold">Cloptyx</span></header>
      <div className="mt-9 max-w-2xl"><h1 className="text-3xl font-semibold">{page.title}</h1><p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{page.introduction}</p></div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">{page.sections.map((section) => <section key={section.heading} className="surface-panel p-4"><h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{section.heading}</h2><div className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{section.content}</div></section>)}</div>
      <Link href="/" className="mt-9 inline-flex text-sm font-medium text-blue-700 hover:underline dark:text-blue-300">Return to sign in</Link>
    </article>
  </main>;
}

import { Activity, AppWindow, Bell, Building2, CircleGauge, ClipboardCheck, Cloud, Database, FileText, KeyRound, Laptop, LayoutDashboard, LockKeyhole, Settings, ShieldCheck, Users, Workflow } from "lucide-react";

export type NavigationItem = { slug: string; label: string; icon: typeof LayoutDashboard; availability?: "live" | "planned" };
export type NavigationGroup = { title: string; items: NavigationItem[] };

export const navigation: NavigationGroup[] = [
  { title: "Overview", items: [
    { slug: "overview", label: "Tenant Overview", icon: LayoutDashboard, availability: "live" },
    { slug: "executive-summary", label: "Executive Summary", icon: FileText, availability: "live" },
    { slug: "security-posture", label: "Security Posture", icon: CircleGauge, availability: "planned" },
    { slug: "recent-activity", label: "Recent Changes", icon: Activity, availability: "live" },
  ] },
  { title: "Security", items: [
    { slug: "secure-score", label: "Microsoft Secure Score", icon: CircleGauge, availability: "live" },
    { slug: "compliance-report", label: "Compliance Report", icon: ClipboardCheck, availability: "live" },
    { slug: "critical-findings", label: "Critical Findings", icon: ShieldCheck, availability: "live" },
    { slug: "recommendations", label: "Recommendations", icon: ShieldCheck, availability: "live" },
    { slug: "defender-signals", label: "Defender Signals", icon: ShieldCheck, availability: "planned" },
    { slug: "audit-logs", label: "Audit Logs", icon: Activity, availability: "live" },
    { slug: "risky-events", label: "Risky Events", icon: Activity, availability: "planned" },
  ] },
  { title: "Identity", items: [
    { slug: "users", label: "Users", icon: Users, availability: "live" },
    { slug: "guest-users", label: "Guest Accounts", icon: Users, availability: "live" },
    { slug: "privileged-roles", label: "Privileged Roles", icon: LockKeyhole, availability: "planned" },
    { slug: "authentication-methods", label: "Authentication Methods", icon: KeyRound, availability: "planned" },
    { slug: "mfa-registration", label: "MFA Registration", icon: ShieldCheck, availability: "planned" },
    { slug: "identity-risk", label: "Identity Risk", icon: ShieldCheck, availability: "planned" },
    { slug: "sign-in-activity", label: "Sign-in Activity", icon: Activity, availability: "planned" },
  ] },
  { title: "Access Control", items: [
    { slug: "conditional-access", label: "Conditional Access", icon: KeyRound, availability: "live" },
    { slug: "authentication-strengths", label: "Authentication Strengths", icon: KeyRound, availability: "planned" },
    { slug: "named-locations", label: "Named Locations", icon: KeyRound, availability: "planned" },
    { slug: "access-reviews", label: "Access Reviews", icon: LockKeyhole, availability: "planned" },
    { slug: "entitlement-management", label: "Entitlement Management", icon: LockKeyhole, availability: "planned" },
  ] },
  { title: "Devices & Intune", items: [
    { slug: "intune-overview", label: "Intune Overview", icon: Laptop, availability: "live" },
    { slug: "devices", label: "Managed Devices", icon: Laptop, availability: "live" },
    { slug: "device-compliance", label: "Device Compliance", icon: ShieldCheck, availability: "live" },
    { slug: "device-configuration", label: "Device Configuration", icon: Settings, availability: "live" },
    { slug: "endpoint-security", label: "Endpoint Security", icon: ShieldCheck, availability: "planned" },
    { slug: "security-baselines", label: "Security Baselines", icon: ShieldCheck, availability: "live" },
    { slug: "update-rings", label: "Update Rings", icon: Workflow, availability: "planned" },
    { slug: "enrollment", label: "Enrollment", icon: Laptop, availability: "planned" },
    { slug: "intune-applications", label: "Intune Applications", icon: AppWindow, availability: "live" },
    { slug: "application-deployment", label: "Application Deployment", icon: AppWindow, availability: "planned" },
  ] },
  { title: "Applications", items: [
    { slug: "applications", label: "Enterprise Applications", icon: AppWindow, availability: "live" },
    { slug: "app-registrations", label: "App Registrations", icon: AppWindow, availability: "live" },
    { slug: "oauth-consent", label: "OAuth Consent", icon: LockKeyhole, availability: "planned" },
    { slug: "service-principals", label: "Service Principals", icon: AppWindow, availability: "live" },
    { slug: "app-credentials", label: "Application Credentials", icon: KeyRound, availability: "live" },
  ] },
  { title: "Collaboration & Data", items: [
    { slug: "exchange", label: "Exchange", icon: Cloud, availability: "planned" },
    { slug: "sharepoint", label: "SharePoint", icon: Cloud, availability: "planned" },
    { slug: "onedrive", label: "OneDrive", icon: Cloud, availability: "planned" },
    { slug: "teams", label: "Teams", icon: Cloud, availability: "planned" },
    { slug: "external-sharing", label: "External Sharing", icon: Cloud, availability: "planned" },
    { slug: "data-protection", label: "Data Protection", icon: ShieldCheck, availability: "planned" },
    { slug: "retention-dlp", label: "Retention & DLP", icon: ShieldCheck, availability: "planned" },
  ] },
  { title: "Governance", items: [
    { slug: "licenses", label: "Licenses", icon: FileText, availability: "live" },
    { slug: "domains", label: "Domains", icon: Building2, availability: "live" },
    { slug: "groups", label: "Groups", icon: Users, availability: "live" },
    { slug: "administrative-units", label: "Administrative Units", icon: Building2, availability: "planned" },
    { slug: "tenant-settings", label: "Tenant Settings", icon: Building2, availability: "live" },
    { slug: "compliance-overview", label: "Compliance Overview", icon: ShieldCheck, availability: "planned" },
  ] },
  { title: "Operations", items: [
    { slug: "reports", label: "Reports", icon: FileText, availability: "live" },
    { slug: "scheduled-assessments", label: "Scheduled Assessments", icon: Workflow, availability: "planned" },
    { slug: "automation", label: "Automation", icon: Workflow, availability: "planned" },
    { slug: "remediation-jobs", label: "Remediation Jobs", icon: Workflow, availability: "planned" },
    { slug: "notifications", label: "Notifications", icon: Bell, availability: "live" },
    { slug: "data-refresh", label: "Data Refresh Status", icon: Database, availability: "planned" },
    { slug: "integrations", label: "Integrations", icon: Workflow, availability: "planned" },
  ] },
  { title: "Platform", items: [
    { slug: "customer-tenants", label: "Customer Tenants", icon: Building2, availability: "planned" },
    { slug: "user-access", label: "User Access", icon: Users, availability: "planned" },
    { slug: "cloptyx-roles", label: "Cloptyx Roles", icon: LockKeyhole, availability: "planned" },
    { slug: "billing", label: "Billing", icon: FileText, availability: "planned" },
    { slug: "permission-center", label: "Data Access", icon: KeyRound, availability: "live" },
    { slug: "settings", label: "Settings", icon: Settings, availability: "live" },
    { slug: "support", label: "Support", icon: FileText, availability: "planned" },
    { slug: "product-information", label: "Product Information", icon: FileText, availability: "live" },
  ] },
];

export const navigationItems = navigation.flatMap((group) => group.items.map((item) => ({ ...item, category: group.title })));

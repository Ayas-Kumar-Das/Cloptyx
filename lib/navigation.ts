import { AppWindow, Archive, Article, ArrowsClockwise, Bell, Buildings, CalendarCheck, Certificate, ChartLineUp, Chats, CheckCircle, ClipboardText, Code, CreditCard, Crown, Cube, Database, Detective, DeviceMobile, DownloadSimple, EnvelopeSimple, Files, Fingerprint, Gauge, Gear, Globe, Handshake, HardDrive, Headset, House, IdentificationBadge, Info, Key, Laptop, Lightbulb, LockKey, LockLaminated, Mailbox, MapPin, Password, Plugs, Pulse, Robot, RocketLaunch, Scroll, Share, ShareNetwork, Shield, ShieldCheck, ShieldChevron, ShieldStar, SignIn, SlidersHorizontal, Stack, Storefront, Ticket, TreeStructure, UserCheck, UserFocus, UsersFour, UsersThree, WarningDiamond, WarningOctagon, Wrench } from "@phosphor-icons/react/ssr";

import type { Icon } from "@phosphor-icons/react/dist/lib/types";
export type NavigationItem = { slug: string; label: string; icon: Icon; availability?: "live" | "planned" };
export type NavigationGroup = { title: string; items: NavigationItem[] };

export const navigation: NavigationGroup[] = [
  { title: "Overview", items: [
    { slug: "overview", label: "Tenant Overview", icon: House, availability: "live" },
    { slug: "executive-summary", label: "Executive Summary", icon: Article, availability: "live" },
    { slug: "security-posture", label: "Security Posture", icon: Gauge, availability: "planned" },
    { slug: "recent-activity", label: "Recent Changes", icon: Pulse, availability: "live" },
  ] },
  { title: "Security", items: [
    { slug: "secure-score", label: "Microsoft Secure Score", icon: ShieldCheck, availability: "live" },
    { slug: "compliance-report", label: "Compliance Report", icon: ClipboardText, availability: "live" },
    { slug: "critical-findings", label: "Critical Findings", icon: WarningOctagon, availability: "live" },
    { slug: "recommendations", label: "Recommendations", icon: Lightbulb, availability: "live" },
    { slug: "defender-signals", label: "Defender Signals", icon: Detective, availability: "planned" },
    { slug: "audit-logs", label: "Audit Logs", icon: Scroll, availability: "live" },
    { slug: "risky-events", label: "Risky Events", icon: WarningDiamond, availability: "planned" },
  ] },
  { title: "Identity", items: [
    { slug: "users", label: "Users", icon: UsersThree, availability: "live" },
    { slug: "guest-users", label: "Guest Accounts", icon: UserFocus, availability: "live" },
    { slug: "privileged-roles", label: "Privileged Roles", icon: Crown, availability: "planned" },
    { slug: "authentication-methods", label: "Authentication Methods", icon: Password, availability: "planned" },
    { slug: "mfa-registration", label: "MFA Registration", icon: ShieldStar, availability: "planned" },
    { slug: "identity-risk", label: "Identity Risk", icon: IdentificationBadge, availability: "planned" },
    { slug: "sign-in-activity", label: "Sign-in Activity", icon: SignIn, availability: "planned" },
  ] },
  { title: "Access Control", items: [
    { slug: "conditional-access", label: "Conditional Access", icon: LockKey, availability: "live" },
    { slug: "authentication-strengths", label: "Authentication Strengths", icon: ShieldChevron, availability: "live" },
    { slug: "named-locations", label: "Named Locations", icon: MapPin, availability: "live" },
    { slug: "access-reviews", label: "Access Reviews", icon: UserCheck, availability: "live" },
    { slug: "entitlement-management", label: "Entitlement Management", icon: UsersFour, availability: "live" },
  ] },
  { title: "Devices & Intune", items: [
    { slug: "intune-overview", label: "Intune Overview", icon: DeviceMobile, availability: "live" },
    { slug: "intune-monitoring", label: "Monitoring", icon: Pulse, availability: "live" },
    { slug: "devices", label: "Managed Devices", icon: Laptop, availability: "live" },
    { slug: "device-compliance", label: "Device Compliance", icon: CheckCircle, availability: "live" },
    { slug: "device-configuration", label: "Device Configuration", icon: SlidersHorizontal, availability: "live" },
    { slug: "endpoint-security", label: "Endpoint Security", icon: Shield, availability: "live" },
    { slug: "security-baselines", label: "Security Baselines", icon: Stack, availability: "live" },
    { slug: "scripts-remediations", label: "Scripts & Remediations", icon: Code, availability: "live" },
    { slug: "windows-updates", label: "Windows Updates", icon: ArrowsClockwise, availability: "live" },
    { slug: "enrollment", label: "Enrollment", icon: DownloadSimple, availability: "live" },
    { slug: "intune-applications", label: "Intune Applications", icon: AppWindow, availability: "live" },
    { slug: "application-deployment", label: "Application Deployment", icon: RocketLaunch, availability: "planned" },
  ] },
  { title: "Applications", items: [
    { slug: "applications", label: "Enterprise Applications", icon: AppWindow, availability: "live" },
    { slug: "app-registrations", label: "App Registrations", icon: Code, availability: "live" },
    { slug: "oauth-consent", label: "OAuth Consent", icon: Handshake, availability: "planned" },
    { slug: "service-principals", label: "Service Principals", icon: Plugs, availability: "live" },
    { slug: "app-credentials", label: "Application Credentials", icon: Certificate, availability: "live" },
  ] },
  { title: "Collaboration & Data", items: [
    { slug: "exchange", label: "Exchange", icon: Mailbox, availability: "live" },
    { slug: "sharepoint", label: "SharePoint", icon: ShareNetwork, availability: "live" },
    { slug: "onedrive", label: "OneDrive", icon: HardDrive, availability: "live" },
    { slug: "teams", label: "Teams", icon: Chats, availability: "live" },
    { slug: "external-sharing", label: "External Sharing", icon: Share, availability: "live" },
    { slug: "data-protection", label: "Data Protection", icon: LockLaminated, availability: "live" },
    { slug: "retention-dlp", label: "Retention & DLP", icon: Archive, availability: "live" },
  ] },
  { title: "Governance", items: [
    { slug: "licenses", label: "Licenses", icon: Ticket, availability: "live" },
    { slug: "domains", label: "Domains", icon: Globe, availability: "live" },
    { slug: "groups", label: "Groups", icon: UsersThree, availability: "live" },
    { slug: "administrative-units", label: "Administrative Units", icon: TreeStructure, availability: "planned" },
    { slug: "tenant-settings", label: "Tenant Settings", icon: Buildings, availability: "live" },
    { slug: "compliance-overview", label: "Compliance Overview", icon: ChartLineUp, availability: "planned" },
  ] },
  { title: "Operations", items: [
    { slug: "reports", label: "Reports", icon: Files, availability: "live" },
    { slug: "scheduled-assessments", label: "Scheduled Assessments", icon: CalendarCheck, availability: "planned" },
    { slug: "automation", label: "Automation", icon: Robot, availability: "planned" },
    { slug: "remediation-jobs", label: "Remediation Jobs", icon: Wrench, availability: "planned" },
    { slug: "notifications", label: "Notifications", icon: Bell, availability: "live" },
    { slug: "data-refresh", label: "Data Refresh Status", icon: Database, availability: "planned" },
    { slug: "integrations", label: "Integrations", icon: Cube, availability: "planned" },
  ] },
  { title: "Platform", items: [
    { slug: "tenant-management", label: "Tenant Management", icon: Storefront, availability: "live" },
    { slug: "user-management", label: "User Management", icon: UserCheck, availability: "live" },
    { slug: "invitation-history", label: "Invitation History", icon: EnvelopeSimple, availability: "live" },
    { slug: "platform-audit", label: "Platform Audit Logs", icon: Scroll, availability: "live" },
    { slug: "cloptyx-roles", label: "Cloptyx Roles", icon: Fingerprint, availability: "planned" },
    { slug: "billing", label: "Billing", icon: CreditCard, availability: "planned" },
    { slug: "permission-center", label: "Data Access", icon: Key, availability: "live" },
    { slug: "settings", label: "Settings", icon: Gear, availability: "live" },
    { slug: "support", label: "Support", icon: Headset, availability: "planned" },
    { slug: "product-information", label: "Product Information", icon: Info, availability: "live" },
  ] },
];

export const navigationItems = navigation.flatMap((group) => group.items.map((item) => ({ ...item, category: group.title })));

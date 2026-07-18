import { notFound } from "next/navigation";
import { DashboardSection } from "@/components/dashboard/DashboardSection";
import { navigationItems } from "@/lib/navigation";

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!navigationItems.some((item) => item.slug === section)) notFound();
  return <DashboardSection section={section} />;
}

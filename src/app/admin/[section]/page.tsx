import { notFound } from "next/navigation";
import { adminSections } from "@/features/admin/navigation";
import { AdminSection } from "@/features/admin/views/admin-section";
export function generateStaticParams() {
  return adminSections.map((section) => ({ section }));
}
export default async function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!adminSections.includes(section)) notFound();
  return <AdminSection section={section} />;
}

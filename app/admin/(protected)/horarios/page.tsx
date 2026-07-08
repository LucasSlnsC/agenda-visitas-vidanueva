import { SchedulesManager } from "@/components/admin/schedules-manager";

export const metadata = { title: "Horarios" };

export default async function SchedulesPage({ searchParams }: { searchParams: Promise<{ propertyId?: string }> }) {
  const { propertyId } = await searchParams;
  return <SchedulesManager initialPropertyId={propertyId} />;
}

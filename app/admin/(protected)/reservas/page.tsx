import { BookingsManager } from "@/components/admin/bookings-manager";

export const metadata = { title: "Reservas" };

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ propertyId?: string }> }) {
  const { propertyId } = await searchParams;
  return <BookingsManager initialPropertyId={propertyId} />;
}

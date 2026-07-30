import { getRooms } from "@/services/rooms";
import { AdminReservationsView } from "./admin-reservations-view";

export const dynamic = "force-dynamic";

export default async function AdminReservationsPage() {
  const rooms = await getRooms();

  return <AdminReservationsView rooms={rooms} />;
}

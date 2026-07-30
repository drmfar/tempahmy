import { getMyReservations } from "@/services/reservations";
import { MyReservationsView } from "./my-reservations-view";

export const dynamic = "force-dynamic";

export default async function ReservationsPage() {
  const reservations = await getMyReservations();

  return <MyReservationsView reservations={reservations} />;
}

import { getRooms } from "@/services/rooms";
import { NewReservationView } from "./new-reservation-view";

export const dynamic = "force-dynamic";

interface NewReservationPageProps {
  searchParams: Promise<{ roomId?: string }>;
}

export default async function NewReservationPage({
  searchParams,
}: NewReservationPageProps) {
  const { roomId } = await searchParams;
  const rooms = await getRooms();

  return <NewReservationView preSelectedRoomId={roomId} rooms={rooms} />;
}

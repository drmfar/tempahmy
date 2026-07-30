import { notFound } from "next/navigation";
import { getRoomById } from "@/services/rooms";
import { RoomDetailView } from "@/components/features/rooms/room-detail-view";

interface RoomDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function RoomDetailPage({ params }: RoomDetailPageProps) {
  const { id } = await params;
  const room = await getRoomById(id);

  if (!room) {
    notFound();
  }

  return <RoomDetailView room={room} />;
}

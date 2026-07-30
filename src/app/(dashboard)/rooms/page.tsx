import { getProfile } from "@/features/auth/auth-actions";
import { getRooms } from "@/services/rooms";
import { redirect } from "next/navigation";
import { RoomAdminTable } from "@/components/features/rooms/room-admin-table";
import { RoomFormDialog } from "@/components/features/rooms/room-form-dialog";

export const dynamic = "force-dynamic";

export default async function RoomsPage() {
  const profile = await getProfile();

  if (!profile || profile.role !== "admin") {
    redirect("/dashboard");
  }

  const rooms = await getRooms();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Pengurusan Bilik
          </h1>
          <p className="text-sm text-muted-foreground">
            Tambah, edit, dan padam bilik yang tersedia.
          </p>
        </div>
        <RoomFormDialog />
      </div>

      <RoomAdminTable rooms={rooms} />
    </div>
  );
}

"use client";

import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RoomFormDialog } from "@/components/features/rooms/room-form-dialog";
import { DeleteRoomDialog } from "@/components/features/rooms/delete-room-dialog";
import type { Room } from "@/types/database";
import { useRouter } from "next/navigation";
import { PackageOpen } from "lucide-react";

const STATUS_MAP: Record<
  Room["status"],
  {
    label: string;
    variant: "default" | "secondary" | "destructive" | "outline";
  }
> = {
  active: { label: "Aktif", variant: "default" },
  inactive: { label: "Tidak Aktif", variant: "secondary" },
  maintenance: { label: "Penyelenggaraan", variant: "outline" },
};

interface RoomAdminTableProps {
  rooms: Room[];
}

export function RoomAdminTable({ rooms }: RoomAdminTableProps) {
  const router = useRouter();

  const handleSuccess = () => {
    router.refresh();
  };

  if (rooms.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed py-16 text-center">
        <PackageOpen className="mb-3 size-10 text-muted-foreground" />
        <p className="text-sm font-medium text-muted-foreground">
          Tiada bilik ditemui
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Klik &ldquo;Tambah Bilik&rdquo; untuk menambah bilik baharu.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Gambar</TableHead>
            <TableHead>Nama</TableHead>
            <TableHead>Lokasi</TableHead>
            <TableHead>Kapasiti</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-[100px]">Tindakan</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rooms.map((room) => {
            const statusInfo = STATUS_MAP[room.status];
            return (
              <TableRow key={room.id}>
                <TableCell>
                  {room.image ? (
                    <img
                      src={room.image}
                      alt={room.name}
                      className="h-10 w-14 rounded-md border object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-14 items-center justify-center rounded-md border bg-muted text-xs text-muted-foreground">
                      Tiada
                    </div>
                  )}
                </TableCell>
                <TableCell className="font-medium">{room.name}</TableCell>
                <TableCell className="text-muted-foreground">
                  {room.location ?? "—"}
                </TableCell>
                <TableCell>{room.capacity ?? "—"}</TableCell>
                <TableCell>
                  <Badge variant={statusInfo.variant}>
                    {statusInfo.label}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <RoomFormDialog room={room} onSuccess={handleSuccess} />
                    <DeleteRoomDialog
                      roomId={room.id}
                      roomName={room.name}
                      onSuccess={handleSuccess}
                    />
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

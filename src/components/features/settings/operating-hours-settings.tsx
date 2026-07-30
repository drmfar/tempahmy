"use client";

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { OperatingHoursForm } from "@/components/features/settings/operating-hours-form";
import type { OperatingHoursFormValues } from "@/components/features/settings/operating-hours-form";
import { updateRoomOperatingHours } from "@/services/settings";
import { toast } from "@/components/ui/toast";
import type { Room } from "@/types/database";
import { Pencil, Clock } from "lucide-react";

interface OperatingHoursSettingsProps {
  rooms: Room[];
}

/**
 * Displays a table of rooms and their operating hours.
 * Each room has an edit button that opens a dialog with the OperatingHoursForm.
 */
export function OperatingHoursSettings({ rooms }: OperatingHoursSettingsProps) {
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleEditClick = (room: Room) => {
    setEditingRoom(room);
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSave = async (hours: OperatingHoursFormValues) => {
    if (!editingRoom) return;

    setIsSubmitting(true);
    setFormError(null);

    try {
      const result = await updateRoomOperatingHours(editingRoom.id, hours);
      if (result.success) {
        toast.add({
          type: "success",
          title: "Waktu operasi berjaya dikemaskini",
        });
        setDialogOpen(false);
        setEditingRoom(null);
      } else {
        setFormError(result.error ?? "Gagal mengemaskini waktu operasi");
      }
    } catch {
      setFormError("Ralat tidak dijangka berlaku");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setDialogOpen(false);
    setEditingRoom(null);
    setFormError(null);
  };

  const activeRooms = rooms.filter((r) => r.status === "active");

  if (activeRooms.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed py-16 text-center">
        <Clock className="mb-3 size-10 text-muted-foreground" />
        <p className="text-sm font-medium text-muted-foreground">
          Tiada bilik aktif
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Tambah bilik dahulu untuk menetapkan waktu operasi.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Bilik</TableHead>
              <TableHead>Masa Mula</TableHead>
              <TableHead>Masa Tamat</TableHead>
              <TableHead className="w-[80px]">Tindakan</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {activeRooms.map((room) => {
              const hours = room.operating_hours as { start: string; end: string } | null;
              return (
                <TableRow key={room.id}>
                  <TableCell className="font-medium">{room.name}</TableCell>
                  <TableCell>{hours?.start ?? "—"}</TableCell>
                  <TableCell>{hours?.end ?? "—"}</TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => handleEditClick(room)}
                      aria-label={`Edit waktu operasi ${room.name}`}
                    >
                      <Pencil />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Waktu Operasi</DialogTitle>
            <DialogDescription>
              Tetapkan masa mula dan masa tamat operasi bilik.
            </DialogDescription>
          </DialogHeader>
          {editingRoom && (
            <OperatingHoursForm
              initialHours={
                (editingRoom.operating_hours as OperatingHoursFormValues | null) ?? undefined
              }
              roomName={editingRoom.name}
              onSave={handleSave}
              onCancel={handleCancel}
              isSubmitting={isSubmitting}
              error={formError ?? undefined}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

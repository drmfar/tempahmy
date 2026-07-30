"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RoomForm } from "@/components/features/rooms/room-form";
import {
  createRoom,
  updateRoom,
  type RoomFormValues,
} from "@/services/rooms";
import { toast } from "@/components/ui/toast";
import type { Room } from "@/types/database";
import { Plus, Pencil } from "lucide-react";

interface RoomFormDialogProps {
  room?: Room | null;
  trigger?: React.ReactNode;
  onSuccess?: () => void;
}

export function RoomFormDialog({
  room,
  trigger,
  onSuccess,
}: RoomFormDialogProps) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditing = !!room;
  const title = isEditing ? "Edit Bilik" : "Tambah Bilik";
  const description = isEditing
    ? "Kemaskini maklumat bilik sedia ada."
    : "Tambah bilik baharu ke dalam sistem.";

  const handleSubmit = async (values: RoomFormValues) => {
    setIsSubmitting(true);

    try {
      if (isEditing && room) {
        const result = await updateRoom(room.id, values);
        if (result.success) {
          toast.add({ type: "success", title: "Bilik berjaya dikemaskini" });
          setOpen(false);
          onSuccess?.();
        } else {
          toast.add({ type: "error", title: result.error ?? "Gagal mengemaskini bilik" });
        }
      } else {
        const result = await createRoom(values);
        if (result.success) {
          toast.add({ type: "success", title: "Bilik berjaya ditambah" });
          setOpen(false);
          onSuccess?.();
        } else {
          toast.add({ type: "error", title: result.error ?? "Gagal menambah bilik" });
        }
      }
    } catch {
      toast.add({ type: "error", title: "Ralat tidak dijangka berlaku" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ?? (
        <Button
          onClick={() => setOpen(true)}
          variant={isEditing ? "ghost" : "default"}
          size={isEditing ? "icon-sm" : "default"}
          aria-label={title}
        >
          {isEditing ? <Pencil /> : <Plus />}
          {isEditing ? null : "Tambah Bilik"}
        </Button>
      )}
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <RoomForm
          room={room}
          onSubmit={handleSubmit}
          submitLabel={isEditing ? "Simpan" : "Tambah"}
          isSubmitting={isSubmitting}
        />
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { deleteRoom } from "@/services/rooms";
import { toast } from "@/components/ui/toast";
import { Trash2, Loader2 } from "lucide-react";

interface DeleteRoomDialogProps {
  roomId: string;
  roomName: string;
  trigger?: React.ReactNode;
  onSuccess?: () => void;
}

export function DeleteRoomDialog({
  roomId,
  roomName,
  trigger,
  onSuccess,
}: DeleteRoomDialogProps) {
  const [open, setOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);

    try {
      const result = await deleteRoom(roomId);
      if (result.success) {
        toast.add({ type: "success", title: "Bilik berjaya dipadam" });
        setOpen(false);
        onSuccess?.();
      } else {
        toast.add({ type: "error", title: result.error ?? "Gagal memadam bilik" });
      }
    } catch {
      toast.add({ type: "error", title: "Ralat tidak dijangka berlaku" });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ?? (
        <Button
          onClick={() => setOpen(true)}
          variant="ghost"
          size="icon-sm"
          aria-label="Padam Bilik"
        >
          <Trash2 className="text-destructive" />
        </Button>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Padam Bilik</DialogTitle>
          <DialogDescription>
            Anda pasti untuk memadam bilik{" "}
            <span className="font-semibold text-foreground">{roomName}</span>?
            Tindakan ini tidak boleh dikembalikan.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={isDeleting}
          >
            Batal
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting && <Loader2 className="animate-spin" />}
            Padam
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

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
import { cancelMyReservation } from "@/services/reservations";
import { toast } from "@/components/ui/toast";
import { Ban, Loader2 } from "lucide-react";
import type { Reservation } from "@/types/database";
import { formatDateMalay } from "@/lib/reservation-utils";

// ─── Component ──────────────────────────────────────────────────────────

interface CancelReservationDialogProps {
  reservation: Reservation;
  trigger?: React.ReactNode;
  onSuccess?: () => void;
}

export function CancelReservationDialog({
  reservation,
  trigger,
  onSuccess,
}: CancelReservationDialogProps) {
  const [open, setOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const handleCancel = async () => {
    setIsCancelling(true);

    try {
      const result = await cancelMyReservation(reservation.id);
      if (result.success) {
        toast.add({ type: "success", title: "Tempahan berjaya dibatalkan" });
        setOpen(false);
        onSuccess?.();
      } else {
        toast.add({
          type: "error",
          title: result.error ?? "Gagal membatalkan tempahan",
        });
      }
    } catch {
      toast.add({ type: "error", title: "Ralat tidak dijangka berlaku" });
    } finally {
      setIsCancelling(false);
    }
  };

  const roomName =
    (reservation.rooms as { name?: string } | undefined)?.name ??
    "Bilik";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ?? (
        <Button
          onClick={(e) => {
            e.stopPropagation();
            setOpen(true);
          }}
          variant="destructive"
          size="sm"
        >
          <Ban className="size-3.5" />
          Batal
        </Button>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Batal Tempahan</DialogTitle>
          <DialogDescription>
            Adakah anda pasti untuk membatalkan tempahan ini?
          </DialogDescription>
        </DialogHeader>

        {/* Reservation details summary */}
        <div className="rounded-lg border bg-muted/30 p-3 text-sm">
          <div className="flex flex-col gap-1">
            <p>
              <span className="font-medium">Bilik:</span> {roomName}
            </p>
            <p>
              <span className="font-medium">Tarikh:</span>{" "}
              {formatDateMalay(reservation.date)}
            </p>
            <p>
              <span className="font-medium">Masa:</span> {reservation.start_time}{" "}
              - {reservation.end_time}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={isCancelling}
          >
            Kembali
          </Button>
          <Button
            variant="destructive"
            onClick={handleCancel}
            disabled={isCancelling}
          >
            {isCancelling && <Loader2 className="animate-spin" />}
            Ya, Batal Tempahan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

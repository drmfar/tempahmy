"use client";

import { useState, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { XCircle, Loader2 } from "lucide-react";

interface RejectReservationDialogProps {
  reservationId: string;
  /** Display name for the reservation (e.g. room name + date) */
  reservationLabel?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onConfirm: (id: string, reason: string) => Promise<void>;
}

export function RejectReservationDialog({
  reservationId,
  reservationLabel,
  open: controlledOpen,
  onOpenChange,
  onConfirm,
}: RejectReservationDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? (onOpenChange ?? (() => {})) : setInternalOpen;

  const handleConfirm = useCallback(async () => {
    if (!reason.trim()) {
      setError("Sila masukkan sebab penolakan");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onConfirm(reservationId, reason.trim());
      setOpen(false);
      setReason("");
    } catch {
      setError("Gagal menolak tempahan");
    } finally {
      setIsSubmitting(false);
    }
  }, [reservationId, reason, onConfirm, setOpen]);

  const handleOpenChange = useCallback(
    (newOpen: boolean) => {
      setOpen(newOpen);
      if (!newOpen) {
        setReason("");
        setError(null);
      }
    },
    [setOpen]
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {!isControlled && (
        <DialogTrigger
          render={
            <Button variant="destructive" size="sm">
              <XCircle className="size-3.5" />
              Tolak
            </Button>
          }
        />
      )}
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Tolak Tempahan</DialogTitle>
          <DialogDescription>
            {reservationLabel
              ? `Anda akan menolak tempahan untuk: ${reservationLabel}`
              : "Anda akan menolak tempahan ini"}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2">
          <Label htmlFor="rejection-reason">
            Sebab Penolakan <span className="text-destructive">*</span>
          </Label>
          <Textarea
            id="rejection-reason"
            placeholder="Masukkan sebab penolakan..."
            rows={4}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (error) setError(null);
            }}
            disabled={isSubmitting}
          />
          {error && (
            <p className="text-xs text-destructive" role="alert">
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isSubmitting}
          >
            Batal
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            disabled={isSubmitting || !reason.trim()}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Menolak...
              </>
            ) : (
              "Sah Tolak"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

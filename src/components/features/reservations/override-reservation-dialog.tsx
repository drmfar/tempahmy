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
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { AlertTriangle, Zap, Loader2 } from "lucide-react";

interface ConflictInfo {
  id: string;
  roomName?: string;
  date: string;
  startTime: string;
  endTime: string;
  userName?: string;
  class?: string;
}

interface OverrideReservationDialogProps {
  reservationId: string;
  reservationLabel?: string;
  conflicts?: ConflictInfo[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onConfirm: (id: string) => Promise<void>;
}

export function OverrideReservationDialog({
  reservationId,
  reservationLabel,
  conflicts,
  open: controlledOpen,
  onOpenChange,
  onConfirm,
}: OverrideReservationDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? (onOpenChange ?? (() => {})) : setInternalOpen;

  const handleConfirm = useCallback(async () => {
    setIsSubmitting(true);
    setError(null);

    try {
      await onConfirm(reservationId);
      setOpen(false);
    } catch {
      setError("Gagal melakukan paksa lulus");
    } finally {
      setIsSubmitting(false);
    }
  }, [reservationId, onConfirm, setOpen]);

  const handleOpenChange = useCallback(
    (newOpen: boolean) => {
      setOpen(newOpen);
      if (!newOpen) {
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
            <Button variant="outline" size="sm">
              <Zap className="size-3.5" />
              Paksa Lulus
            </Button>
          }
        />
      )}
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="size-4 text-amber-500" />
            Paksa Lulus
          </DialogTitle>
          <DialogDescription>
            Anda akan meluluskan tempahan ini walaupun terdapat konflik dengan
            tempahan sedia ada. Tindakan ini akan direkodkan untuk audit.
          </DialogDescription>
        </DialogHeader>

        {reservationLabel && (
          <p className="text-sm font-medium">{reservationLabel}</p>
        )}

        {conflicts && conflicts.length > 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/30">
            <p className="mb-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
              Tempahan Berkonflik ({conflicts.length})
            </p>
            <div className="flex flex-col gap-2">
              {conflicts.map((conflict, idx) => (
                <div key={conflict.id}>
                  {idx > 0 && <Separator className="my-2" />}
                  <div className="flex flex-col gap-1 text-xs">
                    <div className="flex items-center gap-2">
                      <Badge variant="destructive">Konflik</Badge>
                      <span className="font-medium text-foreground">
                        {conflict.startTime} - {conflict.endTime}
                      </span>
                    </div>
                    {conflict.userName && (
                      <p className="text-muted-foreground">
                        Penempah: {conflict.userName}
                        {conflict.class && ` (${conflict.class})`}
                      </p>
                    )}
                    <p className="text-muted-foreground">
                      Tarikh: {conflict.date}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {error && (
          <p className="text-xs text-destructive" role="alert">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isSubmitting}
          >
            Batal
          </Button>
          <Button
            variant="default"
            onClick={handleConfirm}
            disabled={isSubmitting}
            className="bg-amber-600 text-white hover:bg-amber-700"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Memproses...
              </>
            ) : (
              <>
                <Zap className="size-3.5" />
                Sah Paksa Lulus
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

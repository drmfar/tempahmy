"use client";

import { useState, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  getStatusLabel,
  updateReservationStatus,
  type CalendarEvent,
} from "@/services/calendar";
import { useAuth } from "@/features/auth/auth-provider";
import {
  Calendar,
  Clock,
  User,
  GraduationCap,
  BookOpen,
  FileText,
  DoorOpen,
  CheckCircle,
  XCircle,
  Ban,
  Loader2,
} from "lucide-react";

interface EventDetailsProps {
  /** The calendar event to display, or null to hide */
  event: CalendarEvent | null;
  /** Called when the dialog is closed */
  onClose: () => void;
  /** Called after a status change */
  onStatusChanged?: () => void;
}

/**
 * EventDetails shows a dialog with reservation details.
 * Admin users can approve, reject, or cancel the reservation.
 */
export function EventDetails({ event, onClose, onStatusChanged }: EventDetailsProps) {
  const { profile } = useAuth();
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = profile?.role === "admin";
  const isPending = event?.extendedProps.status === "pending";

  const handleStatusUpdate = useCallback(
    async (status: "approved" | "rejected" | "cancelled") => {
      if (!event) return;

      setUpdating(true);
      setError(null);

      try {
        const result = await updateReservationStatus(
          event.extendedProps.reservationId,
          status
        );

        if (result.success) {
          onStatusChanged?.();
          onClose();
        } else {
          setError(result.error ?? "Gagal mengemaskini status");
        }
      } catch {
        setError("Ralat tidak dijangka berlaku");
      } finally {
        setUpdating(false);
      }
    },
    [event, onStatusChanged, onClose]
  );

  if (!event) return null;

  const props = event.extendedProps;
  const statusLabel = getStatusLabel(props.status);

  // Determine badge variant based on status
  const statusVariant: "default" | "secondary" | "destructive" =
    props.status === "approved"
      ? "destructive"
      : props.status === "pending"
        ? "secondary"
        : "default";

  return (
    <Dialog open={!!event} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Butiran Tempahan</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-3 text-sm">
          {/* Status badge */}
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Status</span>
            <Badge variant={statusVariant}>{statusLabel}</Badge>
          </div>

          <Separator />

          {/* Room */}
          <div className="flex items-center gap-2">
            <DoorOpen className="size-4 text-muted-foreground shrink-0" />
            <span className="text-muted-foreground">Bilik:</span>
            <span className="font-medium">{props.roomName}</span>
          </div>

          {/* Date */}
          <div className="flex items-center gap-2">
            <Calendar className="size-4 text-muted-foreground shrink-0" />
            <span className="text-muted-foreground">Tarikh:</span>
            <span className="font-medium">{props.date}</span>
          </div>

          {/* Time */}
          <div className="flex items-center gap-2">
            <Clock className="size-4 text-muted-foreground shrink-0" />
            <span className="text-muted-foreground">Masa:</span>
            <span className="font-medium">
              {props.startTime} - {props.endTime}
            </span>
          </div>

          {/* User */}
          <div className="flex items-center gap-2">
            <User className="size-4 text-muted-foreground shrink-0" />
            <span className="text-muted-foreground">Pengguna:</span>
            <span className="font-medium">{props.userName || "—"}</span>
          </div>

          {props.class && (
            <div className="flex items-center gap-2">
              <GraduationCap className="size-4 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Kelas:</span>
              <span className="font-medium">{props.class}</span>
            </div>
          )}

          {props.subject && (
            <div className="flex items-center gap-2">
              <BookOpen className="size-4 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Mata Pelajaran:</span>
              <span className="font-medium">{props.subject}</span>
            </div>
          )}

          {props.purpose && (
            <div className="flex items-start gap-2">
              <FileText className="mt-0.5 size-4 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Tujuan:</span>
              <span className="font-medium">{props.purpose}</span>
            </div>
          )}
        </div>

        {/* Admin action buttons */}
        {isAdmin && isPending && (
          <>
            <Separator />
            <div className="flex flex-col gap-2">
              <p className="text-xs text-muted-foreground">Tindakan Admin:</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => handleStatusUpdate("approved")}
                  disabled={updating}
                  className="gap-1.5"
                >
                  <CheckCircle className="size-3.5" />
                  Luluskan
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleStatusUpdate("rejected")}
                  disabled={updating}
                  className="gap-1.5"
                >
                  <XCircle className="size-3.5" />
                  Tolak
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleStatusUpdate("cancelled")}
                  disabled={updating}
                  className="gap-1.5"
                >
                  <Ban className="size-3.5" />
                  Batal
                </Button>
              </div>
            </div>
          </>
        )}

        {/* Cancel button for approved reservations (admin) */}
        {isAdmin && props.status === "approved" && (
          <>
            <Separator />
            <div className="flex flex-col gap-2">
              <p className="text-xs text-muted-foreground">Tindakan Admin:</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleStatusUpdate("cancelled")}
                disabled={updating}
                className="gap-1.5 w-fit"
              >
                <Ban className="size-3.5" />
                Batalkan Tempahan
              </Button>
            </div>
          </>
        )}

        {/* Error message */}
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        {/* Loading indicator */}
        {updating && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Mengemaskini...
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={updating}>
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

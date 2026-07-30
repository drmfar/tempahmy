"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  CheckCircle,
  XCircle,
  Zap,
  Ban,
  Loader2,
} from "lucide-react";
import { RejectReservationDialog } from "@/components/features/reservations/reject-reservation-dialog";
import { OverrideReservationDialog } from "@/components/features/reservations/override-reservation-dialog";
import type { Reservation } from "@/types/database";

interface ReservationActionsProps {
  reservation: Reservation;
  /** Conflicting reservations if known (for override dialog) */
  conflicts?: Array<{
    id: string;
    roomName?: string;
    date: string;
    startTime: string;
    endTime: string;
    userName?: string;
    class?: string;
  }>;
  onApprove: (id: string) => Promise<{ success: boolean; error?: string }>;
  onReject: (id: string, reason: string) => Promise<{ success: boolean; error?: string }>;
  onOverride: (id: string) => Promise<{ success: boolean; error?: string }>;
  onCancel: (id: string) => Promise<{ success: boolean; error?: string }>;
  onError?: (message: string) => void;
  onSuccess?: (message: string) => void;
}

type ActionStatus = "idle" | "loading";
type ActionType = "approve" | "reject" | "override" | "cancel" | null;

export function ReservationActions({
  reservation,
  conflicts,
  onApprove,
  onReject,
  onOverride,
  onCancel,
  onError,
  onSuccess,
}: ReservationActionsProps) {
  const [activeAction, setActiveAction] = useState<ActionType>(null);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [overrideDialogOpen, setOverrideDialogOpen] = useState(false);

  const wrapAction = useCallback(
    (action: ActionType, fn: () => Promise<{ success: boolean; error?: string }>) =>
      async () => {
        setActiveAction(action);
        try {
          const result = await fn();
          if (result.success) {
            onSuccess?.(getSuccessMessage(action));
          } else if (result.error) {
            onError?.(result.error);
          }
        } catch {
          onError?.("Ralat tidak dijangka berlaku");
        } finally {
          setActiveAction(null);
        }
      },
    [onSuccess, onError]
  );

  return (
    <div className="flex items-center gap-1.5">
      {/* Approve button (for pending) */}
      {reservation.status === "pending" && (
        <Button
          variant="default"
          size="xs"
          disabled={activeAction !== null}
          onClick={wrapAction("approve", () => onApprove(reservation.id))}
        >
          {activeAction === "approve" ? (
            <Loader2 className="size-3 animate-spin" />
          ) : (
            <CheckCircle className="size-3" />
          )}
          Lulus
        </Button>
      )}

      {/* Reject button (for pending) */}
      {reservation.status === "pending" && (
        <RejectReservationDialog
          reservationId={reservation.id}
          open={rejectDialogOpen}
          onOpenChange={setRejectDialogOpen}
          onConfirm={async (id, reason) => {
            setActiveAction("reject");
            try {
              const result = await onReject(id, reason);
              if (result.success) {
                onSuccess?.(getSuccessMessage("reject"));
                setRejectDialogOpen(false);
              } else if (result.error) {
                onError?.(result.error);
              }
            } catch {
              onError?.("Ralat tidak dijangka berlaku");
            } finally {
              setActiveAction(null);
            }
          }}
        />
      )}

      {/* Override button (for pending - force approve with conflicts) */}
      {reservation.status === "pending" && (
        <OverrideReservationDialog
          reservationId={reservation.id}
          conflicts={conflicts}
          open={overrideDialogOpen}
          onOpenChange={setOverrideDialogOpen}
          onConfirm={async (id) => {
            setActiveAction("override");
            try {
              const result = await onOverride(id);
              if (result.success) {
                onSuccess?.(getSuccessMessage("override"));
                setOverrideDialogOpen(false);
              } else if (result.error) {
                onError?.(result.error);
              }
            } catch {
              onError?.("Ralat tidak dijangka berlaku");
            } finally {
              setActiveAction(null);
            }
          }}
        />
      )}

      {/* Cancel button (for any non-terminated status) */}
      {reservation.status !== "cancelled" &&
        reservation.status !== "rejected" &&
        reservation.status !== "completed" && (
          <Button
            variant="ghost"
            size="xs"
            disabled={activeAction !== null}
            onClick={wrapAction("cancel", () => onCancel(reservation.id))}
            className="text-muted-foreground hover:text-destructive"
          >
            {activeAction === "cancel" ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <Ban className="size-3" />
            )}
            Batal
          </Button>
        )}
    </div>
  );
}

function getSuccessMessage(action: ActionType): string {
  switch (action) {
    case "approve":
      return "Tempahan telah diluluskan";
    case "reject":
      return "Tempahan telah ditolak";
    case "override":
      return "Tempahan telah diluluskan (Paksa Lulus)";
    case "cancel":
      return "Tempahan telah dibatalkan";
    default:
      return "Tindakan berjaya";
  }
}

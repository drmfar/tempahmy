"use client";

import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { ReservationStatusBadge } from "@/components/features/reservations/reservation-status-badge";
import { CancelReservationDialog } from "@/components/features/reservations/cancel-reservation-dialog";
import { Clock, MapPin, BookOpen, Users } from "lucide-react";
import type { Reservation } from "@/types/database";
import {
  formatDateMalay,
  isReservationCancellable,
} from "@/lib/reservation-utils";

// ─── Component ──────────────────────────────────────────────────────────

interface ReservationCardProps {
  reservation: Reservation;
  /** Callback when the reservation is successfully cancelled */
  onCancelled?: () => void;
}

export function ReservationCard({
  reservation,
  onCancelled,
}: ReservationCardProps) {
  const roomName =
    (reservation.rooms as { name?: string } | undefined)?.name ??
    "Bilik";

  const cancellable = isReservationCancellable(reservation);

  return (
    <Card size="sm">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="line-clamp-1 text-sm">
            {roomName}
          </CardTitle>
          <ReservationStatusBadge
            status={reservation.status}
            className="shrink-0"
          />
        </div>
      </CardHeader>

      <CardContent>
        <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
          {/* Date and Time */}
          <div className="flex items-center gap-1.5">
            <Clock className="size-3 shrink-0" />
            <span>
              {formatDateMalay(reservation.date)} • {reservation.start_time} -{" "}
              {reservation.end_time}
            </span>
          </div>

          {/* Class */}
          {reservation.class && (
            <div className="flex items-center gap-1.5">
              <Users className="size-3 shrink-0" />
              <span>Kelas: {reservation.class}</span>
            </div>
          )}

          {/* Subject */}
          {reservation.subject && (
            <div className="flex items-center gap-1.5">
              <BookOpen className="size-3 shrink-0" />
              <span>Subjek: {reservation.subject}</span>
            </div>
          )}

          {/* Purpose */}
          {reservation.purpose && (
            <div className="mt-1 rounded-md bg-muted/50 px-2 py-1.5 text-xs">
              {reservation.purpose}
            </div>
          )}
        </div>
      </CardContent>

      {cancellable && (
        <CardFooter>
          <CancelReservationDialog
            reservation={reservation}
            onSuccess={onCancelled}
          />
        </CardFooter>
      )}
    </Card>
  );
}

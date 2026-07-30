"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ReservationStatusBadge } from "@/components/features/reservations/reservation-status-badge";
import { CalendarRange, Clock } from "lucide-react";
import { formatDateMalay } from "@/lib/reservation-utils";
import type { Reservation } from "@/types/database";

// ─── Types ─────────────────────────────────────────────────────────────

interface UpcomingReservationsProps {
  reservations: Reservation[];
}

// ─── Component ──────────────────────────────────────────────────────────

export function UpcomingReservations({
  reservations,
}: UpcomingReservationsProps) {
  return (
    <Card data-testid="upcoming-reservations">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarRange className="size-4" />
          Tempahan Akan Datang
        </CardTitle>
      </CardHeader>

      {reservations.length === 0 ? (
        <CardContent>
          <p
            data-testid="upcoming-empty"
            className="py-6 text-center text-sm text-muted-foreground"
          >
            Tiada tempahan akan datang
          </p>
        </CardContent>
      ) : (
        <CardContent className="space-y-2">
          {reservations.map((reservation) => {
            const roomName =
              (reservation.rooms as { name?: string } | undefined)?.name ??
              "Bilik";

            return (
              <div
                key={reservation.id}
                data-testid="upcoming-reservation-item"
                className="flex items-center justify-between rounded-lg border px-3 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{roomName}</p>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="size-3 shrink-0" />
                    <span>
                      {formatDateMalay(reservation.date)} &bull;{" "}
                      {reservation.start_time} - {reservation.end_time}
                    </span>
                  </div>
                </div>
                <ReservationStatusBadge
                  status={reservation.status}
                  className="ml-2 shrink-0"
                />
              </div>
            );
          })}
        </CardContent>
      )}
    </Card>
  );
}

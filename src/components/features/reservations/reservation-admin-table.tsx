"use client";

import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ReservationActions } from "@/components/features/reservations/reservation-actions";
import {
  approveReservation,
  rejectReservation,
  overrideReservation,
  cancelReservation,
} from "@/services/reservations";
import type { Reservation } from "@/types/database";

// ─── Status badge mapping ──────────────────────────────────────────────

const STATUS_CONFIG: Record<
  Reservation["status"],
  { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
  pending: { label: "Menunggu", variant: "secondary" },
  approved: { label: "Diluluskan", variant: "default" },
  rejected: { label: "Ditolak", variant: "destructive" },
  cancelled: { label: "Dibatalkan", variant: "outline" },
  completed: { label: "Selesai", variant: "secondary" },
};

// ─── Helpers ───────────────────────────────────────────────────────────

function formatDate(dateStr: string): string {
  try {
    const [y, m, d] = dateStr.split("-");
    return `${d}/${m}/${y}`;
  } catch {
    return dateStr;
  }
}

// ─── Props ─────────────────────────────────────────────────────────────

interface ReservationAdminTableProps {
  reservations: Reservation[];
  onError: (message: string) => void;
  onSuccess: (message: string) => void;
}

// ─── Component ─────────────────────────────────────────────────────────

export function ReservationAdminTable({
  reservations,
  onError,
  onSuccess,
}: ReservationAdminTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Bilik</TableHead>
          <TableHead>Penempah</TableHead>
          <TableHead>Tarikh</TableHead>
          <TableHead>Masa</TableHead>
          <TableHead>Kelas</TableHead>
          <TableHead>Subjek</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Tindakan</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {reservations.map((reservation) => {
          const statusConfig = STATUS_CONFIG[reservation.status];
          const roomName =
            (reservation.rooms as { name?: string } | undefined)?.name ?? "—";
          const userName =
            (reservation.profiles as { name?: string } | undefined)?.name ?? "—";

          return (
            <TableRow key={reservation.id}>
              <TableCell className="font-medium">{roomName}</TableCell>
              <TableCell>{userName}</TableCell>
              <TableCell>{formatDate(reservation.date)}</TableCell>
              <TableCell>
                {reservation.start_time} - {reservation.end_time}
              </TableCell>
              <TableCell>{reservation.class ?? "—"}</TableCell>
              <TableCell>{reservation.subject ?? "—"}</TableCell>
              <TableCell>
                <Badge variant={statusConfig.variant}>
                  {statusConfig.label}
                </Badge>
              </TableCell>
              <TableCell>
                <ReservationActions
                  reservation={reservation}
                  onApprove={approveReservation}
                  onReject={rejectReservation}
                  onOverride={overrideReservation}
                  onCancel={cancelReservation}
                  onError={onError}
                  onSuccess={onSuccess}
                />
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

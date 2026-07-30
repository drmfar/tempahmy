import type { Reservation } from "@/types/database";

/**
 * Check if a reservation's end time has already passed.
 * Returns true if the reservation date + end_time is in the past.
 */
export function isReservationPast(
  date: string,
  endTime: string,
  now: Date = new Date()
): boolean {
  const [endH, endM] = endTime.split(":").map(Number);
  const reservationEnd = new Date(date);
  reservationEnd.setHours(endH ?? 0, endM ?? 0, 0, 0);
  return reservationEnd < now;
}

/**
 * Check if a reservation should be auto-completed.
 * Only applies to pending or approved reservations whose end time has passed.
 */
export function shouldAutoComplete(reservation: Reservation): boolean {
  if (reservation.status !== "pending" && reservation.status !== "approved") {
    return false;
  }
  return isReservationPast(reservation.date, reservation.end_time);
}

/**
 * Lazy auto-complete: given a list of reservations, returns a new array
 * where any reservation that should be completed has status "completed".
 * Does NOT mutate the original array or perform DB writes.
 */
export function autoCompleteReservations(
  reservations: Reservation[]
): Reservation[] {
  return reservations.map((r) =>
    shouldAutoComplete(r) ? { ...r, status: "completed" as const } : r
  );
}

/**
 * Filter reservations by status.
 */
export function filterReservationsByStatus(
  reservations: Reservation[],
  status: Reservation["status"]
): Reservation[] {
  return reservations.filter((r) => r.status === status);
}

/**
 * Determine if a reservation is cancellable:
 * - Status must be pending or approved
 * - Reservation date + start time must be in the future
 */
export function isReservationCancellable(
  reservation: Reservation,
  now: Date = new Date()
): boolean {
  if (reservation.status !== "pending" && reservation.status !== "approved") {
    return false;
  }
  // Can cancel if the reservation hasn't started yet
  const [startH, startM] = reservation.start_time.split(":").map(Number);
  const reservationStart = new Date(reservation.date);
  reservationStart.setHours(startH ?? 0, startM ?? 0, 0, 0);
  return reservationStart > now;
}

/**
 * Categorise reservations into three groups: today, upcoming, history.
 */
export type ReservationGroup = "today" | "upcoming" | "history";

export function categoriseReservation(
  reservation: Reservation,
  now: Date = new Date()
): ReservationGroup {
  const todayStr = now.toISOString().split("T")[0]!;

  if (reservation.date > todayStr) {
    return "upcoming";
  }

  if (reservation.date < todayStr) {
    return "history";
  }

  // Same date — check time
  if (reservation.date === todayStr) {
    const [endH, endM] = reservation.end_time.split(":").map(Number);
    const resEnd = new Date(reservation.date);
    resEnd.setHours(endH ?? 0, endM ?? 0, 0, 0);

    if (resEnd < now) {
      return "history";
    }
    return "today";
  }

  return "history";
}

/**
 * Get Malay label for reservation status.
 */
export function getStatusLabel(status: Reservation["status"]): string {
  const labels: Record<Reservation["status"], string> = {
    pending: "Menunggu",
    approved: "Diluluskan",
    rejected: "Ditolak",
    cancelled: "Dibatalkan",
    completed: "Selesai",
  };
  return labels[status];
}

/**
 * Format a date string (YYYY-MM-DD) to Malay locale date.
 */
export function formatDateMalay(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("ms-MY", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

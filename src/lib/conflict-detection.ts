import type { Reservation } from "@/types/database";

/**
 * Statuses that actively block new reservations (cause conflicts).
 * These are the only statuses considered when checking for conflicts.
 */
const CONFLICT_STATUSES: Reservation["status"][] = ["pending", "approved"];

// ─── Internal Helpers ──────────────────────────────────────────────────

/**
 * Parse a "HH:mm" time string into minutes since midnight.
 */
function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Two time ranges [aStart, aEnd) and [bStart, bEnd) overlap when:
 * aStart < bEnd AND bStart < aEnd
 *
 * Adjacent ranges (aEnd === bStart or bEnd === aStart) are NOT overlapping.
 */
function timesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  const aS = timeToMinutes(aStart);
  const aE = timeToMinutes(aEnd);
  const bS = timeToMinutes(bStart);
  const bE = timeToMinutes(bEnd);

  // Adjacent or not touching: no overlap
  if (aE <= bS || bE <= aS) return false;
  return true;
}

// ─── Public API ────────────────────────────────────────────────────────

/**
 * Check if a new reservation conflicts with any existing reservation.
 *
 * Conflict Rules:
 * - Must be the same room AND same date
 * - Overlapping time ranges for same room = Conflict
 * - Adjacent (end == start) = Allowed, NOT a conflict
 * - Only Approved and Pending reservations cause conflicts
 * - Cancelled, Rejected, Completed do NOT block
 * - Same ID is skipped (self-conflict check)
 *
 * @param newReservation - The new reservation being created
 * @param existingReservations - Existing reservations to check against
 * @returns true if there is a conflict
 */
export function hasConflict(
  newReservation: Reservation,
  existingReservations: Reservation[]
): boolean {
  const { room_id, date, start_time, end_time, id } = newReservation;

  return existingReservations.some((existing) => {
    // Skip self
    if (existing.id === id) return false;

    // Must be same room
    if (existing.room_id !== room_id) return false;

    // Must be same date
    if (existing.date !== date) return false;

    // Only Approved/Pending cause conflicts
    if (!CONFLICT_STATUSES.includes(existing.status)) return false;

    // Check time overlap
    return timesOverlap(
      start_time,
      end_time,
      existing.start_time,
      existing.end_time
    );
  });
}

/**
 * Find the next available slot on the same day for the same room.
 *
 * Scans through the operating hours of the room starting from
 * `preferredTime` (or operating hours start), skipping over blocking
 * reservations, and returns the first gap large enough to accommodate
 * the requested duration.
 *
 * When called after a conflict is detected (with `preferredTime` set to
 * the conflicting start time), this returns the next slot *after* the
 * conflict that the user can choose.
 *
 * @param roomId - The room to find a slot for
 * @param date - The date to search
 * @param durationMinutes - Required duration in minutes
 * @param existingReservations - All reservations to consider
 * @param operatingHours - Room's operating hours ({ start, end })
 * @param preferredTime - Optional start time to search from (HH:mm);
 *                        defaults to operating hours start
 * @returns The next available { start, end } or null if none available
 */
export function findNextAvailableSlot(
  roomId: string,
  date: string,
  durationMinutes: number,
  existingReservations: Reservation[],
  operatingHours: { start: string; end: string },
  preferredTime?: string
): { start: string; end: string } | null {
  // Filter to only conflicting reservations for this room and date
  const conflicting = existingReservations
    .filter(
      (r) =>
        r.room_id === roomId &&
        r.date === date &&
        CONFLICT_STATUSES.includes(r.status)
    )
    .sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time));

  const dayStart = timeToMinutes(operatingHours.start);
  const dayEnd = timeToMinutes(operatingHours.end);

  let cursor = preferredTime
    ? Math.max(timeToMinutes(preferredTime), dayStart)
    : dayStart;

  for (const res of conflicting) {
    const resStart = timeToMinutes(res.start_time);
    const resEnd = timeToMinutes(res.end_time);

    // Only consider reservations at or after our cursor
    if (resEnd <= cursor) continue;

    // If there's a gap before this reservation big enough, use it
    if (cursor + durationMinutes <= resStart) {
      return {
        start: minutesToTime(cursor),
        end: minutesToTime(cursor + durationMinutes),
      };
    }

    // Move cursor past this reservation
    cursor = resEnd;
  }

  // Check if there's space after the last reservation
  if (cursor + durationMinutes <= dayEnd) {
    return {
      start: minutesToTime(cursor),
      end: minutesToTime(cursor + durationMinutes),
    };
  }

  return null;
}

/**
 * Check if a time range is within the room's operating hours.
 * Start must be >= operating-hours start AND end must be <= operating-hours end.
 * Start must be strictly before end.
 *
 * @param startTime - Reservation start time (HH:mm)
 * @param endTime - Reservation end time (HH:mm)
 * @param operatingHours - Room operating hours
 * @returns true if within operating hours
 */
export function isWithinOperatingHours(
  startTime: string,
  endTime: string,
  operatingHours: { start: string; end: string }
): boolean {
  const s = timeToMinutes(startTime);
  const e = timeToMinutes(endTime);
  const ops = timeToMinutes(operatingHours.start);
  const ope = timeToMinutes(operatingHours.end);

  // Start must be before end (zero-duration or inverted range is invalid)
  if (s >= e) return false;

  // Start must be >= operating start AND end must be <= operating end
  return s >= ops && e <= ope;
}

/**
 * Check if two reservations are adjacent (back-to-back with no gap).
 * Adjacency means one ends exactly when the other starts.
 *
 * @param reservation1 - First reservation
 * @param reservation2 - Second reservation
 * @returns true if the reservations are adjacent
 */
export function areAdjacent(
  reservation1: { start_time: string; end_time: string },
  reservation2: { start_time: string; end_time: string }
): boolean {
  const r1s = timeToMinutes(reservation1.start_time);
  const r1e = timeToMinutes(reservation1.end_time);
  const r2s = timeToMinutes(reservation2.start_time);
  const r2e = timeToMinutes(reservation2.end_time);

  // Overlap is NOT adjacent
  if (r1s < r2e && r2s < r1e) return false;

  // Adjacent: one ends exactly when the other starts
  return r1e === r2s || r2e === r1s;
}

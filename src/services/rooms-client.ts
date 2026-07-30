import { createClient as createBrowserClient } from "@/lib/supabase/client";
import type { Room, Reservation } from "@/types/database";

export interface AvailabilitySlot {
  start: string;
  end: string;
  status: "free" | "booked" | "pending";
  reservation?: Reservation;
}

/**
 * Browser-side: fetch rooms (for client components).
 */
export async function fetchRoomsClient(): Promise<Room[]> {
  const supabase = createBrowserClient();
  const { data, error } = await supabase
    .from("rooms")
    .select("*")
    .order("name", { ascending: true });

  if (error) {
    console.error("Error fetching rooms (client):", error.message);
    return [];
  }

  return (data as Room[]) ?? [];
}

/**
 * Browser-side: fetch reservations for a room on a date.
 */
export async function fetchReservationsClient(
  roomId: string,
  date: string
): Promise<Reservation[]> {
  const supabase = createBrowserClient();
  const { data, error } = await supabase
    .from("reservations")
    .select("*")
    .eq("room_id", roomId)
    .eq("date", date)
    .not("status", "in", '("cancelled","rejected")')
    .order("start_time", { ascending: true });

  if (error) {
    console.error("Error fetching reservations (client):", error.message);
    return [];
  }

  return (data as Reservation[]) ?? [];
}

/**
 * Compute availability slots for a room on a given date.
 * Returns an array of 30-minute slots marked as free, booked, or pending.
 */
export function computeAvailabilitySlots(
  room: Room,
  reservations: Reservation[]
): AvailabilitySlot[] {
  if (!room.operating_hours) return [];

  const slots: AvailabilitySlot[] = [];
  const [startH, startM] = room.operating_hours.start.split(":").map(Number);
  const [endH, endM] = room.operating_hours.end.split(":").map(Number);

  let currentMinutes = startH! * 60 + startM!;
  const endMinutes = endH! * 60 + endM!;

  while (currentMinutes < endMinutes) {
    const slotStart = `${String(Math.floor(currentMinutes / 60)).padStart(2, "0")}:${String(currentMinutes % 60).padStart(2, "0")}`;
    const slotEndMinutes = currentMinutes + 30;
    const slotEnd = `${String(Math.floor(slotEndMinutes / 60)).padStart(2, "0")}:${String(slotEndMinutes % 60).padStart(2, "0")}`;

    if (slotEndMinutes > endMinutes) break;

    // Check if this slot overlaps with any reservation
    const overlapping = reservations.find((r) => {
      return r.start_time < slotEnd && r.end_time > slotStart;
    });

    const slot: AvailabilitySlot = {
      start: slotStart,
      end: slotEnd,
      status: overlapping
        ? overlapping.status === "pending"
          ? "pending"
          : "booked"
        : "free",
      reservation: overlapping,
    };

    slots.push(slot);
    currentMinutes += 30;
  }

  return slots;
}

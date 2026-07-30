import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getEventColors,
  getStatusLabel,
  transformReservationsToEvents,
  fetchCalendarEvents,
  updateReservationStatus,
} from "@/services/calendar";
import type { Reservation } from "@/types/database";

// ─── Mocks for Supabase client ────────────────────────────────────────────

const mockFrom = vi.fn();

/**
 * Creates a chainable mock that supports .select().eq().gte().lte().not().order().order()
 * The first call to .order() returns the chain itself.
 * The second call to .order() resolves the query (returns { data, error }).
 * For update queries: .update().eq() resolves on .eq().
 */
function createSelectChain(result: { data: unknown; error: { message: string } | null }) {
  let orderCount = 0;

  const chain: Record<string, unknown> = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    lte: vi.fn().mockReturnThis(),
    not: vi.fn().mockReturnThis(),
    order: vi.fn(() => {
      orderCount++;
      if (orderCount >= 2) {
        // Second order call: resolve the query
        return Promise.resolve(result);
      }
      return chain;
    }),
  };

  return chain;
}

/**
 * Creates a chainable mock for update queries: .update().eq().
 * The .eq() call resolves the result.
 */
function createUpdateChain(result: { error: { message: string } | null }) {
  return {
    update: vi.fn().mockReturnThis(),
    eq: vi.fn().mockResolvedValue(result),
  };
}

vi.mock("@/lib/supabase/client", () => ({
  createClient: vi.fn(() => ({
    from: mockFrom,
  })),
}));

// ─── Test Data ────────────────────────────────────────────────────────────

const makeReservation = (
  overrides: Partial<Reservation> = {}
): Reservation => ({
  id: "res-1",
  user_id: "user-1",
  room_id: "room-1",
  date: "2025-06-15",
  start_time: "09:00",
  end_time: "10:00",
  class: "5 Amanah",
  subject: "Matematik",
  purpose: "Kelas tambahan",
  status: "pending",
  rejection_reason: null,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
  profiles: { id: "user-1", name: "Cikgu Ali", email: "ali@example.com", role: "guru", created_at: "", updated_at: "" },
  rooms: { id: "room-1", name: "Makmal Komputer", image: null, location: "Blok A", capacity: 30, facilities: [], status: "active", notes: null, operating_hours: { start: "08:00", end: "17:00" }, created_at: "", updated_at: "" },
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
});

// ─── getEventColors ──────────────────────────────────────────────────────

describe("getEventColors", () => {
  it("returns red colors for approved status", () => {
    const colors = getEventColors("approved");
    expect(colors.bg).toBe("#ef4444");
    expect(colors.text).toBe("#ffffff");
  });

  it("returns yellow colors for pending status", () => {
    const colors = getEventColors("pending");
    expect(colors.bg).toBe("#eab308");
  });

  it("returns grey colors for cancelled status", () => {
    const colors = getEventColors("cancelled");
    expect(colors.bg).toBe("#9ca3af");
  });

  it("returns grey colors for rejected status", () => {
    const colors = getEventColors("rejected");
    expect(colors.bg).toBe("#9ca3af");
  });

  it("returns grey colors for completed status", () => {
    const colors = getEventColors("completed");
    expect(colors.bg).toBe("#9ca3af");
  });
});

// ─── getStatusLabel ──────────────────────────────────────────────────────

describe("getStatusLabel", () => {
  it("returns Malay label for approved", () => {
    expect(getStatusLabel("approved")).toBe("Diluluskan");
  });

  it("returns Malay label for pending", () => {
    expect(getStatusLabel("pending")).toBe("Menunggu");
  });

  it("returns Malay label for rejected", () => {
    expect(getStatusLabel("rejected")).toBe("Ditolak");
  });

  it("returns Malay label for cancelled", () => {
    expect(getStatusLabel("cancelled")).toBe("Dibatalkan");
  });

  it("returns Malay label for completed", () => {
    expect(getStatusLabel("completed")).toBe("Selesai");
  });
});

// ─── transformReservationsToEvents ───────────────────────────────────────

describe("transformReservationsToEvents", () => {
  it("transforms a single reservation into a calendar event", () => {
    const reservations: Reservation[] = [
      makeReservation({ status: "approved" }),
    ];

    const events = transformReservationsToEvents(reservations);

    expect(events).toHaveLength(1);
    const event = events[0]!;
    expect(event.id).toBe("res-1");
    expect(event.title).toBe("Kelas tambahan");
    expect(event.start).toBe("2025-06-15T09:00");
    expect(event.end).toBe("2025-06-15T10:00");
    expect(event.backgroundColor).toBe("#ef4444");
    expect(event.extendedProps.reservationId).toBe("res-1");
    expect(event.extendedProps.status).toBe("approved");
    expect(event.extendedProps.roomName).toBe("Makmal Komputer");
    expect(event.extendedProps.userName).toBe("Cikgu Ali");
  });

  it("uses purpose as title when available", () => {
    const reservations: Reservation[] = [
      makeReservation({ purpose: "Kelas tambahan", subject: null, class: null }),
    ];

    const events = transformReservationsToEvents(reservations);
    expect(events[0]!.title).toBe("Kelas tambahan");
  });

  it("falls back to subject when purpose is null", () => {
    const reservations: Reservation[] = [
      makeReservation({ purpose: null, subject: "Sains", class: null }),
    ];

    const events = transformReservationsToEvents(reservations);
    expect(events[0]!.title).toBe("Sains");
  });

  it("falls back to class when purpose and subject are null", () => {
    const reservations: Reservation[] = [
      makeReservation({ purpose: null, subject: null, class: "5 Ceria" }),
    ];

    const events = transformReservationsToEvents(reservations);
    expect(events[0]!.title).toBe("5 Ceria");
  });

  it("uses default title when all optional fields are null", () => {
    const reservations: Reservation[] = [
      makeReservation({ purpose: null, subject: null, class: null }),
    ];

    const events = transformReservationsToEvents(reservations);
    expect(events[0]!.title).toBe("Tempahan");
  });

  it("filters out cancelled reservations", () => {
    const reservations: Reservation[] = [
      makeReservation({ id: "res-1", status: "approved" }),
      makeReservation({ id: "res-2", status: "cancelled" }),
      makeReservation({ id: "res-3", status: "pending" }),
    ];

    const events = transformReservationsToEvents(reservations);
    expect(events).toHaveLength(2);
    expect(events.map((e) => e.id)).toEqual(["res-1", "res-3"]);
  });

  it("filters out rejected reservations", () => {
    const reservations: Reservation[] = [
      makeReservation({ id: "res-1", status: "approved" }),
      makeReservation({ id: "res-2", status: "rejected" }),
    ];

    const events = transformReservationsToEvents(reservations);
    expect(events).toHaveLength(1);
    expect(events[0]!.id).toBe("res-1");
  });

  it("includes all extended props", () => {
    const reservations: Reservation[] = [makeReservation()];

    const events = transformReservationsToEvents(reservations);
    const props = events[0]!.extendedProps;

    expect(props.class).toBe("5 Amanah");
    expect(props.subject).toBe("Matematik");
    expect(props.purpose).toBe("Kelas tambahan");
    expect(props.date).toBe("2025-06-15");
    expect(props.startTime).toBe("09:00");
    expect(props.endTime).toBe("10:00");
    expect(props.roomId).toBe("room-1");
    expect(props.userId).toBe("user-1");
  });

  it("returns empty array for empty input", () => {
    expect(transformReservationsToEvents([])).toEqual([]);
  });

  it("returns empty array when all reservations are cancelled", () => {
    const reservations: Reservation[] = [
      makeReservation({ id: "res-1", status: "cancelled" }),
      makeReservation({ id: "res-2", status: "rejected" }),
    ];

    expect(transformReservationsToEvents(reservations)).toEqual([]);
  });
});

// ─── fetchCalendarEvents ─────────────────────────────────────────────────

describe("fetchCalendarEvents", () => {
  it("fetches reservations within date range for a room", async () => {
    const expectedData = [makeReservation()];
    const chain = createSelectChain({ data: expectedData, error: null });

    mockFrom.mockReturnValue(chain);

    const result = await fetchCalendarEvents("room-1", "2025-06-01", "2025-06-30");

    expect(result).toEqual(expectedData);
    expect(mockFrom).toHaveBeenCalledWith("reservations");
    expect(chain.select).toHaveBeenCalledWith("*, profiles(name), rooms(name)");
    expect(chain.eq).toHaveBeenCalledWith("room_id", "room-1");
    expect(chain.gte).toHaveBeenCalledWith("date", "2025-06-01");
    expect(chain.lte).toHaveBeenCalledWith("date", "2025-06-30");
    expect(chain.not).toHaveBeenCalledWith("status", "in", '("cancelled","rejected")');
  });

  it("returns empty array when Supabase returns an error", async () => {
    const chain = createSelectChain({ data: null, error: { message: "DB error" } });

    mockFrom.mockReturnValue(chain);

    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await fetchCalendarEvents("room-1", "2025-01-01", "2025-01-31");

    expect(result).toEqual([]);
    expect(consoleSpy).toHaveBeenCalled();

    consoleSpy.mockRestore();
  });
});

// ─── updateReservationStatus ─────────────────────────────────────────────

describe("updateReservationStatus", () => {
  it("updates reservation status to approved", async () => {
    const chain = createUpdateChain({ error: null });

    mockFrom.mockReturnValue(chain);

    const result = await updateReservationStatus("res-1", "approved");

    expect(result.success).toBe(true);
    expect(mockFrom).toHaveBeenCalledWith("reservations");
    expect(chain.update).toHaveBeenCalledWith({ status: "approved" });
    expect(chain.eq).toHaveBeenCalledWith("id", "res-1");
  });

  it("updates reservation status to rejected with reason", async () => {
    const chain = createUpdateChain({ error: null });

    mockFrom.mockReturnValue(chain);

    const result = await updateReservationStatus("res-1", "rejected", "Bilik tidak tersedia");

    expect(result.success).toBe(true);
    expect(chain.update).toHaveBeenCalledWith({
      status: "rejected",
      rejection_reason: "Bilik tidak tersedia",
    });
  });

  it("returns error when Supabase update fails", async () => {
    const chain = createUpdateChain({ error: { message: "Update failed" } });

    mockFrom.mockReturnValue(chain);

    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await updateReservationStatus("res-1", "cancelled");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Gagal mengemaskini status");
    expect(consoleSpy).toHaveBeenCalled();

    consoleSpy.mockRestore();
  });
});

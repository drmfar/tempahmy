import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  isReservationPast,
  shouldAutoComplete,
  autoCompleteReservations,
  filterReservationsByStatus,
  isReservationCancellable,
  categoriseReservation,
  getStatusLabel,
  formatDateMalay,
} from "@/lib/reservation-utils";
import type { Reservation } from "@/types/database";

// ─── Helpers ────────────────────────────────────────────────────────────

function makeReservation(
  overrides: Partial<Reservation> = {}
): Reservation {
  return {
    id: "res-1",
    user_id: "user-1",
    room_id: "room-1",
    date: "2026-07-30",
    start_time: "09:00",
    end_time: "10:00",
    class: null,
    subject: null,
    purpose: null,
    status: "approved",
    rejection_reason: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

// ─── isReservationPast ──────────────────────────────────────────────────

describe("isReservationPast", () => {
  it("returns true for a past reservation", () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const pastDate = yesterday.toISOString().split("T")[0]!;

    // Use "now" as today — the date is yesterday so it's definitely past
    expect(isReservationPast(pastDate, "10:00")).toBe(true);
  });

  it("returns false for a future reservation date", () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const futureDate = tomorrow.toISOString().split("T")[0]!;

    expect(isReservationPast(futureDate, "09:00")).toBe(false);
  });

  it("handles same date with past time", () => {
    const today = "2026-07-30";
    const now = new Date("2026-07-30T12:00:00");

    // End time is 10:00, now is 12:00 — past
    expect(isReservationPast(today, "10:00", now)).toBe(true);
  });

  it("handles same date with future time", () => {
    const today = "2026-07-30";
    const now = new Date("2026-07-30T08:00:00");

    expect(isReservationPast(today, "10:00", now)).toBe(false);
  });

  it("handles exact same time as now (res not past if end time equals now)", () => {
    const today = "2026-07-30";
    const now = new Date("2026-07-30T10:00:00");

    // End time is exactly now — not past (strictly less than)
    expect(isReservationPast(today, "10:00", now)).toBe(false);
  });
});

// ─── shouldAutoComplete ─────────────────────────────────────────────────

describe("shouldAutoComplete", () => {
  it("returns true for pending reservation in the past", () => {
    const reservation = makeReservation({
      date: "2020-01-01",
      end_time: "10:00",
      status: "pending",
    });
    expect(shouldAutoComplete(reservation)).toBe(true);
  });

  it("returns true for approved reservation in the past", () => {
    const reservation = makeReservation({
      date: "2020-01-01",
      end_time: "10:00",
      status: "approved",
    });
    expect(shouldAutoComplete(reservation)).toBe(true);
  });

  it("returns false for rejected reservation even if past", () => {
    const reservation = makeReservation({
      date: "2020-01-01",
      end_time: "10:00",
      status: "rejected",
    });
    expect(shouldAutoComplete(reservation)).toBe(false);
  });

  it("returns false for cancelled reservation even if past", () => {
    const reservation = makeReservation({
      date: "2020-01-01",
      end_time: "10:00",
      status: "cancelled",
    });
    expect(shouldAutoComplete(reservation)).toBe(false);
  });

  it("returns false for completed reservation", () => {
    const reservation = makeReservation({
      date: "2020-01-01",
      end_time: "10:00",
      status: "completed",
    });
    expect(shouldAutoComplete(reservation)).toBe(false);
  });

  it("returns false for future pending reservation", () => {
    const farFuture = "2099-12-31";
    const reservation = makeReservation({
      date: farFuture,
      end_time: "10:00",
      status: "pending",
    });
    expect(shouldAutoComplete(reservation)).toBe(false);
  });
});

// ─── autoCompleteReservations ───────────────────────────────────────────

describe("autoCompleteReservations", () => {
  it("completes past pending reservations", () => {
    const reservations = [
      makeReservation({
        id: "res-1",
        date: "2020-01-01",
        end_time: "09:00",
        status: "pending",
      }),
      makeReservation({
        id: "res-2",
        date: "2020-01-01",
        end_time: "10:00",
        status: "approved",
      }),
    ];

    const result = autoCompleteReservations(reservations);
    expect(result[0]!.status).toBe("completed");
    expect(result[1]!.status).toBe("completed");
  });

  it("does not change future reservations", () => {
    const reservations = [
      makeReservation({
        id: "res-1",
        date: "2099-12-31",
        end_time: "10:00",
        status: "pending",
      }),
      makeReservation({
        id: "res-2",
        date: "2099-12-31",
        end_time: "11:00",
        status: "approved",
      }),
    ];

    const result = autoCompleteReservations(reservations);
    expect(result[0]!.status).toBe("pending");
    expect(result[1]!.status).toBe("approved");
  });

  it("does not modify original array", () => {
    const reservations = [
      makeReservation({
        id: "res-1",
        date: "2020-01-01",
        status: "pending",
      }),
    ];

    autoCompleteReservations(reservations);
    expect(reservations[0]!.status).toBe("pending");
  });

  it("skips cancelled/rejected/completed reservations", () => {
    const reservations = [
      makeReservation({
        id: "res-1",
        date: "2020-01-01",
        status: "cancelled",
      }),
      makeReservation({
        id: "res-2",
        date: "2020-01-01",
        status: "rejected",
      }),
      makeReservation({
        id: "res-3",
        date: "2020-01-01",
        status: "completed",
      }),
    ];

    const result = autoCompleteReservations(reservations);
    expect(result[0]!.status).toBe("cancelled");
    expect(result[1]!.status).toBe("rejected");
    expect(result[2]!.status).toBe("completed");
  });

  it("handles empty array", () => {
    const result = autoCompleteReservations([]);
    expect(result).toEqual([]);
  });

  it("handles mixed past and future", () => {
    const reservations = [
      makeReservation({
        id: "res-past",
        date: "2020-01-01",
        end_time: "09:00",
        status: "pending",
      }),
      makeReservation({
        id: "res-future",
        date: "2099-12-31",
        end_time: "09:00",
        status: "pending",
      }),
    ];

    const result = autoCompleteReservations(reservations);
    expect(result[0]!.status).toBe("completed");
    expect(result[1]!.status).toBe("pending");
  });
});

// ─── filterReservationsByStatus ─────────────────────────────────────────

describe("filterReservationsByStatus", () => {
  const reservations = [
    makeReservation({ id: "1", status: "pending" }),
    makeReservation({ id: "2", status: "approved" }),
    makeReservation({ id: "3", status: "pending" }),
    makeReservation({ id: "4", status: "rejected" }),
  ];

  it("filters to only pending reservations", () => {
    const result = filterReservationsByStatus(reservations, "pending");
    expect(result).toHaveLength(2);
    expect(result.map((r) => r.id)).toEqual(["1", "3"]);
  });

  it("returns empty array if no matching status", () => {
    const result = filterReservationsByStatus(reservations, "completed");
    expect(result).toHaveLength(0);
  });
});

// ─── isReservationCancellable ───────────────────────────────────────────

describe("isReservationCancellable", () => {
  it("returns true for future pending reservation", () => {
    const future = new Date();
    future.setDate(future.getDate() + 1);
    const futureDate = future.toISOString().split("T")[0]!;

    const reservation = makeReservation({
      date: futureDate,
      start_time: "09:00",
      status: "pending",
    });

    expect(isReservationCancellable(reservation)).toBe(true);
  });

  it("returns true for future approved reservation", () => {
    const future = new Date();
    future.setDate(future.getDate() + 1);
    const futureDate = future.toISOString().split("T")[0]!;

    const reservation = makeReservation({
      date: futureDate,
      start_time: "09:00",
      status: "approved",
    });

    expect(isReservationCancellable(reservation)).toBe(true);
  });

  it("returns false for past reservation", () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const pastDate = yesterday.toISOString().split("T")[0]!;

    const reservation = makeReservation({
      date: pastDate,
      start_time: "09:00",
      status: "pending",
    });

    expect(isReservationCancellable(reservation)).toBe(false);
  });

  it("returns false for rejected reservation", () => {
    const future = new Date();
    future.setDate(future.getDate() + 1);
    const futureDate = future.toISOString().split("T")[0]!;

    const reservation = makeReservation({
      date: futureDate,
      status: "rejected",
    });

    expect(isReservationCancellable(reservation)).toBe(false);
  });

  it("returns false for cancelled reservation", () => {
    const future = new Date();
    future.setDate(future.getDate() + 1);
    const futureDate = future.toISOString().split("T")[0]!;

    const reservation = makeReservation({
      date: futureDate,
      status: "cancelled",
    });

    expect(isReservationCancellable(reservation)).toBe(false);
  });

  it("returns false for completed reservation", () => {
    const future = new Date();
    future.setDate(future.getDate() + 1);
    const futureDate = future.toISOString().split("T")[0]!;

    const reservation = makeReservation({
      date: futureDate,
      status: "completed",
    });

    expect(isReservationCancellable(reservation)).toBe(false);
  });

  it("returns false if start time has passed on same day (using custom now)", () => {
    const today = "2026-07-30";
    const now = new Date("2026-07-30T10:30:00");
    const reservation = makeReservation({
      date: today,
      start_time: "09:00",
      status: "pending",
    });

    expect(isReservationCancellable(reservation, now)).toBe(false);
  });

  it("returns true if start time is in future on same day", () => {
    const today = "2026-07-30";
    const now = new Date("2026-07-30T08:00:00");
    const reservation = makeReservation({
      date: today,
      start_time: "09:00",
      status: "pending",
    });

    expect(isReservationCancellable(reservation, now)).toBe(true);
  });
});

// ─── categoriseReservation ──────────────────────────────────────────────

describe("categoriseReservation", () => {
  const today = "2026-07-30";
  const tomorrow = "2026-07-31";
  const yesterday = "2026-07-29";

  it('returns "upcoming" for future date', () => {
    const now = new Date("2026-07-30T10:00:00");
    const reservation = makeReservation({
      date: tomorrow,
      status: "pending",
    });

    expect(categoriseReservation(reservation, now)).toBe("upcoming");
  });

  it('returns "history" for past date', () => {
    const now = new Date("2026-07-30T10:00:00");
    const reservation = makeReservation({
      date: yesterday,
      status: "approved",
    });

    expect(categoriseReservation(reservation, now)).toBe("history");
  });

  it('returns "today" for same date with future end time', () => {
    const now = new Date("2026-07-30T08:00:00");
    const reservation = makeReservation({
      date: today,
      start_time: "09:00",
      end_time: "10:00",
      status: "approved",
    });

    expect(categoriseReservation(reservation, now)).toBe("today");
  });

  it('returns "history" for same date with past end time', () => {
    const now = new Date("2026-07-30T12:00:00");
    const reservation = makeReservation({
      date: today,
      start_time: "09:00",
      end_time: "10:00",
      status: "approved",
    });

    expect(categoriseReservation(reservation, now)).toBe("history");
  });

  it('returns "today" for current ongoing reservation', () => {
    const now = new Date("2026-07-30T09:30:00");
    const reservation = makeReservation({
      date: today,
      start_time: "09:00",
      end_time: "10:00",
      status: "approved",
    });

    expect(categoriseReservation(reservation, now)).toBe("today");
  });
});

// ─── getStatusLabel ─────────────────────────────────────────────────────

describe("getStatusLabel", () => {
  it("returns correct Malay labels", () => {
    expect(getStatusLabel("pending")).toBe("Menunggu");
    expect(getStatusLabel("approved")).toBe("Diluluskan");
    expect(getStatusLabel("rejected")).toBe("Ditolak");
    expect(getStatusLabel("cancelled")).toBe("Dibatalkan");
    expect(getStatusLabel("completed")).toBe("Selesai");
  });
});

// ─── formatDateMalay ────────────────────────────────────────────────────

describe("formatDateMalay", () => {
  it("formats a date string to Malay locale", () => {
    // Test using a fixed date to avoid locale-specific issues
    const formatted = formatDateMalay("2026-07-30");
    expect(formatted).toContain("Jul"); // Short month in Malay
    expect(formatted).toContain("30");
    expect(formatted).toContain("2026");
  });

  it("returns valid date string", () => {
    const formatted = formatDateMalay("2026-01-15");
    expect(formatted.length).toBeGreaterThan(0);
    expect(typeof formatted).toBe("string");
  });
});

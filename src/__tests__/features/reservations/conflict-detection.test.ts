import { describe, it, expect } from "vitest";
import {
  hasConflict,
  findNextAvailableSlot,
  isWithinOperatingHours,
  areAdjacent,
} from "@/lib/conflict-detection";
import type { Reservation } from "@/types/database";

// ─── Helpers ──────────────────────────────────────────────────────────

function makeReservation(
  overrides: Partial<Reservation> = {}
): Reservation {
  return {
    id: "res-1",
    user_id: "user-1",
    room_id: "room-1",
    date: "2025-06-01",
    start_time: "09:00",
    end_time: "10:00",
    class: null,
    subject: null,
    purpose: null,
    status: "approved",
    rejection_reason: null,
    created_at: "2025-01-01T00:00:00Z",
    updated_at: "2025-01-01T00:00:00Z",
    ...overrides,
  };
}

// ─── hasConflict ──────────────────────────────────────────────────────

describe("hasConflict", () => {
  it("returns true when new reservation overlaps with existing Approved reservation", () => {
    const existing = makeReservation({
      id: "res-existing",
      start_time: "09:00",
      end_time: "10:00",
      status: "approved",
    });

    const newRes = makeReservation({
      id: "res-new",
      start_time: "09:30",
      end_time: "10:30",
      status: "pending",
    });

    expect(hasConflict(newRes, [existing])).toBe(true);
  });

  it("returns true when new reservation completely contains existing", () => {
    const existing = makeReservation({
      id: "res-existing",
      start_time: "10:00",
      end_time: "11:00",
      status: "approved",
    });

    const newRes = makeReservation({
      id: "res-new",
      start_time: "09:00",
      end_time: "12:00",
      status: "pending",
    });

    expect(hasConflict(newRes, [existing])).toBe(true);
  });

  it("returns true when new reservation is completely inside existing", () => {
    const existing = makeReservation({
      id: "res-existing",
      start_time: "09:00",
      end_time: "12:00",
      status: "approved",
    });

    const newRes = makeReservation({
      id: "res-new",
      start_time: "10:00",
      end_time: "11:00",
      status: "pending",
    });

    expect(hasConflict(newRes, [existing])).toBe(true);
  });

  it("returns false for adjacent reservations (end = start)", () => {
    const existing = makeReservation({
      id: "res-existing",
      start_time: "09:00",
      end_time: "10:00",
      status: "approved",
    });

    const newRes = makeReservation({
      id: "res-new",
      start_time: "10:00",
      end_time: "11:00",
      status: "pending",
    });

    expect(hasConflict(newRes, [existing])).toBe(false);
  });

  it("returns false for adjacent reservations (new ends when existing starts)", () => {
    const existing = makeReservation({
      id: "res-existing",
      start_time: "10:00",
      end_time: "11:00",
      status: "approved",
    });

    const newRes = makeReservation({
      id: "res-new",
      start_time: "09:00",
      end_time: "10:00",
      status: "pending",
    });

    expect(hasConflict(newRes, [existing])).toBe(false);
  });

  it("returns false for non-overlapping reservations with gap", () => {
    const existing = makeReservation({
      id: "res-existing",
      start_time: "08:00",
      end_time: "09:00",
      status: "approved",
    });

    const newRes = makeReservation({
      id: "res-new",
      start_time: "10:00",
      end_time: "11:00",
      status: "pending",
    });

    expect(hasConflict(newRes, [existing])).toBe(false);
  });

  it("only considers reservations for the same room", () => {
    const existing = makeReservation({
      id: "res-existing",
      room_id: "room-2",
      start_time: "09:00",
      end_time: "10:00",
      status: "approved",
    });

    const newRes = makeReservation({
      id: "res-new",
      room_id: "room-1",
      start_time: "09:00",
      end_time: "10:00",
      status: "pending",
    });

    expect(hasConflict(newRes, [existing])).toBe(false);
  });

  it("only considers reservations for the same date", () => {
    const existing = makeReservation({
      id: "res-existing",
      date: "2025-06-02",
      start_time: "09:00",
      end_time: "10:00",
      status: "approved",
    });

    const newRes = makeReservation({
      id: "res-new",
      date: "2025-06-01",
      start_time: "09:00",
      end_time: "10:00",
      status: "pending",
    });

    expect(hasConflict(newRes, [existing])).toBe(false);
  });

  it("does NOT consider Cancelled reservations as conflicts", () => {
    const existing = makeReservation({
      id: "res-existing",
      start_time: "09:00",
      end_time: "10:00",
      status: "cancelled",
    });

    const newRes = makeReservation({
      id: "res-new",
      start_time: "09:00",
      end_time: "10:00",
      status: "pending",
    });

    expect(hasConflict(newRes, [existing])).toBe(false);
  });

  it("does NOT consider Rejected reservations as conflicts", () => {
    const existing = makeReservation({
      id: "res-existing",
      start_time: "09:00",
      end_time: "10:00",
      status: "rejected",
    });

    const newRes = makeReservation({
      id: "res-new",
      start_time: "09:00",
      end_time: "10:00",
      status: "pending",
    });

    expect(hasConflict(newRes, [existing])).toBe(false);
  });

  it("does NOT consider Completed reservations as conflicts", () => {
    const existing = makeReservation({
      id: "res-existing",
      start_time: "09:00",
      end_time: "10:00",
      status: "completed",
    });

    const newRes = makeReservation({
      id: "res-new",
      start_time: "09:00",
      end_time: "10:00",
      status: "pending",
    });

    expect(hasConflict(newRes, [existing])).toBe(false);
  });

  it("does consider Pending reservations as conflicts", () => {
    const existing = makeReservation({
      id: "res-existing",
      start_time: "09:00",
      end_time: "10:00",
      status: "pending",
    });

    const newRes = makeReservation({
      id: "res-new",
      start_time: "09:00",
      end_time: "10:00",
      status: "pending",
    });

    expect(hasConflict(newRes, [existing])).toBe(true);
  });

  it("returns false when there are no existing reservations", () => {
    const newRes = makeReservation({
      start_time: "09:00",
      end_time: "10:00",
    });

    expect(hasConflict(newRes, [])).toBe(false);
  });

  it("returns false when new reservation equals existing (same times)", () => {
    // Same reservation being resubmitted — we don't detect self-conflict
    const existing = makeReservation({
      id: "res-existing",
      start_time: "09:00",
      end_time: "10:00",
      status: "approved",
    });

    const newRes = makeReservation({
      id: "res-existing",
      start_time: "09:00",
      end_time: "10:00",
      status: "pending",
    });

    // Same time ranges but same ID — should not conflict with itself
    expect(hasConflict(newRes, [existing])).toBe(false);
  });

  it("handles multiple existing reservations", () => {
    const existing = [
      makeReservation({
        id: "res-1",
        start_time: "08:00",
        end_time: "09:00",
        status: "approved",
      }),
      makeReservation({
        id: "res-2",
        start_time: "09:30",
        end_time: "10:30",
        status: "approved",
      }),
    ];

    // New reservation between two approved ones — should not conflict
    const newRes = makeReservation({
      id: "res-new",
      start_time: "09:00",
      end_time: "09:30",
      status: "pending",
    });

    expect(hasConflict(newRes, existing)).toBe(false);
  });

  it("detects conflict with at least one overlapping reservation", () => {
    const existing = [
      makeReservation({
        id: "res-1",
        start_time: "08:00",
        end_time: "09:00",
        status: "approved",
      }),
      makeReservation({
        id: "res-2",
        start_time: "09:30",
        end_time: "10:30",
        status: "approved",
      }),
      makeReservation({
        id: "res-3",
        start_time: "11:00",
        end_time: "12:00",
        status: "approved",
      }),
    ];

    const newRes = makeReservation({
      id: "res-new",
      start_time: "09:00",
      end_time: "10:00",
      status: "pending",
    });

    // Overlaps with res-2 (09:30-10:30)
    expect(hasConflict(newRes, existing)).toBe(true);
  });
});

// ─── findNextAvailableSlot ────────────────────────────────────────────

describe("findNextAvailableSlot", () => {
  it("suggests the next available slot on same day after conflict", () => {
    const existing = makeReservation({
      id: "res-existing",
      start_time: "09:00",
      end_time: "10:00",
      status: "approved",
    });

    const result = findNextAvailableSlot(
      "room-1",
      "2025-06-01",
      60, // 1 hour duration
      [existing],
      { start: "08:00", end: "17:00" },
      "09:00" // preferred time: the conflicting start time
    );

    // After 10:00 is available (skip the conflicting 09:00-10:00 slot)
    expect(result).toEqual({ start: "10:00", end: "11:00" });
  });

  it("suggests slot after last reservation", () => {
    const existing = [
      makeReservation({
        id: "res-1",
        start_time: "09:00",
        end_time: "10:00",
        status: "approved",
      }),
      makeReservation({
        id: "res-2",
        start_time: "10:00",
        end_time: "11:00",
        status: "approved",
      }),
    ];

    const result = findNextAvailableSlot(
      "room-1",
      "2025-06-01",
      60,
      existing,
      { start: "08:00", end: "17:00" },
      "09:00" // preferred time: start of first conflict
    );

    expect(result).toEqual({ start: "11:00", end: "12:00" });
  });

  it("suggests slot in gap between reservations", () => {
    const existing = [
      makeReservation({
        id: "res-1",
        start_time: "09:00",
        end_time: "10:00",
        status: "approved",
      }),
      makeReservation({
        id: "res-2",
        start_time: "12:00",
        end_time: "13:00",
        status: "approved",
      }),
    ];

    const result = findNextAvailableSlot(
      "room-1",
      "2025-06-01",
      60,
      existing,
      { start: "08:00", end: "17:00" },
      "09:00" // preferred time: start of first conflict
    );

    // Gap between 10:00-12:00, so 10:00-11:00 should work
    expect(result).toEqual({ start: "10:00", end: "11:00" });
  });

  it("returns operating hours start when no reservations exist", () => {
    const result = findNextAvailableSlot(
      "room-1",
      "2025-06-01",
      60,
      [],
      { start: "08:00", end: "17:00" }
    );

    expect(result).toEqual({ start: "08:00", end: "09:00" });
  });

  it("ignores Cancelled/Rejected/Completed reservations in gaps", () => {
    const existing = [
      makeReservation({
        id: "res-1",
        start_time: "09:00",
        end_time: "10:00",
        status: "approved",
      }),
      makeReservation({
        id: "res-cancelled",
        start_time: "10:00",
        end_time: "11:00",
        status: "cancelled",
      }),
      makeReservation({
        id: "res-rejected",
        start_time: "11:00",
        end_time: "12:00",
        status: "rejected",
      }),
    ];

    const result = findNextAvailableSlot(
      "room-1",
      "2025-06-01",
      60,
      existing,
      { start: "08:00", end: "17:00" },
      "09:00" // preferred time: start of first conflict
    );

    // 10:00 slot is free because cancelled doesn't block
    expect(result).toEqual({ start: "10:00", end: "11:00" });
  });

  it("returns null when no slot can fit within operating hours", () => {
    const existing = makeReservation({
      id: "res-full",
      start_time: "08:00",
      end_time: "17:00",
      status: "approved",
    });

    const result = findNextAvailableSlot(
      "room-1",
      "2025-06-01",
      60,
      [existing],
      { start: "08:00", end: "17:00" }
    );

    expect(result).toBeNull();
  });

  it("returns null when gap is too small for requested duration", () => {
    const existing = [
      makeReservation({
        id: "res-1",
        start_time: "08:00",
        end_time: "10:00",
        status: "approved",
      }),
      makeReservation({
        id: "res-2",
        start_time: "10:30",
        end_time: "17:00",
        status: "approved",
      }),
    ];

    const result = findNextAvailableSlot(
      "room-1",
      "2025-06-01",
      60, // 1 hour duration
      existing,
      { start: "08:00", end: "17:00" }
    );

    // Gap is 10:00-10:30 (only 30 minutes), not enough for 60 min
    expect(result).toBeNull();
  });

  it("only considers reservations for the same room and date", () => {
    const existing = makeReservation({
      id: "res-other-room",
      room_id: "room-2",
      start_time: "08:00",
      end_time: "17:00",
      status: "approved",
    });

    const result = findNextAvailableSlot(
      "room-1",
      "2025-06-01",
      60,
      [existing],
      { start: "08:00", end: "17:00" }
    );

    // Room-1 is empty, so start of operating hours is available
    expect(result).toEqual({ start: "08:00", end: "09:00" });
  });
});

// ─── isWithinOperatingHours ────────────────────────────────────────────

describe("isWithinOperatingHours", () => {
  it("returns true when reservation fits within operating hours", () => {
    expect(
      isWithinOperatingHours("09:00", "10:00", {
        start: "08:00",
        end: "17:00",
      })
    ).toBe(true);
  });

  it("returns true when reservation exactly matches operating hours", () => {
    expect(
      isWithinOperatingHours("08:00", "17:00", {
        start: "08:00",
        end: "17:00",
      })
    ).toBe(true);
  });

  it("returns false when start is before operating hours", () => {
    expect(
      isWithinOperatingHours("07:00", "10:00", {
        start: "08:00",
        end: "17:00",
      })
    ).toBe(false);
  });

  it("returns false when end is after operating hours", () => {
    expect(
      isWithinOperatingHours("16:00", "18:00", {
        start: "08:00",
        end: "17:00",
      })
    ).toBe(false);
  });

  it("returns false when both start and end are outside operating hours", () => {
    expect(
      isWithinOperatingHours("07:00", "18:00", {
        start: "08:00",
        end: "17:00",
      })
    ).toBe(false);
  });

  it("returns false when start equals end", () => {
    expect(
      isWithinOperatingHours("10:00", "10:00", {
        start: "08:00",
        end: "17:00",
      })
    ).toBe(false);
  });

  it("returns false when start is after end", () => {
    expect(
      isWithinOperatingHours("12:00", "10:00", {
        start: "08:00",
        end: "17:00",
      })
    ).toBe(false);
  });
});

// ─── areAdjacent ───────────────────────────────────────────────────────

describe("areAdjacent", () => {
  it("returns true when res1 ends exactly when res2 starts", () => {
    expect(
      areAdjacent(
        { start_time: "09:00", end_time: "10:00" },
        { start_time: "10:00", end_time: "11:00" }
      )
    ).toBe(true);
  });

  it("returns true when res2 ends exactly when res1 starts", () => {
    expect(
      areAdjacent(
        { start_time: "10:00", end_time: "11:00" },
        { start_time: "09:00", end_time: "10:00" }
      )
    ).toBe(true);
  });

  it("returns false when there is a gap between reservations", () => {
    expect(
      areAdjacent(
        { start_time: "09:00", end_time: "10:00" },
        { start_time: "10:30", end_time: "11:30" }
      )
    ).toBe(false);
  });

  it("returns false when reservations overlap", () => {
    expect(
      areAdjacent(
        { start_time: "09:00", end_time: "10:30" },
        { start_time: "10:00", end_time: "11:00" }
      )
    ).toBe(false);
  });

  it("returns false for identical times", () => {
    expect(
      areAdjacent(
        { start_time: "09:00", end_time: "10:00" },
        { start_time: "09:00", end_time: "10:00" }
      )
    ).toBe(false);
  });

  it("handles times without leading zeros", () => {
    expect(
      areAdjacent(
        { start_time: "9:00", end_time: "10:00" },
        { start_time: "10:00", end_time: "11:00" }
      )
    ).toBe(true);
  });
});

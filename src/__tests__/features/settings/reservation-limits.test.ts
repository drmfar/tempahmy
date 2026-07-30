import { describe, it, expect, beforeEach } from "vitest";
import {
  getSystemLimits,
  updateSystemLimits,
  resetSystemLimits,
  type SystemLimits,
} from "@/lib/settings-store";

// ─── System Limits Store ───────────────────────────────────────────────

describe("settings-store", () => {
  beforeEach(() => {
    // Reset to defaults before each test
    resetSystemLimits();
  });

  describe("getSystemLimits", () => {
    it("returns default limits initially", () => {
      const limits = getSystemLimits();
      expect(limits.maxReservationsPerDay).toBe(3);
      expect(limits.maxReservationsPerWeek).toBe(10);
    });
  });

  describe("updateSystemLimits", () => {
    it("updates daily limit", () => {
      const updated = updateSystemLimits({ maxReservationsPerDay: 5 });
      expect(updated.maxReservationsPerDay).toBe(5);
      expect(updated.maxReservationsPerWeek).toBe(10);
    });

    it("updates weekly limit", () => {
      const updated = updateSystemLimits({ maxReservationsPerWeek: 15 });
      expect(updated.maxReservationsPerDay).toBe(3);
      expect(updated.maxReservationsPerWeek).toBe(15);
    });

    it("updates both limits simultaneously", () => {
      const updated = updateSystemLimits({
        maxReservationsPerDay: 4,
        maxReservationsPerWeek: 12,
      });
      expect(updated.maxReservationsPerDay).toBe(4);
      expect(updated.maxReservationsPerWeek).toBe(12);
    });

    it("returns a new object (not a reference to internal state)", () => {
      const first = getSystemLimits();
      first.maxReservationsPerDay = 999; // Attempt to mutate the returned object
      const second = getSystemLimits();
      // Should still be the default, since getSystemLimits returns a copy
      expect(second.maxReservationsPerDay).toBe(3);
    });
  });

  describe("resetSystemLimits", () => {
    it("resets to defaults after changes", () => {
      updateSystemLimits({ maxReservationsPerDay: 10, maxReservationsPerWeek: 50 });
      expect(getSystemLimits().maxReservationsPerDay).toBe(10);

      resetSystemLimits();
      expect(getSystemLimits().maxReservationsPerDay).toBe(3);
      expect(getSystemLimits().maxReservationsPerWeek).toBe(10);
    });
  });
});

// ─── Limits Validation Logic ───────────────────────────────────────────

/**
 * Replicates the validation logic from settings.ts for testing.
 * In production, validateReservationLimits calls Supabase to count.
 * Here we test the arithmetic logic directly.
 */
function checkLimits(
  todayCount: number,
  weekCount: number,
  limits: SystemLimits
): { success: boolean; error?: string } {
  if (todayCount >= limits.maxReservationsPerDay) {
    return {
      success: false,
      error: `Anda telah mencapai had tempahan harian (${limits.maxReservationsPerDay} tempahan sehari)`,
    };
  }

  if (weekCount >= limits.maxReservationsPerWeek) {
    return {
      success: false,
      error: `Anda telah mencapai had tempahan mingguan (${limits.maxReservationsPerWeek} tempahan seminggu)`,
    };
  }

  return { success: true };
}

describe("checkLimits (reservation limits logic)", () => {
  const defaultLimits: SystemLimits = {
    maxReservationsPerDay: 3,
    maxReservationsPerWeek: 10,
  };

  it("allows reservation when under both limits", () => {
    const result = checkLimits(2, 5, defaultLimits);
    expect(result.success).toBe(true);
  });

  it("blocks when daily limit is reached at exactly the max", () => {
    const result = checkLimits(3, 5, defaultLimits);
    expect(result.success).toBe(false);
    expect(result.error).toContain("harian");
    expect(result.error).toContain("3");
  });

  it("blocks when daily limit is exceeded", () => {
    const result = checkLimits(5, 5, defaultLimits);
    expect(result.success).toBe(false);
    expect(result.error).toContain("harian");
  });

  it("blocks when weekly limit is reached at exactly the max", () => {
    const result = checkLimits(2, 10, defaultLimits);
    expect(result.success).toBe(false);
    expect(result.error).toContain("mingguan");
    expect(result.error).toContain("10");
  });

  it("blocks when weekly limit is exceeded", () => {
    const result = checkLimits(2, 12, defaultLimits);
    expect(result.success).toBe(false);
    expect(result.error).toContain("mingguan");
  });

  it("blocks when daily limit hit before weekly limit", () => {
    // daily limit blocks even if weekly is fine
    const result = checkLimits(3, 1, defaultLimits);
    expect(result.success).toBe(false);
    expect(result.error).toContain("harian");
  });

  it("allows zero existing reservations", () => {
    const result = checkLimits(0, 0, defaultLimits);
    expect(result.success).toBe(true);
  });

  it("respects custom limits", () => {
    const customLimits: SystemLimits = {
      maxReservationsPerDay: 1,
      maxReservationsPerWeek: 5,
    };

    const allowed = checkLimits(0, 4, customLimits);
    expect(allowed.success).toBe(true);

    const blocked = checkLimits(1, 4, customLimits);
    expect(blocked.success).toBe(false);
    expect(blocked.error).toContain("1");
  });
});

// ─── Week boundary calculation ─────────────────────────────────────────

/**
 * Parse a "YYYY-MM-DD" string into a Date object safely (avoids timezone shifts).
 */
function parseDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year!, (month ?? 1) - 1, day!);
}

/**
 * Format a Date object back to "YYYY-MM-DD".
 */
function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Get the Monday of the week for a given date.
 */
function getWeekStart(dateStr: string): string {
  const date = parseDate(dateStr);
  const day = date.getDay();
  // Convert Sunday (0) -> 6, Monday (1) -> 0, etc.
  const diff = day === 0 ? 6 : day - 1;
  date.setDate(date.getDate() - diff);
  return formatDate(date);
}

/**
 * Get the Sunday of the week for a given date.
 */
function getWeekEnd(dateStr: string): string {
  const date = parseDate(dateStr);
  const day = date.getDay();
  const diff = day === 0 ? 0 : 7 - day;
  date.setDate(date.getDate() + diff);
  return formatDate(date);
}

describe("week boundary calculation", () => {
  it("returns Monday for a Wednesday", () => {
    // 2025-07-30 is a Wednesday
    expect(getWeekStart("2025-07-30")).toBe("2025-07-28");
  });

  it("returns Sunday for a Wednesday", () => {
    // 2025-07-30 is a Wednesday
    expect(getWeekEnd("2025-07-30")).toBe("2025-08-03");
  });

  it("returns same day for Monday", () => {
    // 2025-07-28 is a Monday
    expect(getWeekStart("2025-07-28")).toBe("2025-07-28");
  });

  it("returns same day for Sunday", () => {
    // 2025-08-03 is a Sunday
    expect(getWeekEnd("2025-08-03")).toBe("2025-08-03");
  });

  it("Sunday belongs to the week starting the previous Monday", () => {
    // 2025-08-03 is Sunday -> week starts 2025-07-28
    expect(getWeekStart("2025-08-03")).toBe("2025-07-28");
  });

  it("Monday belongs to the week ending the following Sunday", () => {
    // 2025-07-28 is Monday -> week ends 2025-08-03
    expect(getWeekEnd("2025-07-28")).toBe("2025-08-03");
  });

  it("handles month boundaries (e.g., end of month is Tuesday)", () => {
    // 2025-07-29 is a Tuesday
    expect(getWeekStart("2025-07-29")).toBe("2025-07-28");
    expect(getWeekEnd("2025-07-29")).toBe("2025-08-03");
  });

  it("handles year boundaries", () => {
    // 2025-12-31 is a Wednesday
    const start = getWeekStart("2025-12-31");
    const end = getWeekEnd("2025-12-31");
    expect(start).toBe("2025-12-29");
    // Sunday is 2026-01-04
    expect(end).toBe("2026-01-04");
  });
});

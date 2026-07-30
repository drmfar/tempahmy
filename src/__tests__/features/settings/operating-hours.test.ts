import { describe, it, expect } from "vitest";
import { isWithinOperatingHours } from "@/lib/conflict-detection";

// ─── isWithinOperatingHours (from conflict-detection) ──────────────────

describe("isWithinOperatingHours", () => {
  it("returns true when reservation fits within operating hours", () => {
    expect(
      isWithinOperatingHours("09:00", "10:00", { start: "08:00", end: "17:00" })
    ).toBe(true);
  });

  it("returns true when exactly matches operating hours", () => {
    expect(
      isWithinOperatingHours("08:00", "17:00", { start: "08:00", end: "17:00" })
    ).toBe(true);
  });

  it("returns false when start is before operating hours", () => {
    expect(
      isWithinOperatingHours("07:00", "10:00", { start: "08:00", end: "17:00" })
    ).toBe(false);
  });

  it("returns false when end is after operating hours", () => {
    expect(
      isWithinOperatingHours("16:00", "18:00", { start: "08:00", end: "17:00" })
    ).toBe(false);
  });

  it("returns false when both sides are outside", () => {
    expect(
      isWithinOperatingHours("07:00", "18:00", { start: "08:00", end: "17:00" })
    ).toBe(false);
  });

  it("returns false when start equals end", () => {
    expect(
      isWithinOperatingHours("10:00", "10:00", { start: "08:00", end: "17:00" })
    ).toBe(false);
  });

  it("returns false when start is after end", () => {
    expect(
      isWithinOperatingHours("12:00", "10:00", { start: "08:00", end: "17:00" })
    ).toBe(false);
  });

  it("handles operating hours at midnight crossing", () => {
    // Edge case: if operating hours don't cross midnight, times after midnight
    // should be outside
    expect(
      isWithinOperatingHours("00:00", "02:00", { start: "08:00", end: "17:00" })
    ).toBe(false);
  });

  it("returns true when reservation is on operating hours boundary (start)", () => {
    expect(
      isWithinOperatingHours("08:00", "09:00", { start: "08:00", end: "17:00" })
    ).toBe(true);
  });

  it("returns true when reservation is on operating hours boundary (end)", () => {
    expect(
      isWithinOperatingHours("16:00", "17:00", { start: "08:00", end: "17:00" })
    ).toBe(true);
  });

  it("returns false when reservation extends beyond operating hours by one minute", () => {
    expect(
      isWithinOperatingHours("08:00", "17:01", { start: "08:00", end: "17:00" })
    ).toBe(false);
  });
});

// ─── Operating hours form validation (inlined logic) ───────────────────

function validateOperatingHours(start: string, end: string): { valid: boolean; error?: string } {
  if (!start || !end) {
    return { valid: false, error: "Sila isi kedua-dua masa" };
  }

  const [startH, startM] = start.split(":").map(Number);
  const [endH, endM] = end.split(":").map(Number);
  const startMinutes = (startH ?? 0) * 60 + (startM ?? 0);
  const endMinutes = (endH ?? 0) * 60 + (endM ?? 0);

  if (endMinutes <= startMinutes) {
    return { valid: false, error: "Masa tamat mesti selepas masa mula" };
  }

  return { valid: true };
}

describe("validateOperatingHours (form-level validation)", () => {
  it("accepts valid hours (08:00 - 17:00)", () => {
    const result = validateOperatingHours("08:00", "17:00");
    expect(result.valid).toBe(true);
    expect(result.error).toBeUndefined();
  });

  it("accepts valid hours (09:30 - 10:30)", () => {
    const result = validateOperatingHours("09:30", "10:30");
    expect(result.valid).toBe(true);
  });

  it("rejects when end equals start", () => {
    const result = validateOperatingHours("10:00", "10:00");
    expect(result.valid).toBe(false);
    expect(result.error).toBe("Masa tamat mesti selepas masa mula");
  });

  it("rejects when end is before start", () => {
    const result = validateOperatingHours("17:00", "08:00");
    expect(result.valid).toBe(false);
    expect(result.error).toBe("Masa tamat mesti selepas masa mula");
  });

  it("rejects when start is empty", () => {
    const result = validateOperatingHours("", "17:00");
    expect(result.valid).toBe(false);
  });

  it("rejects when end is empty", () => {
    const result = validateOperatingHours("08:00", "");
    expect(result.valid).toBe(false);
  });

  it("accepts late-night hours (20:00 - 22:00)", () => {
    const result = validateOperatingHours("20:00", "22:00");
    expect(result.valid).toBe(true);
  });

  it("accepts early morning hours (06:00 - 08:00)", () => {
    const result = validateOperatingHours("06:00", "08:00");
    expect(result.valid).toBe(true);
  });

  it("accepts one-minute difference (08:00 - 08:01)", () => {
    const result = validateOperatingHours("08:00", "08:01");
    expect(result.valid).toBe(true);
  });
});

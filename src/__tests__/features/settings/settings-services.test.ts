import { describe, it, expect, vi, beforeEach } from "vitest";

// ─── Mock module setup ─────────────────────────────────────────────────

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { resetSystemLimits } from "@/lib/settings-store";

const mockSupabase = {
  auth: {
    getUser: vi.fn(),
  },
  from: vi.fn(),
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(createClient).mockResolvedValue(mockSupabase as never);
  resetSystemLimits();
});

// ─── Helper: build a mock Supabase query chain ─────────────────────────

/**
 * Creates a mock Supabase query chain that returns all resolved values
 * and supports the chaining needed for our service calls.
 */
function mockChain(
  ...returns: Array<{ data: unknown; error: unknown }>
) {
  let index = 0;
  const handler: ProxyHandler<Record<string, unknown>> = {
    get(_target, prop) {
      if (prop === "then") {
        return undefined;
      }
      if (prop === "data" || prop === "error" || prop === "count") {
        // When the chain is resolved, return data/error from the current step
        // For await support, the final then-able is handled
        return undefined;
      }
      return new Proxy({}, handler);
    },
    apply(_target, _thisArg, _argumentsList) {
      const result = returns[index];
      if (!result) return new Proxy({}, handler);
      index++;
      if (result.error) {
        return Promise.reject(result.error);
      }
      return Promise.resolve(result);
    },
  };
  return new Proxy({}, handler);
}

// ─── getRoomOperatingHours ─────────────────────────────────────────────

describe("getRoomOperatingHours (mocked)", () => {
  it("returns operating hours when room is found", async () => {
    const mockData = {
      id: "room-1",
      operating_hours: { start: "08:00", end: "17:00" },
    };

    const mockSingle = vi.fn().mockResolvedValue({ data: mockData, error: null });
    const mockEq = vi.fn().mockReturnValue({ single: mockSingle });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });

    mockSupabase.from = vi.fn().mockReturnValue({ select: mockSelect });

    const { getRoomOperatingHours } = await import("@/services/settings");
    const result = await getRoomOperatingHours("room-1");

    expect(result.success).toBe(true);
    expect(result.operatingHours).toEqual({ start: "08:00", end: "17:00" });
    expect(mockSupabase.from).toHaveBeenCalledWith("rooms");
  });

  it("returns error when room not found", async () => {
    const mockSingle = vi.fn().mockResolvedValue({
      data: null,
      error: new Error("Not found"),
    });
    const mockEq = vi.fn().mockReturnValue({ single: mockSingle });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });

    mockSupabase.from = vi.fn().mockReturnValue({ select: mockSelect });

    const { getRoomOperatingHours } = await import("@/services/settings");
    const result = await getRoomOperatingHours("nonexistent");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Bilik tidak dijumpai");
  });

  it("returns error when operating hours are null", async () => {
    const mockData = {
      id: "room-1",
      operating_hours: null,
    };

    const mockSingle = vi.fn().mockResolvedValue({ data: mockData, error: null });
    const mockEq = vi.fn().mockReturnValue({ single: mockSingle });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });

    mockSupabase.from = vi.fn().mockReturnValue({ select: mockSelect });

    const { getRoomOperatingHours } = await import("@/services/settings");
    const result = await getRoomOperatingHours("room-1");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Waktu operasi bilik tidak ditetapkan");
  });
});

// ─── updateRoomOperatingHours ──────────────────────────────────────────

describe("updateRoomOperatingHours (mocked)", () => {
  it("updates operating hours when user is admin", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "admin-1" } },
      error: null,
    });

    const mockProfile = { role: "admin" };
    const profileSingle = vi.fn().mockResolvedValue({
      data: mockProfile,
      error: null,
    });
    const profileEq = vi.fn().mockReturnValue({ single: profileSingle });
    const profileSelect = vi.fn().mockReturnValue({ eq: profileEq });

    const mockRoom = {
      id: "room-1",
      name: "Bilik Muzik",
      operating_hours: { start: "09:00", end: "16:00" },
    };

    const updateSingle = vi.fn().mockResolvedValue({
      data: mockRoom,
      error: null,
    });
    const updateSelect = vi.fn().mockReturnValue({ single: updateSingle });
    const updateEq = vi.fn().mockReturnValue({ select: updateSelect });
    const updateFn = vi.fn().mockReturnValue({ eq: updateEq });

    mockSupabase.from = vi.fn((table: string) => {
      if (table === "profiles") {
        return { select: profileSelect };
      }
      return { update: updateFn };
    });

    const { updateRoomOperatingHours } = await import("@/services/settings");
    const result = await updateRoomOperatingHours("room-1", {
      start: "09:00",
      end: "16:00",
    });

    expect(result.success).toBe(true);
    expect(result.room).toEqual(mockRoom);
    expect(revalidatePath).toHaveBeenCalledWith("/settings");
  });

  it("returns error when user is not admin", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "guru-1" } },
      error: null,
    });

    const mockProfile = { role: "guru" };
    const profileSingle = vi.fn().mockResolvedValue({
      data: mockProfile,
      error: null,
    });
    const profileEq = vi.fn().mockReturnValue({ single: profileSingle });
    const profileSelect = vi.fn().mockReturnValue({ eq: profileEq });

    mockSupabase.from = vi.fn().mockReturnValue({ select: profileSelect });

    const { updateRoomOperatingHours } = await import("@/services/settings");
    const result = await updateRoomOperatingHours("room-1", {
      start: "08:00",
      end: "17:00",
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Hanya admin boleh melakukan tindakan ini");
  });

  it("returns error when user is not authenticated", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: null },
      error: null,
    });

    const { updateRoomOperatingHours } = await import("@/services/settings");
    const result = await updateRoomOperatingHours("room-1", {
      start: "08:00",
      end: "17:00",
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Anda perlu log masuk");
  });

  it("returns error when end time is before start time", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "admin-1" } },
      error: null,
    });

    const mockProfile = { role: "admin" };
    const profileSingle = vi.fn().mockResolvedValue({
      data: mockProfile,
      error: null,
    });
    const profileEq = vi.fn().mockReturnValue({ single: profileSingle });
    const profileSelect = vi.fn().mockReturnValue({ eq: profileEq });

    mockSupabase.from = vi.fn().mockReturnValue({ select: profileSelect });

    const { updateRoomOperatingHours } = await import("@/services/settings");
    const result = await updateRoomOperatingHours("room-1", {
      start: "17:00",
      end: "08:00",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Masa tamat mesti selepas masa mula");
  });

  it("returns error when times are equal", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "admin-1" } },
      error: null,
    });

    const mockProfile = { role: "admin" };
    const profileSingle = vi.fn().mockResolvedValue({
      data: mockProfile,
      error: null,
    });
    const profileEq = vi.fn().mockReturnValue({ single: profileSingle });
    const profileSelect = vi.fn().mockReturnValue({ eq: profileEq });

    mockSupabase.from = vi.fn().mockReturnValue({ select: profileSelect });

    const { updateRoomOperatingHours } = await import("@/services/settings");
    const result = await updateRoomOperatingHours("room-1", {
      start: "10:00",
      end: "10:00",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Masa tamat mesti selepas masa mula");
  });
});

// ─── getSystemLimitsAction ─────────────────────────────────────────────

describe("getSystemLimitsAction (mocked)", () => {
  it("returns limits when user is admin", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "admin-1" } },
      error: null,
    });

    const mockProfile = { role: "admin" };
    const profileSingle = vi.fn().mockResolvedValue({
      data: mockProfile,
      error: null,
    });
    const profileEq = vi.fn().mockReturnValue({ single: profileSingle });
    const profileSelect = vi.fn().mockReturnValue({ eq: profileEq });

    mockSupabase.from = vi.fn().mockReturnValue({ select: profileSelect });

    const { getSystemLimitsAction } = await import("@/services/settings");
    const result = await getSystemLimitsAction();

    expect(result.success).toBe(true);
    expect(result.limits).toBeDefined();
    expect(result.limits!.maxReservationsPerDay).toBe(3);
    expect(result.limits!.maxReservationsPerWeek).toBe(10);
  });

  it("returns error when user is not admin", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "guru-1" } },
      error: null,
    });

    const mockProfile = { role: "guru" };
    const profileSingle = vi.fn().mockResolvedValue({
      data: mockProfile,
      error: null,
    });
    const profileEq = vi.fn().mockReturnValue({ single: profileSingle });
    const profileSelect = vi.fn().mockReturnValue({ eq: profileEq });

    mockSupabase.from = vi.fn().mockReturnValue({ select: profileSelect });

    const { getSystemLimitsAction } = await import("@/services/settings");
    const result = await getSystemLimitsAction();

    expect(result.success).toBe(false);
    expect(result.error).toBe("Hanya admin boleh melakukan tindakan ini");
  });
});

// ─── updateSystemLimitsAction ──────────────────────────────────────────

describe("updateSystemLimitsAction (mocked)", () => {
  it("updates limits when user is admin", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "admin-1" } },
      error: null,
    });

    const mockProfile = { role: "admin" };
    const profileSingle = vi.fn().mockResolvedValue({
      data: mockProfile,
      error: null,
    });
    const profileEq = vi.fn().mockReturnValue({ single: profileSingle });
    const profileSelect = vi.fn().mockReturnValue({ eq: profileEq });

    mockSupabase.from = vi.fn().mockReturnValue({ select: profileSelect });

    const { updateSystemLimitsAction } = await import("@/services/settings");
    const result = await updateSystemLimitsAction({
      maxReservationsPerDay: 5,
      maxReservationsPerWeek: 15,
    });

    expect(result.success).toBe(true);
    expect(result.limits).toBeDefined();
    expect(result.limits!.maxReservationsPerDay).toBe(5);
    expect(result.limits!.maxReservationsPerWeek).toBe(15);
  });

  it("returns error when daily limit is less than 1", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "admin-1" } },
      error: null,
    });

    const mockProfile = { role: "admin" };
    const profileSingle = vi.fn().mockResolvedValue({
      data: mockProfile,
      error: null,
    });
    const profileEq = vi.fn().mockReturnValue({ single: profileSingle });
    const profileSelect = vi.fn().mockReturnValue({ eq: profileEq });

    mockSupabase.from = vi.fn().mockReturnValue({ select: profileSelect });

    const { updateSystemLimitsAction } = await import("@/services/settings");
    const result = await updateSystemLimitsAction({
      maxReservationsPerDay: 0,
      maxReservationsPerWeek: 5,
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Had harian mesti sekurang-kurangnya 1");
  });

  it("returns error when weekly limit is less than 1", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "admin-1" } },
      error: null,
    });

    const mockProfile = { role: "admin" };
    const profileSingle = vi.fn().mockResolvedValue({
      data: mockProfile,
      error: null,
    });
    const profileEq = vi.fn().mockReturnValue({ single: profileSingle });
    const profileSelect = vi.fn().mockReturnValue({ eq: profileEq });

    mockSupabase.from = vi.fn().mockReturnValue({ select: profileSelect });

    const { updateSystemLimitsAction } = await import("@/services/settings");
    const result = await updateSystemLimitsAction({
      maxReservationsPerDay: 3,
      maxReservationsPerWeek: 0,
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Had mingguan mesti sekurang-kurangnya 1");
  });

  it("returns error when weekly limit is less than daily limit", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "admin-1" } },
      error: null,
    });

    const mockProfile = { role: "admin" };
    const profileSingle = vi.fn().mockResolvedValue({
      data: mockProfile,
      error: null,
    });
    const profileEq = vi.fn().mockReturnValue({ single: profileSingle });
    const profileSelect = vi.fn().mockReturnValue({ eq: profileEq });

    mockSupabase.from = vi.fn().mockReturnValue({ select: profileSelect });

    const { updateSystemLimitsAction } = await import("@/services/settings");
    const result = await updateSystemLimitsAction({
      maxReservationsPerDay: 10,
      maxReservationsPerWeek: 5,
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Had mingguan tidak boleh kurang daripada had harian");
  });

  it("returns error when user is not admin", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "guru-1" } },
      error: null,
    });

    const mockProfile = { role: "guru" };
    const profileSingle = vi.fn().mockResolvedValue({
      data: mockProfile,
      error: null,
    });
    const profileEq = vi.fn().mockReturnValue({ single: profileSingle });
    const profileSelect = vi.fn().mockReturnValue({ eq: profileEq });

    mockSupabase.from = vi.fn().mockReturnValue({ select: profileSelect });

    const { updateSystemLimitsAction } = await import("@/services/settings");
    const result = await updateSystemLimitsAction({
      maxReservationsPerDay: 5,
      maxReservationsPerWeek: 15,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Hanya admin boleh melakukan tindakan ini");
  });
});

// ─── validateReservationLimits ─────────────────────────────────────────

describe("validateReservationLimits (mocked)", () => {
  it("returns success when user is under both limits", async () => {
    // First query (today): returns empty array
    const todayNot = vi.fn().mockResolvedValue({ data: [], error: null });
    const todayDateEq = vi.fn().mockReturnValue({ not: todayNot });
    const todayUserEq = vi.fn().mockReturnValue({ eq: todayDateEq });
    const todaySelect = vi.fn().mockReturnValue({ eq: todayUserEq });

    // Second query (week): returns empty array
    const weekNot = vi.fn().mockResolvedValue({ data: [], error: null });
    const weekLte = vi.fn().mockReturnValue({ not: weekNot });
    const weekGte = vi.fn().mockReturnValue({ lte: weekLte });
    const weekUserEq = vi.fn().mockReturnValue({ gte: weekGte });
    const weekSelect = vi.fn().mockReturnValue({ eq: weekUserEq });

    let callCount = 0;
    mockSupabase.from = vi.fn().mockImplementation((table: string) => {
      if (table === "reservations") {
        callCount++;
        if (callCount === 1) {
          return { select: todaySelect };
        }
        return { select: weekSelect };
      }
      return { select: vi.fn() };
    });

    const { updateSystemLimits } = await import("@/lib/settings-store");
    updateSystemLimits({ maxReservationsPerDay: 3, maxReservationsPerWeek: 10 });

    const { validateReservationLimits } = await import("@/services/settings");
    const result = await validateReservationLimits("user-1", "2025-07-30");

    expect(result.success).toBe(true);
    expect(result.todayCount).toBe(0);
    expect(result.weekCount).toBe(0);
  });

  it("returns error when daily limit is exceeded", async () => {
    // First query (today): returns 3 reservations (at limit)
    const todayData = [{ id: "1" }, { id: "2" }, { id: "3" }];
    const todayNot = vi.fn().mockResolvedValue({ data: todayData, error: null });
    const todayDateEq = vi.fn().mockReturnValue({ not: todayNot });
    const todayUserEq = vi.fn().mockReturnValue({ eq: todayDateEq });
    const todaySelect = vi.fn().mockReturnValue({ eq: todayUserEq });

    let callCount = 0;
    mockSupabase.from = vi.fn().mockImplementation((table: string) => {
      if (table === "reservations") {
        callCount++;
        return { select: todaySelect };
      }
      return { select: vi.fn() };
    });

    const { updateSystemLimits } = await import("@/lib/settings-store");
    updateSystemLimits({ maxReservationsPerDay: 3, maxReservationsPerWeek: 10 });

    const { validateReservationLimits } = await import("@/services/settings");
    const result = await validateReservationLimits("user-1", "2025-07-30");

    expect(result.success).toBe(false);
    expect(result.error).toContain("harian");
    expect(result.todayCount).toBe(3);
  });

  it("returns error when weekly limit is exceeded", async () => {
    // First query (today): returns 1 reservation (under daily limit)
    const todayData = [{ id: "1" }];
    const todayNot = vi.fn().mockResolvedValue({ data: todayData, error: null });
    const todayDateEq = vi.fn().mockReturnValue({ not: todayNot });
    const todayUserEq = vi.fn().mockReturnValue({ eq: todayDateEq });
    const todaySelect = vi.fn().mockReturnValue({ eq: todayUserEq });

    // Second query (week): returns 10 reservations (at weekly limit)
    const weekData = Array.from({ length: 10 }, (_, i) => ({ id: String(i) }));
    const weekNot = vi.fn().mockResolvedValue({ data: weekData, error: null });
    const weekLte = vi.fn().mockReturnValue({ not: weekNot });
    const weekGte = vi.fn().mockReturnValue({ lte: weekLte });
    const weekUserEq = vi.fn().mockReturnValue({ gte: weekGte });
    const weekSelect = vi.fn().mockReturnValue({ eq: weekUserEq });

    let callCount = 0;
    mockSupabase.from = vi.fn().mockImplementation((table: string) => {
      if (table === "reservations") {
        callCount++;
        if (callCount === 1) {
          return { select: todaySelect };
        }
        return { select: weekSelect };
      }
      return { select: vi.fn() };
    });

    const { updateSystemLimits } = await import("@/lib/settings-store");
    updateSystemLimits({ maxReservationsPerDay: 3, maxReservationsPerWeek: 10 });

    const { validateReservationLimits } = await import("@/services/settings");
    const result = await validateReservationLimits("user-1", "2025-07-30");

    expect(result.success).toBe(false);
    expect(result.error).toContain("mingguan");
    expect(result.weekCount).toBe(10);
  });

  it("skips validation when today query errors (non-critical)", async () => {
    // First query (today): errors
    const todayNot = vi.fn().mockResolvedValue({ data: null, error: new Error("DB error") });
    const todayDateEq = vi.fn().mockReturnValue({ not: todayNot });
    const todayUserEq = vi.fn().mockReturnValue({ eq: todayDateEq });
    const todaySelect = vi.fn().mockReturnValue({ eq: todayUserEq });

    mockSupabase.from = vi.fn().mockReturnValue({ select: todaySelect });

    const { validateReservationLimits } = await import("@/services/settings");
    const result = await validateReservationLimits("user-1", "2025-07-30");

    // Non-critical, should still return success
    expect(result.success).toBe(true);
  });
});

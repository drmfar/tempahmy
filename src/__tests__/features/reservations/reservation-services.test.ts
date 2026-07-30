import { describe, it, expect, vi, beforeEach } from "vitest";

// ─── Mock Supabase ──────────────────────────────────────────────────────

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

const mockAuth = {
  getUser: vi.fn(),
};

const mockFrom = vi.fn();

const mockSupabase = {
  auth: mockAuth,
  from: mockFrom,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(createClient).mockResolvedValue(mockSupabase as never);
});

// ─── Helper ─────────────────────────────────────────────────────────────

function makeReservation(overrides: Record<string, unknown> = {}) {
  return {
    id: "res-1",
    user_id: "user-1",
    room_id: "room-1",
    date: "2026-07-30",
    start_time: "09:00",
    end_time: "10:00",
    class: "5 Amanah",
    subject: "Matematik",
    purpose: "Kelas tambahan",
    status: "pending",
    rejection_reason: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    rooms: { name: "Makmal Komputer" },
    ...overrides,
  };
}

// ─── cancelMyReservation ──────────────────────────────────────────────────

describe("cancelMyReservation (mocked)", () => {
  it("cancels own pending reservation successfully", async () => {
    mockAuth.getUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });

    // Use a future date so shouldAutoComplete doesn't reject it
    const farFuture = "2099-12-31";
    const reservation = makeReservation({
      status: "pending",
      date: farFuture,
      end_time: "10:00",
    });

    // Fetch reservation
    const mockSingle = vi.fn().mockResolvedValue({
      data: reservation,
      error: null,
    });
    const mockEq = vi.fn().mockReturnValue({ single: mockSingle });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });

    // Update reservation
    const mockUpdateEq = vi.fn().mockResolvedValue({ error: null });
    const mockUpdate = vi.fn().mockReturnValue({ eq: mockUpdateEq });

    mockFrom.mockImplementation((table: string) => {
      if (table === "reservations") {
        return {
          select: mockSelect,
          update: mockUpdate,
        };
      }
      return {};
    });

    const { cancelMyReservation } = await import("@/services/reservations");
    const result = await cancelMyReservation("res-1");

    expect(result.success).toBe(true);
    expect(mockFrom).toHaveBeenCalledWith("reservations");
    expect(mockUpdate).toHaveBeenCalledWith({ status: "cancelled" });
    expect(mockUpdateEq).toHaveBeenCalledWith("id", "res-1");
    expect(revalidatePath).toHaveBeenCalledWith("/reservations");
  });

  it("returns error when user not authenticated", async () => {
    mockAuth.getUser.mockResolvedValue({
      data: { user: null },
      error: null,
    });

    const { cancelMyReservation } = await import("@/services/reservations");
    const result = await cancelMyReservation("res-1");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Anda perlu log masuk");
  });

  it("returns error when reservation not found", async () => {
    mockAuth.getUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });

    const mockSingle = vi.fn().mockResolvedValue({
      data: null,
      error: { message: "Not found" },
    });
    const mockEq = vi.fn().mockReturnValue({ single: mockSingle });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });

    mockFrom.mockReturnValue({ select: mockSelect });

    const { cancelMyReservation } = await import("@/services/reservations");
    const result = await cancelMyReservation("res-1");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Tempahan tidak dijumpai");
  });

  it("returns error when trying to cancel someone else's reservation", async () => {
    mockAuth.getUser.mockResolvedValue({
      data: { user: { id: "user-2" } },
      error: null,
    });

    const reservation = makeReservation({
      user_id: "user-1",
      status: "pending",
    });

    const mockSingle = vi.fn().mockResolvedValue({
      data: reservation,
      error: null,
    });
    const mockEq = vi.fn().mockReturnValue({ single: mockSingle });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });

    mockFrom.mockReturnValue({ select: mockSelect });

    const { cancelMyReservation } = await import("@/services/reservations");
    const result = await cancelMyReservation("res-1");

    expect(result.success).toBe(false);
    expect(result.error).toBe(
      "Anda tidak boleh membatalkan tempahan ini"
    );
  });

  it("returns error when reservation is already cancelled", async () => {
    mockAuth.getUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });

    const reservation = makeReservation({ status: "cancelled" });

    const mockSingle = vi.fn().mockResolvedValue({
      data: reservation,
      error: null,
    });
    const mockEq = vi.fn().mockReturnValue({ single: mockSingle });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });

    mockFrom.mockReturnValue({ select: mockSelect });

    const { cancelMyReservation } = await import("@/services/reservations");
    const result = await cancelMyReservation("res-1");

    expect(result.success).toBe(false);
    expect(result.error).toContain("Hanya tempahan Menunggu atau Diluluskan");
  });

  it("returns error when reservation is already completed", async () => {
    mockAuth.getUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });

    const reservation = makeReservation({ status: "completed" });

    const mockSingle = vi.fn().mockResolvedValue({
      data: reservation,
      error: null,
    });
    const mockEq = vi.fn().mockReturnValue({ single: mockSingle });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });

    mockFrom.mockReturnValue({ select: mockSelect });

    const { cancelMyReservation } = await import("@/services/reservations");
    const result = await cancelMyReservation("res-1");

    expect(result.success).toBe(false);
    expect(result.error).toContain("Hanya tempahan Menunggu atau Diluluskan");
  });

  it("returns error when reservation has already passed (shouldAutoComplete)", async () => {
    mockAuth.getUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });

    // Create a reservation in the past
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const pastDate = yesterday.toISOString().split("T")[0]!;

    const reservation = makeReservation({
      date: pastDate,
      status: "pending",
    });

    const mockSingle = vi.fn().mockResolvedValue({
      data: reservation,
      error: null,
    });
    const mockEq = vi.fn().mockReturnValue({ single: mockSingle });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });

    mockFrom.mockReturnValue({ select: mockSelect });

    const { cancelMyReservation } = await import("@/services/reservations");
    const result = await cancelMyReservation("res-1");

    expect(result.success).toBe(false);
    expect(result.error).toBe(
      "Tempahan telah tamat dan tidak boleh dibatalkan"
    );
  });
});

// ─── getMyReservations ──────────────────────────────────────────────────

describe("getMyReservations (mocked)", () => {
  it("returns reservations for the current user", async () => {
    mockAuth.getUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });

    // Use future dates so auto-complete doesn't trigger
    const mockReservations = [
      makeReservation({ id: "res-1", status: "approved", date: "2099-12-31", end_time: "10:00" }),
      makeReservation({ id: "res-2", status: "pending", date: "2099-12-31", end_time: "10:00" }),
    ];

    const mockOrder2 = vi.fn().mockResolvedValue({
      data: mockReservations,
      error: null,
    });
    const mockOrder1 = vi.fn().mockReturnValue({ order: mockOrder2 });
    const mockEqUser = vi.fn().mockReturnValue({ order: mockOrder1 });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEqUser });

    // Auto-complete needs update + in chain
    const mockUpdateIn = vi.fn().mockResolvedValue({ error: null });
    const mockUpdate = vi.fn().mockReturnValue({ in: mockUpdateIn });

    mockFrom.mockImplementation((table: string) => {
      if (table === "reservations") {
        return {
          select: mockSelect,
          update: mockUpdate,
        };
      }
      return {};
    });

    const { getMyReservations } = await import("@/services/reservations");
    const result = await getMyReservations();

    expect(result).toEqual(mockReservations);
    expect(mockFrom).toHaveBeenCalledWith("reservations");
  });

  it("returns empty array when user not authenticated", async () => {
    mockAuth.getUser.mockResolvedValue({
      data: { user: null },
      error: null,
    });

    const { getMyReservations } = await import("@/services/reservations");
    const result = await getMyReservations();

    expect(result).toEqual([]);
  });
});

// ─── getReservationsByStatus ────────────────────────────────────────────

describe("getReservationsByStatus (mocked)", () => {
  it("returns only reservations with the specified status", async () => {
    mockAuth.getUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });

    const mockReservations = [
      makeReservation({ id: "res-1", status: "approved" }),
    ];

    const mockOrder2 = vi.fn().mockResolvedValue({
      data: mockReservations,
      error: null,
    });
    const mockOrder1 = vi.fn().mockReturnValue({ order: mockOrder2 });
    const mockEqStatus = vi.fn().mockReturnValue({ order: mockOrder1 });
    const mockEqUser = vi.fn().mockReturnValue({ eq: mockEqStatus });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEqUser });

    mockFrom.mockReturnValue({ select: mockSelect });

    const { getReservationsByStatus } = await import(
      "@/services/reservations"
    );
    const result = await getReservationsByStatus("approved");

    expect(result).toEqual(mockReservations);
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import { roomFormSchema } from "@/services/rooms";

// ─── Form Schema Validation Tests ─────────────────────────────────────

describe("roomFormSchema", () => {
  it("accepts valid room data", () => {
    const valid = {
      name: "Bilik Muzik",
      location: "Blok A",
      capacity: 30,
      facilities: ["Projektor", "Pembesar Suara"],
      status: "active" as const,
      notes: "Bilik di aras 1",
      operating_hours_start: "08:00",
      operating_hours_end: "17:00",
    };

    const result = roomFormSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it("accepts minimal valid data (only name)", () => {
    const minimal = {
      name: "Bilik Sains",
    };

    const result = roomFormSchema.safeParse(minimal);
    expect(result.success).toBe(true);
    if (result.success) {
      // Optional fields are undefined when not provided (no .default())
      expect(result.data.status).toBeUndefined();
      expect(result.data.facilities).toBeUndefined();
      expect(result.data.operating_hours_start).toBeUndefined();
      expect(result.data.operating_hours_end).toBeUndefined();
      // Name is required
      expect(result.data.name).toBe("Bilik Sains");
    }
  });

  it("rejects empty name", () => {
    const invalid = { name: "" };
    const result = roomFormSchema.safeParse(invalid);
    expect(result.success).toBe(false);
    if (!result.success) {
      const nameError = result.error.issues.find(
        (i) => i.path[0] === "name"
      );
      expect(nameError).toBeDefined();
    }
  });

  it("rejects invalid capacity (negative)", () => {
    const invalid = { name: "Bilik", capacity: -5 };
    const result = roomFormSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it("rejects invalid status", () => {
    const invalid = { name: "Bilik", status: "closed" };
    const result = roomFormSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it("coerces string capacity to number", () => {
    const data = { name: "Bilik", capacity: "25" };
    const result = roomFormSchema.safeParse(data);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.capacity).toBe(25);
    }
  });

  it("accepts null capacity", () => {
    const valid = { name: "Bilik", capacity: null };
    const result = roomFormSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it("leaves optional fields undefined when not provided", () => {
    const data = { name: "Bilik" };
    const result = roomFormSchema.safeParse(data);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.facilities).toBeUndefined();
    }
  });

  it("transforms form values into insert shape correctly", () => {
    const formData = {
      name: "Bilik Seni",
      image: "https://example.com/art.jpg",
      location: "Blok C",
      capacity: 20,
      facilities: ["Kuda Kuda", "Cat Air"],
      status: "active" as const,
      notes: "Untuk kelas seni visual",
      operating_hours_start: "09:00",
      operating_hours_end: "16:00",
    };

    const parsed = roomFormSchema.parse(formData);

    expect(parsed.name).toBe("Bilik Seni");
    expect(parsed.image).toBe("https://example.com/art.jpg");
    expect(parsed.location).toBe("Blok C");
    expect(parsed.capacity).toBe(20);
    expect(parsed.facilities).toEqual(["Kuda Kuda", "Cat Air"]);
    expect(parsed.status).toBe("active");
    expect(parsed.notes).toBe("Untuk kelas seni visual");
    expect(parsed.operating_hours_start).toBe("09:00");
    expect(parsed.operating_hours_end).toBe("16:00");
  });
});

// ─── Server Action CRUD Tests (mocked) ─────────────────────────────────

// Mock supabase server client
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

const mockSupabase = {
  auth: {
    getUser: vi.fn(),
  },
  from: vi.fn(),
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(createClient).mockResolvedValue(mockSupabase as never);
});

describe("getRooms (mocked)", () => {
  it("returns rooms sorted by name", async () => {
    const mockRooms = [
      {
        id: "1",
        name: "Bilik A",
        image: null,
        location: null,
        capacity: null,
        facilities: null,
        status: "active",
        notes: null,
        operating_hours: { start: "08:00", end: "17:00" },
        created_at: "2025-01-01",
        updated_at: "2025-01-01",
      },
    ];

    const mockSelectChain = {
      order: vi.fn().mockResolvedValue({
        data: mockRooms,
        error: null,
      }),
    };

    mockSupabase.from = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue(mockSelectChain),
    });

    const { getRooms } = await import("@/services/rooms");
    const result = await getRooms();

    expect(result).toEqual(mockRooms);
    expect(mockSupabase.from).toHaveBeenCalledWith("rooms");
  });

  it("throws when supabase returns an error", async () => {
    const mockSelectChain = {
      order: vi.fn().mockResolvedValue({
        data: null,
        error: new Error("Database error"),
      }),
    };

    mockSupabase.from = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue(mockSelectChain),
    });

    const { getRooms } = await import("@/services/rooms");
    await expect(getRooms()).rejects.toThrow(
      "Gagal mengambil senarai bilik"
    );
  });
});

describe("getRoomById (mocked)", () => {
  it("returns a room when found", async () => {
    const mockRoom = {
      id: "abc-123",
      name: "Bilik Komputer",
      image: null,
      location: "Blok B",
      capacity: 40,
      facilities: ["Komputer"],
      status: "active",
      notes: null,
      operating_hours: { start: "08:00", end: "17:00" },
      created_at: "2025-01-01",
      updated_at: "2025-01-01",
    };

    const mockSingle = vi.fn().mockResolvedValue({
      data: mockRoom,
      error: null,
    });
    const mockEq = vi.fn().mockReturnValue({ single: mockSingle });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });

    mockSupabase.from = vi.fn().mockReturnValue({ select: mockSelect });

    const { getRoomById } = await import("@/services/rooms");
    const result = await getRoomById("abc-123");

    expect(result).toEqual(mockRoom);
    expect(mockSupabase.from).toHaveBeenCalledWith("rooms");
  });

  it("returns null when room not found", async () => {
    const mockSingle = vi.fn().mockResolvedValue({
      data: null,
      error: new Error("Not found"),
    });
    const mockEq = vi.fn().mockReturnValue({ single: mockSingle });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });

    mockSupabase.from = vi.fn().mockReturnValue({ select: mockSelect });

    const { getRoomById } = await import("@/services/rooms");
    const result = await getRoomById("nonexistent");

    expect(result).toBeNull();
  });
});

describe("createRoom (mocked)", () => {
  it("creates a room when user is admin", async () => {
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

    const mockNewRoom = {
      id: "new-1",
      name: "Bilik Baru",
      image: null,
      location: null,
      capacity: null,
      facilities: null,
      status: "active",
      notes: null,
      operating_hours: { start: "08:00", end: "17:00" },
      created_at: "2025-01-01",
      updated_at: "2025-01-01",
    };

    const insertSingle = vi.fn().mockResolvedValue({
      data: mockNewRoom,
      error: null,
    });
    const insertSelect = vi.fn().mockReturnValue({ single: insertSingle });
    const insertFn = vi.fn().mockReturnValue({ select: insertSelect });

    mockSupabase.from = vi.fn((table: string) => {
      if (table === "profiles") {
        return { select: profileSelect };
      }
      return { insert: insertFn };
    });

    const { createRoom } = await import("@/services/rooms");
    const result = await createRoom({ name: "Bilik Baru" });

    expect(result.success).toBe(true);
    expect(result.room).toEqual(mockNewRoom);
    expect(revalidatePath).toHaveBeenCalledWith("/rooms");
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

    const { createRoom } = await import("@/services/rooms");
    const result = await createRoom({ name: "Bilik Baru" });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Hanya admin boleh menambah bilik");
  });

  it("returns error when user is not authenticated", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: null },
      error: null,
    });

    const { createRoom } = await import("@/services/rooms");
    const result = await createRoom({ name: "Bilik Baru" });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Anda perlu log masuk");
  });
});

describe("updateRoom (mocked)", () => {
  it("updates a room when user is admin", async () => {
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

    const mockUpdatedRoom = {
      id: "room-1",
      name: "Bilik Dikemaskini",
      image: null,
      location: "Blok C",
      capacity: 50,
      facilities: ["AC"],
      status: "active",
      notes: null,
      operating_hours: { start: "08:00", end: "17:00" },
      created_at: "2025-01-01",
      updated_at: "2025-06-01",
    };

    const updateSingle = vi.fn().mockResolvedValue({
      data: mockUpdatedRoom,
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

    const { updateRoom } = await import("@/services/rooms");
    const result = await updateRoom("room-1", { name: "Bilik Dikemaskini" });

    expect(result.success).toBe(true);
    expect(result.room).toEqual(mockUpdatedRoom);
    expect(revalidatePath).toHaveBeenCalledWith("/rooms");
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

    const { updateRoom } = await import("@/services/rooms");
    const result = await updateRoom("room-1", { name: "Test" });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Hanya admin boleh mengemaskini bilik");
  });
});

describe("deleteRoom (mocked)", () => {
  it("deletes a room when user is admin", async () => {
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

    const deleteEq = vi.fn().mockResolvedValue({ error: null });
    const deleteFn = vi.fn().mockReturnValue({ eq: deleteEq });

    mockSupabase.from = vi.fn((table: string) => {
      if (table === "profiles") {
        return { select: profileSelect };
      }
      return { delete: deleteFn };
    });

    const { deleteRoom } = await import("@/services/rooms");
    const result = await deleteRoom("room-1");

    expect(result.success).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith("/rooms");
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

    const { deleteRoom } = await import("@/services/rooms");
    const result = await deleteRoom("room-1");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Hanya admin boleh memadam bilik");
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock supabase server client
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

import { createClient } from "@/lib/supabase/server";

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

describe("getMyNotifications", () => {
  it("returns notifications sorted newest first", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });

    const mockNotifications = [
      {
        id: "n2",
        user_id: "user-1",
        message: "Notifikasi kedua",
        read: false,
        created_at: "2025-06-02T10:00:00Z",
      },
      {
        id: "n1",
        user_id: "user-1",
        message: "Notifikasi pertama",
        read: true,
        created_at: "2025-06-01T10:00:00Z",
      },
    ];

    const mockLimit = vi.fn().mockResolvedValue({
      data: mockNotifications,
      error: null,
    });
    const mockOrder = vi.fn().mockReturnValue({ limit: mockLimit });
    const mockEq = vi.fn().mockReturnValue({ order: mockOrder });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });

    mockSupabase.from = vi.fn().mockReturnValue({ select: mockSelect });

    const { getMyNotifications } = await import("@/services/notifications");
    const result = await getMyNotifications();

    expect(result).toEqual(mockNotifications);
    expect(mockSupabase.from).toHaveBeenCalledWith("notifications");
  });

  it("returns empty array when user is not authenticated", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: null },
      error: null,
    });

    const { getMyNotifications } = await import("@/services/notifications");
    const result = await getMyNotifications();

    expect(result).toEqual([]);
  });

  it("returns empty array on error", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });

    const mockLimit = vi.fn().mockResolvedValue({
      data: null,
      error: new Error("Database error"),
    });
    const mockOrder = vi.fn().mockReturnValue({ limit: mockLimit });
    const mockEq = vi.fn().mockReturnValue({ order: mockOrder });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });

    mockSupabase.from = vi.fn().mockReturnValue({ select: mockSelect });

    const { getMyNotifications } = await import("@/services/notifications");
    const result = await getMyNotifications();

    expect(result).toEqual([]);
  });
});

describe("getUnreadCount", () => {
  it("returns unread count for authenticated user", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });

    const mockEq = vi.fn().mockReturnValue({
      eq: vi.fn().mockResolvedValue({
        count: 5,
        error: null,
      }),
    });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });

    mockSupabase.from = vi.fn().mockReturnValue({ select: mockSelect });

    const { getUnreadCount } = await import("@/services/notifications");
    const count = await getUnreadCount();

    expect(count).toBe(5);
  });

  it("returns 0 when user is not authenticated", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: null },
      error: null,
    });

    const { getUnreadCount } = await import("@/services/notifications");
    const count = await getUnreadCount();

    expect(count).toBe(0);
  });

  it("returns 0 on error", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });

    const mockEq = vi.fn().mockReturnValue({
      eq: vi.fn().mockResolvedValue({
        count: null,
        error: new Error("DB error"),
      }),
    });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });

    mockSupabase.from = vi.fn().mockReturnValue({ select: mockSelect });

    const { getUnreadCount } = await import("@/services/notifications");
    const count = await getUnreadCount();

    expect(count).toBe(0);
  });
});

describe("markAsRead", () => {
  it("marks a notification as read", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });

    const mockEq = vi.fn().mockReturnValue({
      eq: vi.fn().mockResolvedValue({ error: null }),
    });
    const mockUpdate = vi.fn().mockReturnValue({ eq: mockEq });

    mockSupabase.from = vi.fn().mockReturnValue({ update: mockUpdate });

    const { markAsRead } = await import("@/services/notifications");
    const result = await markAsRead("notif-1");

    expect(result).toBe(true);
    expect(mockSupabase.from).toHaveBeenCalledWith("notifications");
  });

  it("returns false when user is not authenticated", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: null },
      error: null,
    });

    const { markAsRead } = await import("@/services/notifications");
    const result = await markAsRead("notif-1");

    expect(result).toBe(false);
  });

  it("returns false on error", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });

    const mockEq = vi.fn().mockReturnValue({
      eq: vi.fn().mockResolvedValue({ error: new Error("Update failed") }),
    });
    const mockUpdate = vi.fn().mockReturnValue({ eq: mockEq });

    mockSupabase.from = vi.fn().mockReturnValue({ update: mockUpdate });

    const { markAsRead } = await import("@/services/notifications");
    const result = await markAsRead("notif-1");

    expect(result).toBe(false);
  });
});

describe("markAllAsRead", () => {
  it("marks all unread notifications as read", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });

    const mockEq2 = vi.fn().mockResolvedValue({ error: null });
    const mockEq1 = vi.fn().mockReturnValue({ eq: mockEq2 });
    const mockUpdate = vi.fn().mockReturnValue({ eq: mockEq1 });

    mockSupabase.from = vi.fn().mockReturnValue({ update: mockUpdate });

    const { markAllAsRead } = await import("@/services/notifications");
    const result = await markAllAsRead();

    expect(result).toBe(true);
  });
});

describe("createNotification", () => {
  it("creates a notification for a given user", async () => {
    const mockInsert = vi.fn().mockResolvedValue({ error: null });
    mockSupabase.from = vi.fn().mockReturnValue({ insert: mockInsert });

    const { createNotification } = await import("@/services/notifications");
    const result = await createNotification("user-2", "Test notification");

    expect(result).toBe(true);
    expect(mockSupabase.from).toHaveBeenCalledWith("notifications");
    expect(mockInsert).toHaveBeenCalledWith({
      user_id: "user-2",
      message: "Test notification",
      read: false,
    });
  });

  it("returns false on insert error", async () => {
    const mockInsert = vi
      .fn()
      .mockResolvedValue({ error: new Error("Insert failed") });
    mockSupabase.from = vi.fn().mockReturnValue({ insert: mockInsert });

    const { createNotification } = await import("@/services/notifications");
    const result = await createNotification("user-2", "Test notification");

    expect(result).toBe(false);
  });
});

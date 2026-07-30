import { describe, it, expect, vi, beforeEach } from "vitest";
import { signInWithGoogle, signOut, getSession, getProfile } from "@/features/auth/auth-actions";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
}));

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

const mockSupabase = {
  auth: {
    signInWithOAuth: vi.fn(),
    signOut: vi.fn(),
    getSession: vi.fn(),
    getUser: vi.fn(),
  },
  from: vi.fn(),
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(createClient).mockResolvedValue(mockSupabase as never);
});

describe("signInWithGoogle", () => {
  it("calls signInWithOAuth with Google provider and redirects to the returned URL", async () => {
    const oauthUrl = "https://accounts.google.com/o/oauth2/auth?...";
    mockSupabase.auth.signInWithOAuth.mockResolvedValue({
      data: { url: oauthUrl },
      error: null,
    });

    await signInWithGoogle();

    expect(mockSupabase.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: expect.objectContaining({
        redirectTo: expect.stringContaining("/auth/callback"),
      }),
    });
    expect(redirect).toHaveBeenCalledWith(oauthUrl);
  });

  it("redirects to login with error param when signInWithOAuth fails", async () => {
    mockSupabase.auth.signInWithOAuth.mockResolvedValue({
      data: {},
      error: new Error("OAuth error"),
    });

    await signInWithGoogle();

    expect(redirect).toHaveBeenCalledWith("/login?error=google_auth_failed");
  });
});

describe("signOut", () => {
  it("signs out and redirects to /login", async () => {
    mockSupabase.auth.signOut.mockResolvedValue({ error: null });

    await signOut();

    expect(mockSupabase.auth.signOut).toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith("/login");
  });
});

describe("getSession", () => {
  it("returns the session when available", async () => {
    const mockSession = {
      access_token: "abc",
      refresh_token: "def",
      expires_in: 3600,
      user: { id: "user-1", email: "test@example.com" },
    };
    mockSupabase.auth.getSession.mockResolvedValue({
      data: { session: mockSession },
      error: null,
    });

    const result = await getSession();
    expect(result).toEqual(mockSession);
  });

  it("returns null when no session exists", async () => {
    mockSupabase.auth.getSession.mockResolvedValue({
      data: { session: null },
      error: null,
    });

    const result = await getSession();
    expect(result).toBeNull();
  });
});

describe("getProfile", () => {
  it("returns the profile for the authenticated user", async () => {
    const mockUser = { id: "user-1", email: "guru@school.my" };
    const mockProfile = {
      id: "user-1",
      email: "guru@school.my",
      name: "Ali",
      role: "guru" as const,
      created_at: "2025-01-01",
      updated_at: "2025-01-01",
    };

    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: mockUser },
      error: null,
    });

    const mockSelect = vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        single: vi.fn().mockResolvedValue({
          data: mockProfile,
          error: null,
        }),
      }),
    });

    mockSupabase.from = vi.fn().mockReturnValue({
      select: mockSelect,
    });

    const result = await getProfile();
    expect(result).toEqual(mockProfile);
    expect(mockSupabase.from).toHaveBeenCalledWith("profiles");
  });

  it("returns null when no user is authenticated", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: null },
      error: null,
    });

    const result = await getProfile();
    expect(result).toBeNull();
  });

  it("returns null when profile fetch fails", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "user-1", email: "guru@school.my" } },
      error: null,
    });

    const mockSelect = vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        single: vi.fn().mockResolvedValue({
          data: null,
          error: new Error("Profile not found"),
        }),
      }),
    });

    mockSupabase.from = vi.fn().mockReturnValue({
      select: mockSelect,
    });

    const result = await getProfile();
    expect(result).toBeNull();
  });
});

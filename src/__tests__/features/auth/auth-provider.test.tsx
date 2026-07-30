import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { AuthProvider, useAuth } from "@/features/auth/auth-provider";

// Mock the Supabase browser client
const mockGetSession = vi.fn();
const mockOnAuthStateChange = vi.fn();
const mockSignOut = vi.fn();
const mockFromSelectEqSingle = vi.fn();

const mockSupabaseClient = {
  auth: {
    getSession: mockGetSession,
    onAuthStateChange: mockOnAuthStateChange,
    signOut: mockSignOut,
  },
  from: vi.fn().mockReturnValue({
    select: vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        single: mockFromSelectEqSingle,
      }),
    }),
  }),
};

vi.mock("@/lib/supabase/client", () => ({
  createClient: vi.fn(() => mockSupabaseClient),
}));

// A consumer component to verify context values
function AuthConsumer() {
  const auth = useAuth();

  return (
    <div>
      <span data-testid="loading">{String(auth.loading)}</span>
      <span data-testid="user-id">{auth.user?.id ?? "none"}</span>
      <span data-testid="profile-name">{auth.profile?.name ?? "none"}</span>
      <span data-testid="session-token">
        {auth.session?.access_token ?? "none"}
      </span>
      <button data-testid="sign-out-btn" onClick={() => auth.signOut()}>
        Sign Out
      </button>
    </div>
  );
}

describe("AuthProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders children and provides auth context with loading state initially", () => {
    // No session resolved yet - stays in loading state
    mockGetSession.mockImplementation(() => new Promise(() => {}));
    mockOnAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    });

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    expect(screen.getByTestId("loading").textContent).toBe("true");
    expect(screen.getByTestId("user-id").textContent).toBe("none");
    expect(screen.getByTestId("profile-name").textContent).toBe("none");
  });

  it("sets user and profile when session is available", async () => {
    const mockUser = {
      id: "user-1",
      email: "guru@school.my",
      user_metadata: { avatar_url: null },
    };
    const mockSession = { access_token: "abc123", user: mockUser };
    const mockProfile = {
      id: "user-1",
      email: "guru@school.my",
      name: "Ali bin Abu",
      role: "guru" as const,
      created_at: "2025-01-01",
      updated_at: "2025-01-01",
    };

    mockGetSession.mockResolvedValue({
      data: { session: mockSession },
      error: null,
    });
    mockFromSelectEqSingle.mockResolvedValue({
      data: mockProfile,
      error: null,
    });

    // onAuthStateChange returns a subscription with unsubscribe
    mockOnAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    });

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });

    expect(screen.getByTestId("user-id").textContent).toBe("user-1");
    expect(screen.getByTestId("profile-name").textContent).toBe("Ali bin Abu");
    expect(screen.getByTestId("session-token").textContent).toBe("abc123");
  });

  it("sets loading to false with no session (unauthenticated)", async () => {
    mockGetSession.mockResolvedValue({
      data: { session: null },
      error: null,
    });
    mockOnAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    });

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });

    expect(screen.getByTestId("user-id").textContent).toBe("none");
    expect(screen.getByTestId("profile-name").textContent).toBe("none");
  });

  it("calls signOut on supabase and redirects to /login", async () => {
    // Mock window.location
    const originalLocation = window.location;
    const assignSpy = vi.fn();
    // @ts-expect-error - mocking location
    delete window.location;
    // @ts-expect-error - mocking location
    window.location = { href: "", assign: assignSpy };
    Object.defineProperty(window.location, "href", {
      writable: true,
      value: "",
    });

    mockGetSession.mockResolvedValue({
      data: { session: null },
      error: null,
    });
    mockOnAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    });
    mockSignOut.mockResolvedValue({ error: null });

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });

    screen.getByTestId("sign-out-btn").click();

    await waitFor(() => {
      expect(mockSignOut).toHaveBeenCalled();
      expect(window.location.href).toBe("/login");
    });

    // Restore location
    // @ts-expect-error - restoring original Location object
    window.location = originalLocation;
  });

  it("throws an error when useAuth is used outside AuthProvider", () => {
    // Suppress console.error for this test
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    function BadConsumer() {
      useAuth();
      return null;
    }

    expect(() => render(<BadConsumer />)).toThrow(
      "useAuth must be used within an AuthProvider"
    );

    consoleSpy.mockRestore();
  });
});

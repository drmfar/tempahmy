import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { Topbar } from "@/components/layout/topbar";

// Mock useAuth
const mockUseAuth = vi.fn();
vi.mock("@/features/auth/auth-provider", () => ({
  useAuth: () => mockUseAuth(),
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));

// Mock NotificationBell to avoid supabase client call
vi.mock("@/components/features/notifications/notification-bell", () => ({
  NotificationBell: () => null,
}));

// Mock the UI components to keep tests focused on Topbar logic
vi.mock("@/components/ui/button", () => ({
  Button: ({ children, ...props }: Record<string, unknown>) => (
    <button {...props}>{children as React.ReactNode}</button>
  ),
}));

vi.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children, ...props }: Record<string, unknown>) => (
    <div {...props}>{children as React.ReactNode}</div>
  ),
  AvatarImage: (props: Record<string, unknown>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt="" {...props} />
  ),
  AvatarFallback: ({ children }: { children: React.ReactNode }) => (
    <span data-testid="avatar-fallback">{children}</span>
  ),
}));

vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuTrigger: ({
    render: RenderEl,
  }: {
    children?: React.ReactNode;
    render?: React.ReactElement;
  }) => RenderEl ?? null,
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dropdown-content">{children}</div>
  ),
  DropdownMenuItem: ({
    children,
    onSelect,
  }: {
    children: React.ReactNode;
    onSelect?: () => void;
  }) => (
    <button data-testid="dropdown-item" onClick={onSelect}>
      {children}
    </button>
  ),
  DropdownMenuLabel: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dropdown-label">{children}</div>
  ),
  DropdownMenuSeparator: () => <hr />,
}));

function setAuthState(state: {
  user: { id: string; email: string; user_metadata?: { avatar_url?: string } } | null;
  profile: { name: string; role: "guru" | "admin" } | null;
  loading: boolean;
  signOut?: () => Promise<void>;
}) {
  mockUseAuth.mockReturnValue({
    user: state.user,
    profile: state.profile,
    loading: state.loading,
    signOut: state.signOut ?? vi.fn(),
  });
}

describe("Topbar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows loading skeleton when auth is in loading state", () => {
    setAuthState({ user: null, profile: null, loading: true });

    render(<Topbar />);

    expect(
      document.querySelector(".animate-pulse")
    ).toBeInTheDocument();
  });

  it("shows user name and role when authenticated with profile", async () => {
    setAuthState({
      user: {
        id: "user-1",
        email: "ali@school.my",
      },
      profile: { name: "Ali bin Abu", role: "guru" },
      loading: false,
    });

    render(<Topbar />);

    await waitFor(() => {
      const nameElements = screen.getAllByText("Ali bin Abu");
      expect(nameElements.length).toBeGreaterThanOrEqual(1);
      expect(nameElements[0]).toBeInTheDocument();
      expect(screen.getByText("Guru")).toBeInTheDocument();
    });
  });

  it("shows fallback initials in avatar", async () => {
    setAuthState({
      user: {
        id: "user-2",
        email: "sarah@school.my",
      },
      profile: { name: "Sarah Tan", role: "admin" },
      loading: false,
    });

    render(<Topbar />);

    await waitFor(() => {
      const fallback = screen.getByTestId("avatar-fallback");
      expect(fallback.textContent).toBe("ST");
    });
  });

  it("shows single initial for single-word names", async () => {
    setAuthState({
      user: {
        id: "user-3",
        email: "aminah@school.my",
      },
      profile: { name: "Aminah", role: "guru" },
      loading: false,
    });

    render(<Topbar />);

    await waitFor(() => {
      const fallback = screen.getByTestId("avatar-fallback");
      expect(fallback.textContent).toBe("A");
    });
  });

  it("renders logout button in dropdown", async () => {
    const mockSignOut = vi.fn().mockResolvedValue(undefined);
    setAuthState({
      user: {
        id: "user-1",
        email: "ali@school.my",
      },
      profile: { name: "Ali bin Abu", role: "guru" },
      loading: false,
      signOut: mockSignOut,
    });

    render(<Topbar />);

    await waitFor(() => {
      expect(screen.getByText("Log Keluar")).toBeInTheDocument();
    });
  });

  it("renders menu toggle button when onMenuToggle is provided", () => {
    setAuthState({
      user: null,
      profile: null,
      loading: false,
    });

    render(
      <Topbar onMenuToggle={() => {}} />
    );

    const menuButton = screen.getByLabelText("Toggle menu");
    expect(menuButton).toBeInTheDocument();
  });

  it("triggers onMenuToggle callback when menu button is clicked", () => {
    const onMenuToggle = vi.fn();
    setAuthState({
      user: null,
      profile: null,
      loading: false,
    });

    render(<Topbar onMenuToggle={onMenuToggle} />);

    const menuButton = screen.getByLabelText("Toggle menu");
    fireEvent.click(menuButton);
    expect(onMenuToggle).toHaveBeenCalledTimes(1);
  });
});

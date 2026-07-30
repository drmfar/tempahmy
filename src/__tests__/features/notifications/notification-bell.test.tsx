import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NotificationBell } from "@/components/features/notifications/notification-bell";

// Mock TanStack Query (not used directly but imported by hooks)
vi.mock("@/hooks/use-notifications", () => ({
  useNotifications: vi.fn(),
  useUnreadCount: vi.fn(),
}));

// Mock server actions
vi.mock("@/services/notifications", () => ({
  getMyNotifications: vi.fn(),
  getUnreadCount: vi.fn(),
  markAsRead: vi.fn().mockResolvedValue(true),
  markAllAsRead: vi.fn().mockResolvedValue(true),
  createNotification: vi.fn(),
}));

// Mock UI components
vi.mock("@/components/ui/popover", () => ({
  Popover: ({
    children,
    open,
  }: {
    children: React.ReactNode;
    open?: boolean;
  }) => (
    <div data-testid="popover-root" data-open={open}>
      {children}
    </div>
  ),
  PopoverTrigger: ({
    render: RenderEl,
    children,
  }: {
    render?: React.ReactElement;
    children?: React.ReactNode;
    "aria-label"?: string;
  }) => <div data-testid="popover-trigger">{RenderEl ?? children}</div>,
}));

vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    ...props
  }: Record<string, unknown> & { children?: React.ReactNode }) => (
    <button {...props}>{children as React.ReactNode}</button>
  ),
}));

vi.mock("@/components/ui/badge", () => ({
  Badge: ({
    children,
    variant,
    className,
  }: {
    children?: React.ReactNode;
    variant?: string;
    className?: string;
  }) => (
    <span data-testid="badge" data-variant={variant} className={className}>
      {children}
    </span>
  ),
}));

vi.mock(
  "@/components/features/notifications/notification-panel",
  () => ({
    NotificationPanel: () => (
      <div data-testid="notification-panel">Notification Panel</div>
    ),
  })
);

import { useNotifications, useUnreadCount } from "@/hooks/use-notifications";
import { markAsRead } from "@/services/notifications";

function setNotificationState(unreadCount: number, loading = false) {
  const mockNotifications = Array.from({ length: unreadCount + 3 }, (_, i) => ({
    id: `notif-${i}`,
    user_id: "user-1",
    message: `Notifikasi ${i + 1}`,
    read: i >= unreadCount,
    created_at: new Date().toISOString(),
  }));

  vi.mocked(useNotifications).mockReturnValue({
    notifications: mockNotifications,
    loading,
    refresh: vi.fn(),
  });

  vi.mocked(useUnreadCount).mockReturnValue({
    unreadCount,
    loading,
    refresh: vi.fn(),
  });
}

describe("NotificationBell", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the bell icon", () => {
    setNotificationState(0);
    render(<NotificationBell userId="user-1" />);

    const bell = document.querySelector("svg");
    expect(bell).toBeInTheDocument();
  });

  it("shows unread badge when there are unread notifications", () => {
    setNotificationState(3);
    render(<NotificationBell userId="user-1" />);

    const badge = screen.getByTestId("badge");
    expect(badge).toBeInTheDocument();
    expect(badge.textContent).toBe("3");
  });

  it("does not show badge when there are no unread notifications", () => {
    setNotificationState(0);
    render(<NotificationBell userId="user-1" />);

    expect(screen.queryByTestId("badge")).not.toBeInTheDocument();
  });

  it("shows 99+ when unread count exceeds 99", () => {
    setNotificationState(150);
    render(<NotificationBell userId="user-1" />);

    const badge = screen.getByTestId("badge");
    expect(badge.textContent).toBe("99+");
  });

  it("does not render badge when loading", () => {
    setNotificationState(5, true);
    render(<NotificationBell userId="user-1" />);

    expect(screen.queryByTestId("badge")).not.toBeInTheDocument();
  });

  it("has aria-label for accessibility", () => {
    setNotificationState(0);
    render(<NotificationBell userId="user-1" />);

    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("aria-label", "Notifikasi");
  });
});

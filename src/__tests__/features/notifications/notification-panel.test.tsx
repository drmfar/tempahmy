import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NotificationPanel } from "@/components/features/notifications/notification-panel";
import type { Notification } from "@/types/database";

// Mock UI components
vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    onClick,
    ...props
  }: Record<string, unknown> & { children?: React.ReactNode; onClick?: () => void }) => (
    <button onClick={onClick} {...props}>
      {children as React.ReactNode}
    </button>
  ),
}));

vi.mock("@/components/ui/badge", () => ({
  Badge: ({
    children,
    variant,
  }: {
    children?: React.ReactNode;
    variant?: string;
  }) => (
    <span data-testid="badge" data-variant={variant}>
      {children}
    </span>
  ),
}));

vi.mock("@/components/ui/popover", () => ({
  PopoverContent: ({
    children,
    className,
    ...props
  }: {
    children?: React.ReactNode;
    className?: string;
    [key: string]: unknown;
  }) => (
    <div data-testid="popover-content" className={className} {...props}>
      {children}
    </div>
  ),
  PopoverHeader: ({
    children,
    className,
  }: {
    children?: React.ReactNode;
    className?: string;
  }) => (
    <div data-testid="popover-header" className={className}>
      {children}
    </div>
  ),
  PopoverTitle: ({ children }: { children?: React.ReactNode }) => (
    <h3 data-testid="popover-title">{children}</h3>
  ),
}));

function createMockNotifications(
  count: number,
  unreadCount: number
): Notification[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `notif-${i + 1}`,
    user_id: "user-1",
    message: `Notifikasi ${i + 1}`,
    read: i >= unreadCount,
    created_at: new Date(Date.now() - (count - i) * 60000).toISOString(),
  }));
}

describe("NotificationPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows empty state when there are no notifications", () => {
    const onMarkAsRead = vi.fn();
    const onMarkAllAsRead = vi.fn();

    render(
      <NotificationPanel
        notifications={[]}
        onMarkAsRead={onMarkAsRead}
        onMarkAllAsRead={onMarkAllAsRead}
      />
    );

    expect(screen.getByText("Tiada notifikasi")).toBeInTheDocument();
  });

  it("renders the title 'Notifikasi'", () => {
    const notifications = createMockNotifications(5, 2);

    render(
      <NotificationPanel
        notifications={notifications}
        onMarkAsRead={vi.fn()}
        onMarkAllAsRead={vi.fn()}
      />
    );

    expect(screen.getByTestId("popover-title")).toHaveTextContent(
      "Notifikasi"
    );
  });

  it("renders notification messages", () => {
    const notifications = createMockNotifications(3, 0);

    render(
      <NotificationPanel
        notifications={notifications}
        onMarkAsRead={vi.fn()}
        onMarkAllAsRead={vi.fn()}
      />
    );

    expect(screen.getByText("Notifikasi 1")).toBeInTheDocument();
    expect(screen.getByText("Notifikasi 2")).toBeInTheDocument();
    expect(screen.getByText("Notifikasi 3")).toBeInTheDocument();
  });

  it("shows 'Baharu' badge for unread notifications", () => {
    const notifications = createMockNotifications(3, 2);

    render(
      <NotificationPanel
        notifications={notifications}
        onMarkAsRead={vi.fn()}
        onMarkAllAsRead={vi.fn()}
      />
    );

    const badges = screen.getAllByTestId("badge");
    expect(badges).toHaveLength(2);
    badges.forEach((badge) => {
      expect(badge).toHaveTextContent("Baharu");
    });
  });

  it("shows 'Tandakan Semua Dibaca' button when there are unread notifications", () => {
    const notifications = createMockNotifications(3, 2);

    render(
      <NotificationPanel
        notifications={notifications}
        onMarkAsRead={vi.fn()}
        onMarkAllAsRead={vi.fn()}
      />
    );

    expect(
      screen.getByText("Tandakan Semua Dibaca")
    ).toBeInTheDocument();
  });

  it("hides 'Tandakan Semua Dibaca' when all notifications are read", () => {
    const notifications = createMockNotifications(3, 0);

    render(
      <NotificationPanel
        notifications={notifications}
        onMarkAsRead={vi.fn()}
        onMarkAllAsRead={vi.fn()}
      />
    );

    expect(
      screen.queryByText("Tandakan Semua Dibaca")
    ).not.toBeInTheDocument();
  });

  it("calls onMarkAsRead when a notification is clicked", async () => {
    const onMarkAsRead = vi.fn().mockResolvedValue(undefined);
    const notifications = createMockNotifications(3, 2);

    render(
      <NotificationPanel
        notifications={notifications}
        onMarkAsRead={onMarkAsRead}
        onMarkAllAsRead={vi.fn()}
      />
    );

    const firstNotification = screen.getByText("Notifikasi 1");
    await userEvent.click(firstNotification);

    expect(onMarkAsRead).toHaveBeenCalledWith("notif-1");
  });

  it("calls onMarkAllAsRead when button is clicked", async () => {
    const onMarkAllAsRead = vi.fn().mockResolvedValue(undefined);
    const notifications = createMockNotifications(3, 2);

    render(
      <NotificationPanel
        notifications={notifications}
        onMarkAsRead={vi.fn()}
        onMarkAllAsRead={onMarkAllAsRead}
      />
    );

    const markAllButton = screen.getByText("Tandakan Semua Dibaca");
    await userEvent.click(markAllButton);

    expect(onMarkAllAsRead).toHaveBeenCalledTimes(1);
  });

  it("shows relative time for notifications", () => {
    const now = new Date();
    const recentNotif: Notification = {
      id: "n1",
      user_id: "user-1",
      message: "Recent notification",
      read: false,
      created_at: new Date(now.getTime() - 30 * 1000).toISOString(),
    };

    render(
      <NotificationPanel
        notifications={[recentNotif]}
        onMarkAsRead={vi.fn()}
        onMarkAllAsRead={vi.fn()}
      />
    );

    expect(screen.getByText("Baru sahaja")).toBeInTheDocument();
  });
});

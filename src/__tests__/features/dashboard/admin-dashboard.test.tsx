import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { AdminDashboard } from "@/components/features/dashboard/admin-dashboard";
import type { Profile } from "@/types/database";
import type { DashboardStats, RoomUsageItem, RecentActivityItem } from "@/services/dashboard";

// Mock next/navigation (used by stat-cards link)
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

const mockProfile: Profile = {
  id: "user-1",
  email: "admin@sekolah.edu.my",
  name: "Cikgu Amin",
  role: "admin",
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
};

const mockStats: DashboardStats = {
  totalRooms: 12,
  todayReservations: 5,
  pendingCount: 3,
};

const mockRoomUsage: RoomUsageItem[] = [
  { roomName: "Makmal Komputer", count: 15 },
  { roomName: "Bilik Muzik", count: 8 },
  { roomName: "Bilik Sains", count: 5 },
];

const mockRecentActivity: RecentActivityItem[] = [
  {
    id: "res-1",
    status: "pending",
    userName: "Cikgu Fatimah",
    roomName: "Makmal Komputer",
    created_at: new Date().toISOString(),
  },
  {
    id: "res-2",
    status: "approved",
    userName: "Cikgu Ali",
    roomName: "Bilik Muzik",
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
];

describe("AdminDashboard", () => {
  it("renders the welcome message with admin name", () => {
    render(
      <AdminDashboard
        profile={mockProfile}
        stats={mockStats}
        roomUsage={mockRoomUsage}
        recentActivity={mockRecentActivity}
      />
    );

    expect(screen.getByText("Selamat datang, Cikgu Amin")).toBeInTheDocument();
  });

  it("renders admin role information", () => {
    render(
      <AdminDashboard
        profile={mockProfile}
        stats={mockStats}
        roomUsage={mockRoomUsage}
        recentActivity={mockRecentActivity}
      />
    );

    expect(screen.getByText(/Peranan: Admin/)).toBeInTheDocument();
    expect(screen.getByText(/admin@sekolah\.edu\.my/)).toBeInTheDocument();
  });

  it("renders the stat cards section", () => {
    render(
      <AdminDashboard
        profile={mockProfile}
        stats={mockStats}
        roomUsage={mockRoomUsage}
        recentActivity={mockRecentActivity}
      />
    );

    expect(screen.getByText("Jumlah Bilik")).toBeInTheDocument();
    expect(screen.getByText("Tempahan Hari Ini")).toBeInTheDocument();
    expect(screen.getByText("Menunggu Kelulusan")).toBeInTheDocument();
  });

  it("renders stat card values correctly", () => {
    render(
      <AdminDashboard
        profile={mockProfile}
        stats={mockStats}
        roomUsage={mockRoomUsage}
        recentActivity={mockRecentActivity}
      />
    );

    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("renders the room usage chart", () => {
    render(
      <AdminDashboard
        profile={mockProfile}
        stats={mockStats}
        roomUsage={mockRoomUsage}
        recentActivity={mockRecentActivity}
      />
    );

    expect(screen.getByText("Penggunaan Bilik")).toBeInTheDocument();
    expect(screen.getByText("Jumlah tempahan bagi 30 hari terakhir")).toBeInTheDocument();
  });

  it("renders the recent activity list", () => {
    render(
      <AdminDashboard
        profile={mockProfile}
        stats={mockStats}
        roomUsage={mockRoomUsage}
        recentActivity={mockRecentActivity}
      />
    );

    expect(screen.getByText("Aktiviti Terkini")).toBeInTheDocument();
  });

  it("renders activity user names and room names", () => {
    render(
      <AdminDashboard
        profile={mockProfile}
        stats={mockStats}
        roomUsage={mockRoomUsage}
        recentActivity={mockRecentActivity}
      />
    );

    expect(screen.getByText("Cikgu Fatimah")).toBeInTheDocument();
    expect(screen.getByText("Cikgu Ali")).toBeInTheDocument();
    expect(screen.getByText("Makmal Komputer")).toBeInTheDocument();
    expect(screen.getByText("Bilik Muzik")).toBeInTheDocument();
  });

  it("has a link to pending reservations from the Menunggu Kelulusan card", () => {
    render(
      <AdminDashboard
        profile={mockProfile}
        stats={mockStats}
        roomUsage={mockRoomUsage}
        recentActivity={mockRecentActivity}
      />
    );

    const link = screen.getByText("Menunggu Kelulusan")
      .closest("a");
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", "/reservations?status=pending");
  });
});

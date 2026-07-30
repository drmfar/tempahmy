import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { computeAvailabilitySlots } from "@/services/rooms-client";
import { RoomAvailability } from "@/components/features/rooms/room-availability";
import type { Room } from "@/types/database";

// Mock fetchReservationsClient
const mockFetchReservations = vi.fn();

vi.mock("@/services/rooms-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/rooms-client")>();
  return {
    ...actual,
    fetchReservationsClient: (...args: unknown[]) => mockFetchReservations(...args),
  };
});

const mockRoom: Room = {
  id: "room-1",
  name: "Makmal Komputer",
  image: null,
  location: "Blok A",
  capacity: 30,
  facilities: [],
  status: "active",
  notes: null,
  operating_hours: {
    start: "08:00",
    end: "12:00",
  },
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
};

const today = new Date().toISOString().split("T")[0]!;

beforeEach(() => {
  vi.clearAllMocks();
});

describe("RoomAvailability", () => {
  it("renders the date picker and date display", async () => {
    mockFetchReservations.mockResolvedValue([]);

    render(<RoomAvailability room={mockRoom} />);

    // Should show "Pilih Tarikh" button
    await waitFor(() => {
      expect(screen.getByText("Pilih Tarikh")).toBeInTheDocument();
    });
  });

  it("shows slots when reservations are empty", async () => {
    mockFetchReservations.mockResolvedValue([]);

    render(<RoomAvailability room={mockRoom} />);

    await waitFor(() => {
      // Expect slots to be rendered (08:00-12:00 = 4 hours = 8 half-hour slots)
      expect(screen.getByText("08:00")).toBeInTheDocument();
    });
  });

  it("shows booking details when there are reservations", async () => {
    const mockReservation = {
      id: "res-1",
      user_id: "user-1",
      room_id: "room-1",
      date: today,
      start_time: "09:00",
      end_time: "10:00",
      class: null,
      subject: null,
      purpose: "Kelas Sains",
      status: "approved" as const,
      rejection_reason: null,
      created_at: "2025-01-01T00:00:00Z",
      updated_at: "2025-01-01T00:00:00Z",
    };

    mockFetchReservations.mockResolvedValue([mockReservation]);

    render(<RoomAvailability room={mockRoom} />);

    await waitFor(() => {
      // "Kelas Sains" appears in each 30-min slot within the reservation (2 slots)
      const elements = screen.getAllByText("Kelas Sains");
      expect(elements.length).toBeGreaterThanOrEqual(2);
    });
  });

  it("shows summary with free/booked/pending counts", async () => {
    const mockReservation = {
      id: "res-1",
      user_id: "user-1",
      room_id: "room-1",
      date: today,
      start_time: "09:00",
      end_time: "10:00",
      class: null,
      subject: null,
      purpose: "Ujian",
      status: "approved" as const,
      rejection_reason: null,
      created_at: "2025-01-01T00:00:00Z",
      updated_at: "2025-01-01T00:00:00Z",
    };

    mockFetchReservations.mockResolvedValue([mockReservation]);

    render(<RoomAvailability room={mockRoom} />);

    await waitFor(() => {
      // Summary indicators should appear
      expect(screen.getByText(/slot bebas/)).toBeInTheDocument();
      expect(screen.getByText(/ditempah/)).toBeInTheDocument();
    });
  });

  it("shows Ditempah badge on booked slots", async () => {
    const mockReservation = {
      id: "res-1",
      user_id: "user-1",
      room_id: "room-1",
      date: today,
      start_time: "08:00",
      end_time: "12:00",
      class: null,
      subject: null,
      purpose: "Kelas Penuh",
      status: "approved" as const,
      rejection_reason: null,
      created_at: "2025-01-01T00:00:00Z",
      updated_at: "2025-01-01T00:00:00Z",
    };

    mockFetchReservations.mockResolvedValue([mockReservation]);

    render(<RoomAvailability room={mockRoom} />);

    await waitFor(() => {
      const badges = screen.getAllByText("Ditempah");
      expect(badges.length).toBeGreaterThan(0);
    });
  });

  it("shows Menunggu badge on pending slots", async () => {
    const mockPendingReservation = {
      id: "res-2",
      user_id: "user-1",
      room_id: "room-1",
      date: today,
      start_time: "08:00",
      end_time: "12:00",
      class: null,
      subject: null,
      purpose: "Mesyuarat",
      status: "pending" as const,
      rejection_reason: null,
      created_at: "2025-01-01T00:00:00Z",
      updated_at: "2025-01-01T00:00:00Z",
    };

    mockFetchReservations.mockResolvedValue([mockPendingReservation]);

    render(<RoomAvailability room={mockRoom} />);

    await waitFor(() => {
      const badges = screen.getAllByText("Menunggu");
      expect(badges.length).toBeGreaterThan(0);
    });
  });
});

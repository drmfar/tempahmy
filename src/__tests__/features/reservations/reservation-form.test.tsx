import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ReservationForm } from "@/components/features/reservations/reservation-form";
import { reservationFormSchema } from "@/services/reservations";
import type { Room } from "@/types/database";

// ─── Mocks ────────────────────────────────────────────────────────────

const mockFetchReservationsClient = vi.fn();

vi.mock("@/services/rooms-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/rooms-client")>();
  return {
    ...actual,
    fetchReservationsClient: (...args: unknown[]) =>
      mockFetchReservationsClient(...args),
  };
});

vi.mock("@/services/reservations", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/reservations")>();
  return {
    ...actual,
    createReservation: vi.fn(),
  };
});

const mockCreateReservation = vi.mocked(
  (await import("@/services/reservations")).createReservation
);

// ─── Test Data ─────────────────────────────────────────────────────────

const mockRooms: Room[] = [
  {
    id: "room-1",
    name: "Makmal Komputer",
    image: null,
    location: "Blok A",
    capacity: 30,
    facilities: ["Komputer"],
    status: "active",
    notes: null,
    operating_hours: { start: "08:00", end: "17:00" },
    created_at: "2025-01-01T00:00:00Z",
    updated_at: "2025-01-01T00:00:00Z",
  },
  {
    id: "room-2",
    name: "Bilik Muzik",
    image: null,
    location: "Blok B",
    capacity: 20,
    facilities: ["Piano"],
    status: "active",
    notes: null,
    operating_hours: { start: "08:00", end: "16:00" },
    created_at: "2025-01-01T00:00:00Z",
    updated_at: "2025-01-01T00:00:00Z",
  },
];

const today = new Date().toISOString().split("T")[0]!;

beforeEach(() => {
  vi.clearAllMocks();
  mockFetchReservationsClient.mockResolvedValue([]);
});

// ─── Schema Tests ──────────────────────────────────────────────────────

describe("reservationFormSchema", () => {
  it("accepts valid reservation data", () => {
    const valid = {
      room_id: "room-1",
      date: "2025-06-15",
      start_time: "09:00",
      end_time: "10:00",
      class: "5 Amanah",
      subject: "Matematik",
      purpose: "Kelas tambahan",
    };

    const result = reservationFormSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it("accepts minimal valid data (only required fields)", () => {
    const minimal = {
      room_id: "room-1",
      date: "2025-06-15",
      start_time: "09:00",
      end_time: "10:00",
    };

    const result = reservationFormSchema.safeParse(minimal);
    expect(result.success).toBe(true);
  });

  it("rejects empty room_id", () => {
    const invalid = {
      room_id: "",
      date: "2025-06-15",
      start_time: "09:00",
      end_time: "10:00",
    };

    const result = reservationFormSchema.safeParse(invalid);
    expect(result.success).toBe(false);
    if (!result.success) {
      const roomError = result.error.issues.find(
        (i) => i.path[0] === "room_id"
      );
      expect(roomError).toBeDefined();
    }
  });

  it("rejects empty date", () => {
    const invalid = {
      room_id: "room-1",
      date: "",
      start_time: "09:00",
      end_time: "10:00",
    };

    const result = reservationFormSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it("rejects empty start_time", () => {
    const invalid = {
      room_id: "room-1",
      date: "2025-06-15",
      start_time: "",
      end_time: "10:00",
    };

    const result = reservationFormSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it("rejects empty end_time", () => {
    const invalid = {
      room_id: "room-1",
      date: "2025-06-15",
      start_time: "09:00",
      end_time: "",
    };

    const result = reservationFormSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it("rejects when end_time equals start_time", () => {
    const invalid = {
      room_id: "room-1",
      date: "2025-06-15",
      start_time: "09:00",
      end_time: "09:00",
    };

    const result = reservationFormSchema.safeParse(invalid);
    expect(result.success).toBe(false);
    if (!result.success) {
      // Should have refined error on end_time
      const endError = result.error.issues.find(
        (i) => i.path[0] === "end_time"
      );
      expect(endError).toBeDefined();
      expect(endError?.message).toContain("Masa tamat mesti selepas masa mula");
    }
  });

  it("rejects when end_time is before start_time", () => {
    const invalid = {
      room_id: "room-1",
      date: "2025-06-15",
      start_time: "10:00",
      end_time: "09:00",
    };

    const result = reservationFormSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it("accepts optional fields as empty strings", () => {
    const data = {
      room_id: "room-1",
      date: "2025-06-15",
      start_time: "09:00",
      end_time: "10:00",
      class: "",
      subject: "",
      purpose: "",
    };

    const result = reservationFormSchema.safeParse(data);
    expect(result.success).toBe(true);
  });
});

// ─── Component Tests ───────────────────────────────────────────────────

describe("ReservationForm", () => {
  it("renders all form fields", () => {
    render(<ReservationForm rooms={mockRooms} />);

    // Room select
    expect(screen.getByText("Bilik")).toBeInTheDocument();
    // Date input
    expect(screen.getByLabelText(/Tarikh/i)).toBeInTheDocument();
    // Time inputs
    expect(screen.getByLabelText(/Masa Mula/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Masa Tamat/i)).toBeInTheDocument();
    // Optional fields
    expect(screen.getByLabelText(/Kelas/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Mata Pelajaran/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Tujuan/i)).toBeInTheDocument();
    // Submit button
    expect(
      screen.getByRole("button", { name: /Buat Tempahan/i })
    ).toBeInTheDocument();
  });

  it("shows operating hours for pre-selected room", () => {
    // When a room is pre-selected, operating hours should display automatically
    render(
      <ReservationForm rooms={mockRooms} preSelectedRoomId="room-1" />
    );

    // Operating hours for the pre-selected room should be shown
    expect(screen.getByText(/Waktu Operasi/i)).toBeInTheDocument();
    expect(screen.getByText(/08:00 - 17:00/)).toBeInTheDocument();
  });

  it("pre-selects room when preSelectedRoomId provided", () => {
    render(
      <ReservationForm rooms={mockRooms} preSelectedRoomId="room-1" />
    );

    // Room should be pre-selected — the base-ui Select shows the value
    // (room ID) in the trigger when the popup is closed
    const roomTrigger = screen.getByRole("combobox", { name: /Bilik/i });
    expect(roomTrigger).toHaveTextContent("room-1");
    // Operating hours should be shown since room-1 is selected
    expect(screen.getByText(/08:00 - 17:00/)).toBeInTheDocument();
  });

  it("shows validation errors for missing required fields on submit", async () => {
    const user = userEvent.setup();
    render(<ReservationForm rooms={mockRooms} />);

    // Submit without filling anything
    const submitButton = screen.getByRole("button", {
      name: /Buat Tempahan/i,
    });
    await user.click(submitButton);

    // Should show validation errors
    await waitFor(() => {
      expect(screen.getByText("Bilik diperlukan")).toBeInTheDocument();
    });
  });

  it("shows conflict alert when a conflict is detected", async () => {
    const user = userEvent.setup();

    // Mock existing reservations that will cause a conflict
    mockFetchReservationsClient.mockResolvedValue([
      {
        id: "existing-1",
        user_id: "user-1",
        room_id: "room-1",
        date: today,
        start_time: "09:00",
        end_time: "10:00",
        class: null,
        subject: null,
        purpose: "Existing",
        status: "approved",
        rejection_reason: null,
        created_at: "2025-01-01T00:00:00Z",
        updated_at: "2025-01-01T00:00:00Z",
      },
    ]);

    render(
      <ReservationForm rooms={mockRooms} preSelectedRoomId="room-1" />
    );

    // Fill in date
    const dateInput = screen.getByLabelText(/Tarikh/i);
    await user.clear(dateInput);
    await user.type(dateInput, today);

    // Fill in start time (overlapping with existing)
    const startTimeInput = screen.getByLabelText(/Masa Mula/i);
    await user.clear(startTimeInput);
    await user.type(startTimeInput, "09:30");

    // Fill in end time
    const endTimeInput = screen.getByLabelText(/Masa Tamat/i);
    await user.clear(endTimeInput);
    await user.type(endTimeInput, "10:30");

    // Wait for conflict check debounce
    await waitFor(
      () => {
        expect(screen.getByText(/Konflik/i)).toBeInTheDocument();
      },
      { timeout: 2000 }
    );

    // Submit button should be disabled during conflict
    const submitButton = screen.getByRole("button", {
      name: /Buat Tempahan/i,
    });
    expect(submitButton).toBeDisabled();
  });

  it("submits successfully when no conflict", async () => {
    const user = userEvent.setup();

    mockCreateReservation.mockResolvedValue({
      success: true,
      reservation: {
        id: "new-res-1",
        user_id: "user-1",
        room_id: "room-1",
        date: today,
        start_time: "09:00",
        end_time: "10:00",
        class: null,
        subject: null,
        purpose: null,
        status: "pending",
        rejection_reason: null,
        created_at: "2025-01-01T00:00:00Z",
        updated_at: "2025-01-01T00:00:00Z",
      },
    });

    const onSuccess = vi.fn();
    render(
      <ReservationForm
        rooms={mockRooms}
        preSelectedRoomId="room-1"
        onSuccess={onSuccess}
      />
    );

    // Fill in date
    const dateInput = screen.getByLabelText(/Tarikh/i);
    await user.clear(dateInput);
    await user.type(dateInput, today);

    // Fill in start time (non-conflicting)
    const startTimeInput = screen.getByLabelText(/Masa Mula/i);
    await user.clear(startTimeInput);
    await user.type(startTimeInput, "14:00");

    // Fill in end time
    const endTimeInput = screen.getByLabelText(/Masa Tamat/i);
    await user.clear(endTimeInput);
    await user.type(endTimeInput, "15:00");

    // Wait for conflict check to complete
    await waitFor(
      () => {
        const submitButton = screen.getByRole("button", {
          name: /Buat Tempahan/i,
        });
        expect(submitButton).not.toBeDisabled();
      },
      { timeout: 2000 }
    );

    // Submit the form
    const submitButton = screen.getByRole("button", {
      name: /Buat Tempahan/i,
    });
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockCreateReservation).toHaveBeenCalled();
      expect(onSuccess).toHaveBeenCalled();
    });
  });

  it("disables submit button when conflict is active", async () => {
    const user = userEvent.setup();

    // Mock existing reservation that causes conflict
    mockFetchReservationsClient.mockResolvedValue([
      {
        id: "existing-1",
        user_id: "user-1",
        room_id: "room-1",
        date: today,
        start_time: "13:00",
        end_time: "15:00",
        class: null,
        subject: null,
        purpose: "Existing",
        status: "approved",
        rejection_reason: null,
        created_at: "2025-01-01T00:00:00Z",
        updated_at: "2025-01-01T00:00:00Z",
      },
    ]);

    render(
      <ReservationForm rooms={mockRooms} preSelectedRoomId="room-1" />
    );

    // Fill in date
    const dateInput = screen.getByLabelText(/Tarikh/i);
    await user.clear(dateInput);
    await user.type(dateInput, today);

    // Fill in times that overlap
    const startTimeInput = screen.getByLabelText(/Masa Mula/i);
    await user.clear(startTimeInput);
    await user.type(startTimeInput, "14:00");

    const endTimeInput = screen.getByLabelText(/Masa Tamat/i);
    await user.clear(endTimeInput);
    await user.type(endTimeInput, "15:30");

    // Wait for conflict detection
    await waitFor(
      () => {
        const submitButton = screen.getByRole("button", {
          name: /Buat Tempahan/i,
        });
        expect(submitButton).toBeDisabled();
      },
      { timeout: 2000 }
    );
  });
});

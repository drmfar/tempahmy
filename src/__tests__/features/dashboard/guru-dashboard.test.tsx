import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { GuruDashboard } from "@/components/features/dashboard/guru-dashboard";
import type { Profile, Reservation } from "@/types/database";

// ─── Mock next/navigation ────────────────────────────────────────────

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

// ─── Helpers ─────────────────────────────────────────────────────────

/** Returns YYYY-MM-DD for a given number of days from today */
function dateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0]!;
}

const todayStr = dateOffset(0);
const tomorrowStr = dateOffset(1);
const yesterdayStr = dateOffset(-1);
const fiveDaysLater = dateOffset(5);
const weekAgo = dateOffset(-7);

function makeProfile(overrides?: Partial<Profile>): Profile {
  return {
    id: "user-1",
    email: "guru@school.my",
    name: "Ali bin Abu",
    role: "guru",
    created_at: "2025-01-01",
    updated_at: "2025-01-01",
    ...overrides,
  };
}

function makeReservation(
  overrides?: Partial<Reservation>
): Reservation {
  return {
    id: "res-1",
    user_id: "user-1",
    room_id: "room-1",
    date: todayStr,
    start_time: "10:00",
    end_time: "11:00",
    class: "5A",
    subject: "Matematik",
    purpose: "Kelas tambahan",
    status: "pending",
    rejection_reason: null,
    created_at: "2026-07-29T08:00:00Z",
    updated_at: "2026-07-29T08:00:00Z",
    rooms: { name: "Bilik Komputer" } as unknown as Reservation["rooms"],
    ...overrides,
  };
}

// ─── Tests ───────────────────────────────────────────────────────────

describe("GuruDashboard", () => {
  it("renders welcome message with user name", () => {
    const profile = makeProfile();

    render(
      <GuruDashboard profile={profile} reservations={[]} />
    );

    expect(screen.getByText("Papan Pemuka")).toBeInTheDocument();
    expect(
      screen.getByText("Selamat datang, Ali bin Abu")
    ).toBeInTheDocument();
  });

  it("renders the Buat Tempahan button", () => {
    const profile = makeProfile();

    render(
      <GuruDashboard profile={profile} reservations={[]} />
    );

    const button = screen.getByTestId("buat-tempahan-btn");
    expect(button).toBeInTheDocument();
    expect(button).toHaveTextContent("Buat Tempahan");
  });

  it("shows 'Tiada tempahan aktif' when there are no reservations", () => {
    const profile = makeProfile();

    render(
      <GuruDashboard profile={profile} reservations={[]} />
    );

    expect(
      screen.getByText("Tiada tempahan aktif")
    ).toBeInTheDocument();
  });

  it("shows count summary for pending and approved", () => {
    const profile = makeProfile();
    const reservations: Reservation[] = [
      makeReservation({ id: "1", status: "pending" }),
      makeReservation({ id: "2", status: "pending" }),
      makeReservation({ id: "3", status: "approved" }),
    ];

    render(
      <GuruDashboard profile={profile} reservations={reservations} />
    );

    expect(screen.getByText("Ringkasan:")).toBeInTheDocument();
    expect(
      screen.getByText("2 menunggu, 1 diluluskan")
    ).toBeInTheDocument();
  });

  it("renders the reservation summary section", () => {
    const profile = makeProfile();

    render(
      <GuruDashboard profile={profile} reservations={[]} />
    );

    expect(screen.getByText("Ringkasan Status")).toBeInTheDocument();
    expect(screen.getByTestId("reservation-summary")).toBeInTheDocument();
  });

  it("renders today's reservations section", () => {
    const profile = makeProfile();

    render(
      <GuruDashboard profile={profile} reservations={[]} />
    );

    expect(screen.getByTestId("today-reservations")).toBeInTheDocument();
    expect(screen.getByText("Tempahan Hari Ini")).toBeInTheDocument();
  });

  it("renders upcoming reservations section", () => {
    const profile = makeProfile();

    render(
      <GuruDashboard profile={profile} reservations={[]} />
    );

    expect(screen.getByTestId("upcoming-reservations")).toBeInTheDocument();
    expect(
      screen.getByText("Tempahan Akan Datang")
    ).toBeInTheDocument();
  });

  it("shows today reservations correctly", () => {
    const profile = makeProfile();
    // Use today's date with late end time so it's still active
    const reservations: Reservation[] = [
      makeReservation({
        id: "1",
        date: todayStr,
        start_time: "23:00",
        end_time: "23:30",
        status: "approved",
        rooms: { name: "Bilik Muzik" } as unknown as Reservation["rooms"],
      }),
    ];

    render(
      <GuruDashboard profile={profile} reservations={reservations} />
    );

    // Should appear in today's section
    const todaySection = screen.getByTestId("today-reservations");
    expect(todaySection).toHaveTextContent("Bilik Muzik");
    expect(todaySection).toHaveTextContent("23:00 - 23:30");
    expect(todaySection).toHaveTextContent("Diluluskan");
  });

  it("shows upcoming reservations correctly and excludes past", () => {
    const profile = makeProfile();
    const reservations: Reservation[] = [
      makeReservation({
        id: "1",
        date: fiveDaysLater,
        start_time: "09:00",
        end_time: "10:00",
        status: "pending",
        rooms: { name: "Dewan Besar" } as unknown as Reservation["rooms"],
      }),
      // This reservation is in the past — should be excluded
      makeReservation({
        id: "2",
        date: yesterdayStr,
        start_time: "08:00",
        end_time: "09:00",
        status: "completed",
        rooms: { name: "Bilik Lama" } as unknown as Reservation["rooms"],
      }),
    ];

    render(
      <GuruDashboard profile={profile} reservations={reservations} />
    );

    // Upcoming section should show the future reservation
    const upcomingSection = screen.getByTestId("upcoming-reservations");
    expect(upcomingSection).toHaveTextContent("Dewan Besar");
    expect(upcomingSection).toHaveTextContent("Menunggu");

    // The past reservation should not be in today or upcoming sections
    expect(upcomingSection).not.toHaveTextContent("Bilik Lama");
  });

  it("shows empty states when no today or upcoming reservations", () => {
    const profile = makeProfile();
    // All reservations in the past
    const reservations: Reservation[] = [
      makeReservation({
        id: "1",
        date: weekAgo,
        start_time: "09:00",
        end_time: "10:00",
        status: "completed",
      }),
    ];

    render(
      <GuruDashboard profile={profile} reservations={reservations} />
    );

    expect(screen.getByTestId("today-empty")).toBeInTheDocument();
    expect(screen.getByText("Tiada tempahan hari ini")).toBeInTheDocument();

    expect(screen.getByTestId("upcoming-empty")).toBeInTheDocument();
    expect(
      screen.getByText("Tiada tempahan akan datang")
    ).toBeInTheDocument();
  });

  it("correctly counts reservations by status", () => {
    const profile = makeProfile();
    const reservations: Reservation[] = [
      makeReservation({ id: "1", status: "pending" }),
      makeReservation({ id: "2", status: "pending" }),
      makeReservation({ id: "3", status: "pending" }),
      makeReservation({ id: "4", status: "approved" }),
      makeReservation({ id: "5", status: "approved" }),
      makeReservation({ id: "6", status: "approved" }),
      makeReservation({ id: "7", status: "approved" }),
      makeReservation({ id: "8", status: "approved" }),
      makeReservation({ id: "9", status: "rejected" }),
      makeReservation({ id: "10", status: "cancelled" }),
      makeReservation({ id: "11", status: "cancelled" }),
      makeReservation({ id: "12", status: "completed" }),
      makeReservation({ id: "13", status: "completed" }),
      makeReservation({ id: "14", status: "completed" }),
      makeReservation({ id: "15", status: "completed" }),
      makeReservation({ id: "16", status: "completed" }),
      makeReservation({ id: "17", status: "completed" }),
      makeReservation({ id: "18", status: "completed" }),
    ];

    render(
      <GuruDashboard profile={profile} reservations={reservations} />
    );

    expect(screen.getByText("3 menunggu, 5 diluluskan")).toBeInTheDocument();

    // Verify summary cards show correct counts
    expect(
      screen.getByTestId("summary-card-pending").textContent
    ).toContain("3");
    expect(
      screen.getByTestId("summary-card-approved").textContent
    ).toContain("5");
    expect(
      screen.getByTestId("summary-card-rejected").textContent
    ).toContain("1");
    expect(
      screen.getByTestId("summary-card-cancelled").textContent
    ).toContain("2");
    expect(
      screen.getByTestId("summary-card-completed").textContent
    ).toContain("7");
  });
});

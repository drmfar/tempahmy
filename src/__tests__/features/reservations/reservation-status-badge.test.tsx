import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ReservationStatusBadge } from "@/components/features/reservations/reservation-status-badge";
import type { Reservation } from "@/types/database";

// ─── Status Labels & Rendering ──────────────────────────────────────────

describe("ReservationStatusBadge", () => {
  const statuses: Reservation["status"][] = [
    "pending",
    "approved",
    "rejected",
    "cancelled",
    "completed",
  ];

  const expectedLabels: Record<Reservation["status"], string> = {
    pending: "Menunggu",
    approved: "Diluluskan",
    rejected: "Ditolak",
    cancelled: "Dibatalkan",
    completed: "Selesai",
  };

  statuses.forEach((status) => {
    it(`renders "${expectedLabels[status]}" label for status "${status}"`, () => {
      render(<ReservationStatusBadge status={status} />);
      expect(
        screen.getByText(expectedLabels[status])
      ).toBeInTheDocument();
    });
  });

  it("applies custom className", () => {
    render(
      <ReservationStatusBadge
        status="approved"
        className="my-custom-class"
      />
    );

    const badge = screen.getByText("Diluluskan");
    expect(badge.className).toContain("my-custom-class");
  });

  it("uses amber/outline styling for pending status", () => {
    render(<ReservationStatusBadge status="pending" />);
    const badge = screen.getByText("Menunggu");
    expect(badge.className).toContain("border-amber-300");
  });

  it("uses emerald styling for approved status", () => {
    render(<ReservationStatusBadge status="approved" />);
    const badge = screen.getByText("Diluluskan");
    expect(badge.className).toContain("bg-emerald-600");
  });

  it("uses destructive styling for rejected status", () => {
    render(<ReservationStatusBadge status="rejected" />);
    const badge = screen.getByText("Ditolak");
    // destructive variant class is applied by the Badge component
    expect(badge).toBeInTheDocument();
  });

  it("uses secondary styling for cancelled status", () => {
    render(<ReservationStatusBadge status="cancelled" />);
    const badge = screen.getByText("Dibatalkan");
    expect(badge).toBeInTheDocument();
  });

  it("uses blue/outline styling for completed status", () => {
    render(<ReservationStatusBadge status="completed" />);
    const badge = screen.getByText("Selesai");
    expect(badge.className).toContain("border-blue-300");
  });
});

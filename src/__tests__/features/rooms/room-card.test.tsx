import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RoomCard } from "@/components/features/rooms/room-card";
import type { Room } from "@/types/database";

// Mock next/navigation
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: vi.fn(() => ({
    push: mockPush,
  })),
}));

// Mock next/image
vi.mock("next/image", () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean; priority?: boolean }) => {
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    return <img {...props} />;
  },
}));

const baseRoom: Room = {
  id: "room-1",
  name: "Makmal Komputer",
  image: null,
  location: "Blok A, Tingkat 1",
  capacity: 30,
  facilities: ["Projektor", "WiFi"],
  status: "active",
  notes: null,
  operating_hours: {
    start: "08:00",
    end: "17:00",
  },
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("RoomCard", () => {
  it("renders room name", () => {
    render(<RoomCard room={baseRoom} />);
    expect(screen.getByText("Makmal Komputer")).toBeInTheDocument();
  });

  it("renders location when present", () => {
    render(<RoomCard room={baseRoom} />);
    expect(screen.getByText("Blok A, Tingkat 1")).toBeInTheDocument();
  });

  it("renders capacity badge", () => {
    render(<RoomCard room={baseRoom} />);
    expect(screen.getByText(/30/)).toBeInTheDocument();
  });

  it("renders active status badge in Malay", () => {
    render(<RoomCard room={baseRoom} />);
    expect(screen.getByText("Aktif")).toBeInTheDocument();
  });

  it("renders inactive status badge in Malay", () => {
    const inactiveRoom: Room = { ...baseRoom, status: "inactive" };
    render(<RoomCard room={inactiveRoom} />);
    expect(screen.getByText("Tidak Aktif")).toBeInTheDocument();
  });

  it("renders maintenance status badge in Malay", () => {
    const maintenanceRoom: Room = { ...baseRoom, status: "maintenance" };
    render(<RoomCard room={maintenanceRoom} />);
    expect(screen.getByText("Selenggara")).toBeInTheDocument();
  });

  it("renders the initials placeholder when no image", () => {
    render(<RoomCard room={baseRoom} />);
    // Expect "MK" from "Makmal Komputer"
    expect(screen.getByText("MK")).toBeInTheDocument();
  });

  it("renders Lihat Butiran button", () => {
    render(<RoomCard room={baseRoom} />);
    expect(screen.getByText("Lihat Butiran")).toBeInTheDocument();
  });

  it("navigates to room detail on card click", async () => {
    const user = userEvent.setup();
    render(<RoomCard room={baseRoom} />);

    // Click the card itself
    const card = screen.getByText("Makmal Komputer").closest('[data-slot="card"]');
    expect(card).toBeInTheDocument();
    if (card) await user.click(card);

    expect(mockPush).toHaveBeenCalledWith("/rooms/room-1");
  });

  it("navigates via Lihat Butiran button click", async () => {
    const user = userEvent.setup();
    render(<RoomCard room={baseRoom} />);

    const button = screen.getByText("Lihat Butiran");
    await user.click(button);

    expect(mockPush).toHaveBeenCalledWith("/rooms/room-1");
  });

  it("renders without capacity when capacity is null", () => {
    const noCapacityRoom: Room = { ...baseRoom, capacity: null };
    render(<RoomCard room={noCapacityRoom} />);
    expect(screen.queryByText(/Kapasiti/)).not.toBeInTheDocument();
  });

  it("renders without location when location is null", () => {
    const noLocationRoom: Room = { ...baseRoom, location: null };
    render(<RoomCard room={noLocationRoom} />);
    expect(screen.queryByText("Blok A, Tingkat 1")).not.toBeInTheDocument();
  });

  it("renders image when image url is present", () => {
    const withImageRoom: Room = { ...baseRoom, image: "https://example.com/room.jpg" };
    render(<RoomCard room={withImageRoom} />);
    const img = screen.getByAltText("Makmal Komputer");
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("src", "https://example.com/room.jpg");
  });
});

import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { RoomList } from "@/components/features/rooms/room-list";
import type { Room } from "@/types/database";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

// Mock next/image
vi.mock("next/image", () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean }) => {
    return <img {...props} />;
  },
}));

const mockRooms: Room[] = [
  {
    id: "room-1",
    name: "Bilik Muzik",
    image: "https://example.com/muzik.jpg",
    location: "Blok A",
    capacity: 30,
    facilities: ["Projektor"],
    status: "active",
    notes: null,
    operating_hours: { start: "08:00", end: "17:00" },
    created_at: "2025-01-01T00:00:00Z",
    updated_at: "2025-01-01T00:00:00Z",
  },
  {
    id: "room-2",
    name: "Bilik Sains",
    image: null,
    location: null,
    capacity: null,
    facilities: null,
    status: "inactive",
    notes: null,
    operating_hours: { start: "08:00", end: "17:00" },
    created_at: "2025-01-01T00:00:00Z",
    updated_at: "2025-01-01T00:00:00Z",
  },
  {
    id: "room-3",
    name: "Makmal Komputer",
    image: null,
    location: "Blok B",
    capacity: 40,
    facilities: ["Komputer", "AC"],
    status: "maintenance",
    notes: null,
    operating_hours: { start: "08:00", end: "17:00" },
    created_at: "2025-01-01T00:00:00Z",
    updated_at: "2025-01-01T00:00:00Z",
  },
];

describe("RoomList", () => {
  it("renders the empty state when no rooms are provided", () => {
    render(<RoomList initialRooms={[]} />);
    expect(screen.getByText("Tiada bilik dijumpai")).toBeInTheDocument();
  });

  it("renders all room names", () => {
    render(<RoomList initialRooms={mockRooms} />);

    expect(screen.getByText("Bilik Muzik")).toBeInTheDocument();
    expect(screen.getByText("Bilik Sains")).toBeInTheDocument();
    expect(screen.getByText("Makmal Komputer")).toBeInTheDocument();
  });

  it("renders location when present", () => {
    render(<RoomList initialRooms={mockRooms} />);
    expect(screen.getByText("Blok A")).toBeInTheDocument();
    expect(screen.getByText("Blok B")).toBeInTheDocument();
  });

  it("renders capacity values", () => {
    render(<RoomList initialRooms={mockRooms} />);
    expect(screen.getByText(/30/)).toBeInTheDocument();
    expect(screen.getByText(/40/)).toBeInTheDocument();
  });

  it("renders the correct status badges with Malay labels", () => {
    render(<RoomList initialRooms={mockRooms} />);
    expect(screen.getByText("Aktif")).toBeInTheDocument();
    expect(screen.getByText("Tidak Aktif")).toBeInTheDocument();
    expect(screen.getByText("Selenggara")).toBeInTheDocument();
  });

  it("renders room count info", () => {
    render(<RoomList initialRooms={mockRooms} />);
    expect(screen.getByText("3 bilik dijumpai")).toBeInTheDocument();
  });

  it("renders search input", () => {
    render(<RoomList initialRooms={mockRooms} />);
    expect(screen.getByPlaceholderText("Cari bilik...")).toBeInTheDocument();
  });

  it("renders Lihat Butiran buttons for each room", () => {
    render(<RoomList initialRooms={mockRooms} />);
    const buttons = screen.getAllByText("Lihat Butiran");
    expect(buttons).toHaveLength(3);
  });

  it("renders initials placeholder when no image", () => {
    render(<RoomList initialRooms={mockRooms} />);
    // "BS" from "Bilik Sains", "MK" from "Makmal Komputer"
    expect(screen.getByText("BS")).toBeInTheDocument();
    expect(screen.getByText("MK")).toBeInTheDocument();
  });
});

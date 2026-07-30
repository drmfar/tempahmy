"use client";

import { useState, useMemo } from "react";
import { RoomCard } from "@/components/features/rooms/room-card";
import { RoomSearch } from "@/components/features/rooms/room-search";
import { Skeleton } from "@/components/ui/skeleton";
import { DoorOpen } from "lucide-react";
import type { Room } from "@/types/database";

interface RoomListProps {
  initialRooms: Room[];
  loading?: boolean;
}

export function RoomList({ initialRooms, loading = false }: RoomListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterDate, setFilterDate] = useState<string | null>(null);

  const filteredRooms = useMemo(() => {
    let result = initialRooms;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (room) =>
          room.name.toLowerCase().includes(q) ||
          (room.location?.toLowerCase().includes(q) ?? false)
      );
    }

    return result;
  }, [initialRooms, searchQuery, filterDate]);

  if (loading) {
    return (
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-xl border bg-card p-0">
            <Skeleton className="aspect-video w-full rounded-t-xl" />
            <div className="space-y-2 p-4">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-8 w-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Senarai Bilik</h1>
          <p className="text-sm text-muted-foreground">
            {filteredRooms.length} bilik dijumpai
          </p>
        </div>
      </div>

      <RoomSearch
        onSearch={setSearchQuery}
        onDateChange={setFilterDate}
        searchQuery={searchQuery}
        selectedDate={filterDate}
      />

      {filteredRooms.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <DoorOpen className="size-12 text-muted-foreground/40" />
          <div>
            <p className="text-lg font-medium text-muted-foreground">
              Tiada bilik dijumpai
            </p>
            <p className="text-sm text-muted-foreground">
              Cuba ubah kriteria carian anda
            </p>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {filteredRooms.map((room) => (
            <RoomCard key={room.id} room={room} />
          ))}
        </div>
      )}
    </div>
  );
}

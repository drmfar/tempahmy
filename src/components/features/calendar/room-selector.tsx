"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchRoomsClient } from "@/services/rooms-client";
import type { Room } from "@/types/database";
import { Building2 } from "lucide-react";

interface RoomSelectorProps {
  /** Currently selected room ID */
  value: string | null;
  /** Called when the user selects a room */
  onChange: (roomId: string) => void;
}

/**
 * RoomSelector renders a dropdown of active rooms.
 * Fetches rooms on mount and triggers onChange on selection.
 */
export function RoomSelector({ value, onChange }: RoomSelectorProps) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);

  const loadRooms = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchRoomsClient();
      setRooms(data.filter((r) => r.status === "active"));
    } catch (error) {
      console.error("Error fetching rooms for selector:", error);
      setRooms([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  if (loading) {
    return (
      <div className="flex items-center gap-2">
        <Skeleton className="h-8 w-48" />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Building2 className="size-4 text-muted-foreground shrink-0" />
      <Select
        value={value}
        onValueChange={(v) => onChange(v ?? "")}
      >
        <SelectTrigger className="w-56" size="sm">
          <SelectValue placeholder="Pilih Bilik..." />
        </SelectTrigger>
        <SelectContent>
          {rooms.length === 0 ? (
            <div className="px-4 py-2 text-sm text-muted-foreground">
              Tiada bilik aktif
            </div>
          ) : (
            rooms.map((room) => (
              <SelectItem key={room.id} value={room.id}>
                {room.name}
              </SelectItem>
            ))
          )}
        </SelectContent>
      </Select>
    </div>
  );
}

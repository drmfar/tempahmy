"use client";

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, Users, ArrowRight } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { Room } from "@/types/database";

interface RoomCardProps {
  room: Room;
}

const STATUS_LABELS: Record<Room["status"], string> = {
  active: "Aktif",
  inactive: "Tidak Aktif",
  maintenance: "Selenggara",
};

const STATUS_VARIANTS: Record<
  Room["status"],
  "default" | "secondary" | "destructive"
> = {
  active: "default",
  inactive: "secondary",
  maintenance: "destructive",
};

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function RoomCard({ room }: RoomCardProps) {
  const router = useRouter();

  return (
    <Card
      className="cursor-pointer transition-shadow hover:shadow-md"
      onClick={() => router.push(`/rooms/${room.id}`)}
    >
      {/* Image or placeholder */}
      <div className="relative aspect-video w-full overflow-hidden bg-muted">
        {room.image ? (
          <Image
            src={room.image}
            alt={room.name}
            fill
            className="object-cover"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5">
            <span className="text-3xl font-bold text-primary/30">
              {getInitials(room.name)}
            </span>
          </div>
        )}

        {/* Status badge overlay */}
        <div className="absolute top-2 right-2">
          <Badge variant={STATUS_VARIANTS[room.status]}>
            {STATUS_LABELS[room.status]}
          </Badge>
        </div>
      </div>

      <CardHeader>
        <CardTitle className="line-clamp-1">{room.name}</CardTitle>
        <CardDescription className="flex flex-col gap-0.5">
          {room.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3" />
              {room.location}
            </span>
          )}
        </CardDescription>
      </CardHeader>

      <CardContent>
        {room.capacity != null && (
          <div className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-xs">
            <Users className="size-3" />
            <span>
              Kapasiti: <strong>{room.capacity}</strong>
            </span>
          </div>
        )}
      </CardContent>

      <CardFooter>
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={(e) => {
            e.stopPropagation();
            router.push(`/rooms/${room.id}`);
          }}
        >
          Lihat Butiran
          <ArrowRight className="size-3.5" />
        </Button>
      </CardFooter>
    </Card>
  );
}

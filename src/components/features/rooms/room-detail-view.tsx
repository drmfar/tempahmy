"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RoomAvailability } from "@/components/features/rooms/room-availability";
import {
  MapPin,
  Users,
  Clock,
  StickyNote,
  Wrench,
  ArrowLeft,
  CalendarPlus,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { Room } from "@/types/database";

interface RoomDetailViewProps {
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

export function RoomDetailView({ room }: RoomDetailViewProps) {
  const router = useRouter();

  const facilities = room.facilities ?? [];

  return (
    <div className="space-y-6">
      {/* Back button & header */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => router.push("/rooms")}
          aria-label="Kembali ke senarai bilik"
        >
          <ArrowLeft className="size-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{room.name}</h1>
          <p className="text-sm text-muted-foreground">Butiran Bilik</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left column - room info */}
        <div className="space-y-6 lg:col-span-2">
          {/* Image */}
          <Card className="overflow-hidden">
            <div className="relative aspect-video w-full bg-muted">
              {room.image ? (
                <Image
                  src={room.image}
                  alt={room.name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  priority
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5">
                  <span className="text-5xl font-bold text-primary/30">
                    {getInitials(room.name)}
                  </span>
                </div>
              )}
            </div>
          </Card>

          {/* Tabs: Details & Availability */}
          <Tabs defaultValue="details">
            <TabsList>
              <TabsTrigger value="details">Butiran</TabsTrigger>
              <TabsTrigger value="availability">Ketersediaan</TabsTrigger>
            </TabsList>

            <TabsContent value="details" className="mt-4 space-y-4">
              {/* Location */}
              {room.location && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <MapPin className="size-4" />
                      Lokasi
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p>{room.location}</p>
                  </CardContent>
                </Card>
              )}

              {/* Facilities */}
              {facilities.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <Wrench className="size-4" />
                      Kemudahan
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="list-inside list-disc space-y-1 text-sm">
                      {facilities.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {/* Operating Hours */}
              {room.operating_hours && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <Clock className="size-4" />
                      Waktu Operasi
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm">
                      {room.operating_hours.start} -{" "}
                      {room.operating_hours.end}
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Notes */}
              {room.notes && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <StickyNote className="size-4" />
                      Nota
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="whitespace-pre-wrap text-sm">
                      {room.notes}
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="availability" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Ketersediaan</CardTitle>
                </CardHeader>
                <CardContent>
                  <RoomAvailability room={room} />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Right column - summary & actions */}
        <div className="space-y-4">
          {/* Status card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Status</CardTitle>
            </CardHeader>
            <CardContent>
              <Badge
                variant={STATUS_VARIANTS[room.status]}
                className="text-sm"
              >
                {STATUS_LABELS[room.status]}
              </Badge>
            </CardContent>
          </Card>

          {/* Capacity */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Users className="size-4" />
                Kapasiti
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">
                {room.capacity ?? <span className="text-muted-foreground">-</span>}
              </p>
              {room.capacity != null && (
                <p className="text-xs text-muted-foreground">orang</p>
              )}
            </CardContent>
          </Card>

          {/* Action button */}
          <Button
            className="w-full"
            size="lg"
            onClick={() => router.push(`/reservations/new?roomId=${room.id}`)}
          >
            <CalendarPlus className="size-4" />
            Buat Tempahan
          </Button>
        </div>
      </div>
    </div>
  );
}

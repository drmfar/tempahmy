"use client";

import { ReservationForm } from "@/components/features/reservations/reservation-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import { ArrowLeft, CheckCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Room, Reservation } from "@/types/database";

interface NewReservationViewProps {
  preSelectedRoomId?: string;
  rooms: Room[];
}

export function NewReservationView({
  preSelectedRoomId,
  rooms,
}: NewReservationViewProps) {
  const router = useRouter();
  const [isSuccess, setIsSuccess] = useState(false);
  const [createdReservation, setCreatedReservation] =
    useState<Reservation | null>(null);

  const preSelectedRoom = preSelectedRoomId
    ? rooms.find((r) => r.id === preSelectedRoomId)
    : null;

  const handleSuccess = (reservation: Reservation) => {
    setIsSuccess(true);
    setCreatedReservation(reservation);
    toast.add({ type: "success", title: "Tempahan berjaya dibuat" });
  };

  const handleError = (error: string) => {
    toast.add({ type: "error", title: error });
  };

  // ── Success State ────────────────────────────────────────────────────
  if (isSuccess && createdReservation) {
    const room = rooms.find((r) => r.id === createdReservation.room_id);

    return (
      <div className="mx-auto max-w-lg space-y-6">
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
            <h1 className="text-2xl font-bold tracking-tight">
              Tempahan Berjaya
            </h1>
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CheckCircle className="size-5 text-green-600" />
              <CardTitle>Tempahan Dihantar</CardTitle>
            </div>
            <CardDescription>
              Tempahan anda telah dihantar dan sedang menunggu kelulusan
              admin.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Bilik</span>
              <span className="font-medium">
                {room?.name ?? createdReservation.room_id}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tarikh</span>
              <span className="font-medium">
                {createdReservation.date}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Masa</span>
              <span className="font-medium tabular-nums">
                {createdReservation.start_time} -{" "}
                {createdReservation.end_time}
              </span>
            </div>
            {createdReservation.class && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Kelas</span>
                <span className="font-medium">
                  {createdReservation.class}
                </span>
              </div>
            )}
            {createdReservation.subject && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Mata Pelajaran
                </span>
                <span className="font-medium">
                  {createdReservation.subject}
                </span>
              </div>
            )}
            {createdReservation.purpose && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tujuan</span>
                <span className="font-medium">
                  {createdReservation.purpose}
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => router.push("/rooms")}
          >
            Senarai Bilik
          </Button>
          <Button
            className="flex-1"
            onClick={() => router.push("/reservations")}
          >
            Tempahan Saya
          </Button>
        </div>
      </div>
    );
  }

  // ── Form State ───────────────────────────────────────────────────────
  return (
    <div className="mx-auto max-w-lg space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => router.back()}
          aria-label="Kembali"
        >
          <ArrowLeft className="size-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Buat Tempahan
          </h1>
          {preSelectedRoom && (
            <p className="text-sm text-muted-foreground">
              Untuk: {preSelectedRoom.name}
            </p>
          )}
        </div>
      </div>

      {/* Form Card */}
      <Card>
        <CardHeader>
          <CardTitle>Maklumat Tempahan</CardTitle>
          <CardDescription>
            Isi butiran tempahan bilik anda. Tempahan akan disemak oleh
            admin sebelum diluluskan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ReservationForm
            rooms={rooms.filter((r) => r.status === "active")}
            preSelectedRoomId={preSelectedRoomId}
            onSuccess={handleSuccess}
            onError={handleError}
          />
        </CardContent>
      </Card>
    </div>
  );
}

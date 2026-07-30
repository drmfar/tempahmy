import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { OperatingHoursSettings } from "@/components/features/settings/operating-hours-settings";
import { ReservationLimitsSettings } from "@/components/features/settings/reservation-limits-settings";
import { getSystemLimits } from "@/lib/settings-store";
import type { Room } from "@/types/database";
import { Clock, SlidersHorizontal } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Tetapan",
};

export default async function SettingsPage() {
  const supabase = await createClient();

  // Auth check
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  // Admin check
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    redirect("/dashboard");
  }

  // Fetch rooms for operating hours settings
  const { data: rooms, error: roomsError } = await supabase
    .from("rooms")
    .select("*")
    .order("name", { ascending: true });

  if (roomsError) {
    console.error("Error fetching rooms for settings:", roomsError.message);
  }

  const allRooms = (rooms as Room[]) ?? [];

  // Get current system limits
  const limits = getSystemLimits();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-semibold tracking-tight">
          Tetapan
        </h1>
        <p className="text-sm text-muted-foreground">
          Urus waktu operasi bilik dan had tempahan.
        </p>
      </div>

      <Tabs defaultValue="operating-hours">
        <TabsList variant="line" className="mb-4">
          <TabsTrigger value="operating-hours">
            <Clock />
            Waktu Operasi
          </TabsTrigger>
          <TabsTrigger value="reservation-limits">
            <SlidersHorizontal />
            Had Tempahan
          </TabsTrigger>
        </TabsList>

        <TabsContent value="operating-hours">
          <OperatingHoursSettings rooms={allRooms} />
        </TabsContent>

        <TabsContent value="reservation-limits">
          <ReservationLimitsSettings initialLimits={limits} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

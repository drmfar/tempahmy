import { getProfile } from "@/features/auth/auth-actions";
import { getMyReservations } from "@/services/reservations";
import { getDashboardStats, getRoomUsage, getRecentActivity } from "@/services/dashboard";
import { GuruDashboard } from "@/components/features/dashboard/guru-dashboard";
import { AdminDashboard } from "@/components/features/dashboard/admin-dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const profile = await getProfile();

  // Not yet loaded — show skeleton
  if (!profile) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">Papan Pemuka</h1>
        <div className="rounded-lg border bg-card p-6 shadow-sm">
          <p className="text-muted-foreground">Memuatkan profil...</p>
        </div>
      </div>
    );
  }

  // Admin — fetch admin dashboard data
  if (profile.role === "admin") {
    const [stats, roomUsage, recentActivity] = await Promise.all([
      getDashboardStats(),
      getRoomUsage(),
      getRecentActivity(),
    ]);

    return (
      <AdminDashboard
        profile={profile}
        stats={stats}
        roomUsage={roomUsage}
        recentActivity={recentActivity}
      />
    );
  }

  // Guru — fetch reservations and show guru dashboard
  const reservations = await getMyReservations();

  return <GuruDashboard profile={profile} reservations={reservations} />;
}

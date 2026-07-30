"use client";

import { useAuth } from "@/features/auth/auth-provider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LogOut, Menu } from "lucide-react";
import { NotificationBell } from "@/components/features/notifications/notification-bell";

function getUserInitials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function getRoleLabel(role: string): string {
  return role === "admin" ? "Admin" : "Guru";
}

interface TopbarProps {
  onMenuToggle?: () => void;
}

export function Topbar({ onMenuToggle }: TopbarProps) {
  const { user, profile, loading, signOut } = useAuth();

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b bg-background px-4">
      {onMenuToggle && (
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onMenuToggle}
          className="lg:hidden"
          aria-label="Toggle menu"
        >
          <Menu />
        </Button>
      )}

      <div className="flex-1" />

      {user && <NotificationBell userId={user.id} />}

      {loading ? (
        <div className="h-8 w-8 animate-pulse rounded-full bg-muted" />
      ) : user ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="ghost" size="sm" className="gap-2">
                <Avatar size="sm">
                  <AvatarImage
                    src={user.user_metadata?.avatar_url ?? undefined}
                    alt={profile?.name ?? user.email ?? ""}
                  />
                  <AvatarFallback>
                    {profile?.name
                      ? getUserInitials(profile.name)
                      : (user.email?.[0]?.toUpperCase() ?? "U")}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden text-sm font-medium sm:inline">
                  {profile?.name ?? user.email}
                </span>
              </Button>
            }
          />
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="flex flex-col">
                <span className="font-medium">
                  {profile?.name ?? "Pengguna"}
                </span>
                <span className="text-xs font-normal text-muted-foreground">
                  {getRoleLabel(profile?.role ?? "guru")}
                </span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => signOut()}
            >
              <LogOut />
              Log Keluar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </header>
  );
}

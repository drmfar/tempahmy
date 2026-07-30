"use client";

import { useAuth } from "@/features/auth/auth-provider";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  LayoutDashboard,
  DoorOpen,
  CalendarDays,
  ClipboardList,
  Settings,
  PanelLeft,
} from "lucide-react";
import { useState, type ComponentType } from "react";

interface NavItem {
  label: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
  roles: ("guru" | "admin")[];
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Papan Pemuka",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: ["guru", "admin"],
  },
  {
    label: "Bilik",
    href: "/rooms",
    icon: DoorOpen,
    roles: ["guru", "admin"],
  },
  {
    label: "Tempahan Saya",
    href: "/reservations",
    icon: ClipboardList,
    roles: ["guru"],
  },
  {
    label: "Tempahan",
    href: "/reservations",
    icon: ClipboardList,
    roles: ["admin"],
  },
  {
    label: "Kalendar",
    href: "/calendar",
    icon: CalendarDays,
    roles: ["admin"],
  },
  {
    label: "Tetapan",
    href: "/settings",
    icon: Settings,
    roles: ["admin"],
  },
];

function BrandLogo() {
  return (
    <div className="flex items-center gap-2 px-3 py-4">
      <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
        TM
      </div>
      <span className="text-lg font-semibold tracking-tight">TempahMy</span>
    </div>
  );
}

function SidebarNav({ onNavClick }: { onNavClick?: () => void }) {
  const { profile } = useAuth();
  const pathname = usePathname();

  const role = profile?.role ?? "guru";

  const filteredItems = NAV_ITEMS.filter((item) =>
    item.roles.includes(role)
  );

  return (
    <nav className="flex flex-col gap-1 px-2">
      {filteredItems.map((item) => {
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.label}
            href={item.href}
            onClick={onNavClick}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            )}
          >
            <item.icon className="size-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Sidebar() {
  const [open, setOpen] = useState(false);

  const nav = <SidebarNav onNavClick={() => setOpen(false)} />;

  return (
    <>
      {/* Mobile sidebar - Sheet */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              className="fixed top-3 left-4 z-40 lg:hidden"
              aria-label="Open menu"
            >
              <PanelLeft />
            </Button>
          }
        />
        <SheetContent side="left" className="w-64 p-0">
          <BrandLogo />
          <Separator />
          <div className="mt-4">{nav}</div>
        </SheetContent>
      </Sheet>

      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r bg-background lg:flex lg:flex-col">
        <BrandLogo />
        <Separator />
        <div className="mt-4">{nav}</div>
      </aside>
    </>
  );
}

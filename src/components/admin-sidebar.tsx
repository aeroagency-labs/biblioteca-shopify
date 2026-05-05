"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import {
  Film,
  Tag,
  Users,
  HelpCircle,
  BarChart3,
  Users2,
  Settings,
  LayoutDashboard,
  Menu,
} from "lucide-react";
import { UnreadBadge } from "@/components/admin-nav-badge";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Role = "admin" | "editor";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, adminOnly: false },
  { href: "/admin/videos", label: "Vídeos", icon: Film, adminOnly: true },
  { href: "/admin/tags", label: "Categorias", icon: Tag, adminOnly: true },
  { href: "/admin/clientes", label: "Clientes", icon: Users, adminOnly: true },
  { href: "/admin/duvidas", label: "Dúvidas", icon: HelpCircle, adminOnly: false },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3, adminOnly: true },
  { href: "/admin/equipa", label: "Equipa", icon: Users2, adminOnly: true },
  { href: "/admin/configuracoes", label: "Configurações", icon: Settings, adminOnly: true },
] as const;

export function AdminSidebar({ role }: { role: Role }) {
  const items = NAV.filter((item) => role === "admin" || !item.adminOnly);

  return (
    <aside className="hidden w-64 shrink-0 border-r-2 border-ink/10 bg-card md:block">
      <SidebarHeader role={role} />
      <SidebarNav items={items} />
    </aside>
  );
}

export function AdminSidebarMobile({ role }: { role: Role }) {
  const items = NAV.filter((item) => role === "admin" || !item.adminOnly);
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Abrir menu"
          className="md:hidden"
        >
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 p-0">
        <SheetTitle className="sr-only">Menu admin</SheetTitle>
        <SidebarHeader role={role} />
        <SidebarNav
          items={items}
          onNavigate={() => setOpen(false)}
        />
      </SheetContent>
    </Sheet>
  );
}

function SidebarHeader({ role }: { role: Role }) {
  return (
    <div className="border-b-2 border-ink/10 px-6 py-5">
      <Link href="/admin" className="font-display text-lg tracking-wide">
        ADMIN<span className="highlight-neon ml-1">PANEL</span>
      </Link>
      <p className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground">
        {role === "admin" ? "Administrador" : "Editor"}
      </p>
    </div>
  );
}

function SidebarNav({
  items,
  onNavigate,
}: {
  items: ReadonlyArray<(typeof NAV)[number]>;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 p-3">
      {items.map((item) => {
        const isActive =
          pathname === item.href ||
          (item.href !== "/admin" && pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition",
              isActive
                ? "bg-foreground text-background"
                : "hover:bg-foreground hover:text-background",
            )}
            aria-current={isActive ? "page" : undefined}
          >
            <item.icon className="size-4" />
            {item.label}
            {item.href === "/admin/duvidas" && <UnreadBadge />}
          </Link>
        );
      })}
    </nav>
  );
}


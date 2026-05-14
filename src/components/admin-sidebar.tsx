"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import {
  Film,
  Tag,
  Users,
  BarChart3,
  Settings,
  LayoutDashboard,
  Menu,
} from "lucide-react";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/videos", label: "Vídeos", icon: Film },
  { href: "/admin/tags", label: "Categorias", icon: Tag },
  { href: "/admin/clientes", label: "Clientes", icon: Users },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/configuracoes", label: "Configurações", icon: Settings },
] as const;

export function AdminSidebar() {
  return (
    <aside className="hidden w-64 shrink-0 border-r-2 border-ink/10 bg-card md:block">
      <SidebarHeader />
      <SidebarNav />
    </aside>
  );
}

export function AdminSidebarMobile() {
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
        <SidebarHeader />
        <SidebarNav onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

function SidebarHeader() {
  return (
    <div className="border-b-2 border-ink/10 px-6 py-5">
      <Link href="/admin" className="font-display text-lg tracking-wide">
        ADMIN<span className="highlight-neon ml-1">PANEL</span>
      </Link>
      <p className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground">
        Administrador
      </p>
    </div>
  );
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 p-3">
      {NAV.map((item) => {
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
          </Link>
        );
      })}
    </nav>
  );
}

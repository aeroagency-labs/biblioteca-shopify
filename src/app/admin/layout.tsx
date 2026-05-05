import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Film,
  Tag,
  Users,
  HelpCircle,
  BarChart3,
  Users2,
  Settings,
  LayoutDashboard,
} from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { UnreadBadge } from "@/components/admin-nav-badge";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, adminOnly: false },
  { href: "/admin/videos", label: "Vídeos", icon: Film, adminOnly: true },
  { href: "/admin/tags", label: "Categorias", icon: Tag, adminOnly: true },
  { href: "/admin/clientes", label: "Clientes", icon: Users, adminOnly: true },
  { href: "/admin/duvidas", label: "Dúvidas", icon: HelpCircle, adminOnly: false },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3, adminOnly: true },
  { href: "/admin/equipa", label: "Equipa", icon: Users2, adminOnly: true },
  { href: "/admin/configuracoes", label: "Configurações", icon: Settings, adminOnly: true },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { role } = await requireStaff();

  // Editor só vê o que pode tocar.
  const items = NAV.filter((item) => role === "admin" || !item.adminOnly);

  if (role === "editor" && items.length === 0) {
    redirect("/admin/duvidas");
  }

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 border-r-2 border-ink/10 bg-card md:block">
        <div className="border-b-2 border-ink/10 px-6 py-5">
          <Link href="/admin" className="font-display text-lg tracking-wide">
            ADMIN<span className="highlight-neon ml-1">PANEL</span>
          </Link>
          <p className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground">
            {role === "admin" ? "Administrador" : "Editor"}
          </p>
        </div>
        <nav className="flex flex-col gap-1 p-3">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition hover:bg-foreground hover:text-background"
            >
              <item.icon className="size-4" />
              {item.label}
              {item.href === "/admin/duvidas" && <UnreadBadge />}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="flex-1">
        <header className="border-b-2 border-ink/10 bg-background/95 backdrop-blur">
          <div className="flex items-center justify-between px-8 py-4">
            <h2 className="font-display text-sm uppercase tracking-[0.2em] text-muted-foreground">
              Inês Morais · Admin
            </h2>
          </div>
        </header>
        <main className="px-8 py-8">{children}</main>
      </div>
    </div>
  );
}

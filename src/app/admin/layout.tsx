import Link from "next/link";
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

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/videos", label: "Vídeos", icon: Film },
  { href: "/admin/tags", label: "Categorias", icon: Tag },
  { href: "/admin/clientes", label: "Clientes", icon: Users },
  { href: "/admin/duvidas", label: "Dúvidas", icon: HelpCircle },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/equipa", label: "Equipa", icon: Users2 },
  { href: "/admin/configuracoes", label: "Configurações", icon: Settings },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r-2 border-ink/10 bg-card md:block">
        <div className="border-b-2 border-ink/10 px-6 py-5">
          <Link href="/admin" className="font-display text-lg tracking-wide">
            ADMIN<span className="highlight-neon ml-1">PANEL</span>
          </Link>
        </div>
        <nav className="flex flex-col gap-1 p-3">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition hover:bg-foreground hover:text-background"
            >
              <item.icon className="size-4" />
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>

      {/* Main */}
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

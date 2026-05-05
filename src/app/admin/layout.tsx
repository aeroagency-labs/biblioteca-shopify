import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { AdminSidebar, AdminSidebarMobile } from "@/components/admin-sidebar";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { role } = await requireStaff();

  // Editor sem nada para mostrar (futuro: caso role tenha 0 itens)
  if (role !== "admin" && role !== "editor") {
    redirect("/app");
  }

  return (
    <div className="flex min-h-screen">
      <AdminSidebar role={role} />

      <div className="flex-1 min-w-0">
        <header className="border-b-2 border-ink/10 bg-background/95 backdrop-blur">
          <div className="flex items-center gap-3 px-4 py-3 md:px-8 md:py-4">
            <AdminSidebarMobile role={role} />
            <h2 className="font-display text-sm uppercase tracking-[0.2em] text-muted-foreground">
              Inês Morais · Admin
            </h2>
          </div>
        </header>
        <main className="px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}

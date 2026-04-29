const STATS = [
  { label: "Vídeos publicados", value: "0", note: "0 em rascunho" },
  { label: "Clientes ativos", value: "0", note: "0 inativos" },
  { label: "Dúvidas pendentes", value: "0", note: "Tempo médio: —" },
  { label: "Vistas (7d)", value: "0", note: "vs. semana anterior" },
];

export default function AdminDashboardPage() {
  return (
    <div>
      <h1 className="font-display text-4xl uppercase tracking-tight">
        Dashboard
      </h1>
      <p className="mt-2 text-foreground/70">
        Visão geral da plataforma.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STATS.map((stat) => (
          <div
            key={stat.label}
            className="rounded-md border-2 border-ink/15 bg-card p-5 shadow-brutal-sm"
          >
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              {stat.label}
            </p>
            <p className="mt-2 font-display text-4xl tracking-tight">
              {stat.value}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{stat.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

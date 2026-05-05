"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import {
  Eye,
  Film,
  HelpCircle,
  PlayCircle,
  Users as UsersIcon,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function AnalyticsView() {
  const summary = useQuery(api.analytics.summary);
  const top = useQuery(api.analytics.topVideos);
  const confused = useQuery(api.analytics.videosWithOpenQuestions);
  const active = useQuery(api.analytics.recentlyActiveClients);

  return (
    <div className="space-y-8">
      <SummaryCards summary={summary} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card
          title="Vídeos mais vistos"
          loading={top === undefined}
          isEmpty={!!top && top.length === 0}
          empty="Sem visualizações ainda."
        >
          {top && top.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vídeo</TableHead>
                  <TableHead className="text-right">Vistas</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {top.map((v) => (
                  <TableRow key={v._id}>
                    <TableCell className="font-medium">
                      <Link
                        href={`/admin/videos`}
                        className="inline-flex items-center gap-2 hover:underline"
                      >
                        <PlayCircle className="size-4 text-muted-foreground" />
                        <span className="truncate">{v.title}</span>
                        {!v.isPublished && (
                          <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-muted-foreground">
                            rascunho
                          </span>
                        )}
                      </Link>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {v.views}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>

        <Card
          title="Vídeos com mais dúvidas"
          loading={confused === undefined}
          isEmpty={!!confused && confused.length === 0}
          empty="Sem dúvidas em aberto. Os clientes estão a perceber tudo."
          hint="Sinal de que pode valer a pena rever a explicação ou gravar follow-up."
        >
          {confused && confused.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vídeo</TableHead>
                  <TableHead className="text-right">Em aberto</TableHead>
                  <TableHead className="text-right">Respondidas</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {confused.map((v) => (
                  <TableRow key={v._id}>
                    <TableCell className="font-medium">
                      <Link
                        href={`/app/video/${v._id}`}
                        target="_blank"
                        className="inline-flex items-center gap-2 hover:underline"
                      >
                        <span className="truncate">{v.title}</span>
                      </Link>
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-foreground">
                      {v.open}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {v.answered}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </div>

      <Card
        title="Clientes mais activos (30d)"
        loading={active === undefined}
        isEmpty={!!active && active.length === 0}
        empty="Ainda sem actividade recente."
      >
        {active && active.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead className="text-right">Vistas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {active.map((u) => (
                <TableRow key={u._id}>
                  <TableCell>
                    <span className="font-medium">{u.name ?? "—"}</span>
                    <span className="ml-2 text-xs text-muted-foreground">
                      {u.email}
                    </span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {u.views}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}

function SummaryCards({
  summary,
}: {
  summary: ReturnType<typeof useQuery<typeof api.analytics.summary>>;
}) {
  if (summary === undefined) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-md" />
        ))}
      </div>
    );
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Stat
        icon={Eye}
        label="Vistas (7d)"
        value={summary.viewsLast7d}
        accent
      />
      <Stat
        icon={UsersIcon}
        label="Clientes activos (7d)"
        value={`${summary.activeClientsLast7d} / ${summary.totalClients}`}
      />
      <Stat
        icon={HelpCircle}
        label="Dúvidas a aguardar fecho"
        value={summary.openQuestions}
      />
      <Stat
        icon={Film}
        label="Vídeos publicados"
        value={summary.totalPublishedVideos}
      />
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number | string;
  accent?: boolean;
}) {
  return (
    <div
      className={
        "rounded-md border-2 border-ink/15 bg-card p-4 " +
        (accent ? "shadow-brutal-neon" : "shadow-brutal-sm")
      }
    >
      <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
        <Icon className="size-3.5" />
        {label}
      </div>
      <p className="mt-2 font-display text-3xl tabular-nums">{value}</p>
    </div>
  );
}

function Card({
  title,
  empty,
  hint,
  loading,
  isEmpty,
  children,
}: {
  title: string;
  empty: string;
  hint?: string;
  loading?: boolean;
  isEmpty?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-md border-2 border-ink/15 bg-card p-5">
      <header className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-lg uppercase tracking-tight">
          {title}
        </h2>
        {hint && (
          <p className="text-[11px] text-muted-foreground">{hint}</p>
        )}
      </header>
      <div className="overflow-hidden">
        {loading ? (
          <Skeleton className="h-32 w-full" />
        ) : isEmpty ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {empty}
          </p>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

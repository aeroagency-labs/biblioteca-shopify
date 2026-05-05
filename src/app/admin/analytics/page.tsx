import { AnalyticsView } from "./_view";

export default function AdminAnalyticsPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-4xl uppercase tracking-tight">
          Analytics
        </h1>
        <p className="mt-1 text-foreground/70">
          Vista rápida do que está a funcionar (e do que confunde).
        </p>
      </header>
      <AnalyticsView />
    </div>
  );
}

import { TeamView } from "./_view";

export default function AdminTeamPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-4xl uppercase tracking-tight">
          Equipa
        </h1>
        <p className="mt-1 text-foreground/70">
          Convida editores para responder a dúvidas. Gere roles.
        </p>
      </header>
      <TeamView />
    </div>
  );
}

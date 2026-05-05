import { SettingsView } from "./_view";

export default function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-4xl uppercase tracking-tight">
          Configurações
        </h1>
        <p className="mt-1 text-foreground/70">
          Vídeo de boas-vindas, branding, mensagens globais.
        </p>
      </header>
      <SettingsView />
    </div>
  );
}

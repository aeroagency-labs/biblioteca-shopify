import { ClientsAdminView } from "./_view";

export default function AdminClientsPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-4xl uppercase tracking-tight">
          Clientes
        </h1>
        <p className="mt-1 text-foreground/70">
          Convida clientes, vê actividade e desactiva acessos.
        </p>
      </header>
      <ClientsAdminView />
    </div>
  );
}

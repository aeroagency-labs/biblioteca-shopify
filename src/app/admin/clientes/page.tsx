export default function AdminClientsPage() {
  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-4xl uppercase tracking-tight">
          Clientes
        </h1>
        <button className="rounded-md bg-foreground px-4 py-2 text-sm text-background shadow-brutal-sm transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none">
          + Convidar cliente
        </button>
      </div>
      <p className="mt-2 text-foreground/70">
        Lista de clientes ativos, atividade, desativar acesso.
      </p>
    </div>
  );
}

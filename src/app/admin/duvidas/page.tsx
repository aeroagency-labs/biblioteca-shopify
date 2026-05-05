import { AdminQuestionsInbox } from "./_inbox";

export default function AdminQuestionsPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-4xl uppercase tracking-tight">
          Dúvidas
        </h1>
        <p className="mt-1 text-foreground/70">
          Inbox de dúvidas dos clientes. Filtra por estado e responde aqui.
        </p>
      </header>
      <AdminQuestionsInbox />
    </div>
  );
}

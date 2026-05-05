import { MyQuestionsView } from "./_my-questions";

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-8 space-y-8">
      <header>
        <h1 className="font-display text-4xl uppercase tracking-tight">
          A minha conta
        </h1>
        <p className="mt-2 text-foreground/70">
          As tuas dúvidas e respostas.
        </p>
      </header>
      <MyQuestionsView />
    </div>
  );
}

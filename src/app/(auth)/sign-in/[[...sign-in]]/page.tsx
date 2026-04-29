// TODO(setup): Replace with <SignIn /> from @clerk/nextjs once Clerk env vars are configured.
// import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm rounded-md border-2 border-ink/15 bg-card p-8 shadow-brutal">
        <h1 className="font-display text-3xl uppercase tracking-tight">
          Entrar
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Adiciona Clerk env vars para ativar autenticação.
        </p>
        {/* <SignIn /> */}
      </div>
    </div>
  );
}

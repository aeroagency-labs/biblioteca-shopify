// TODO(setup): Replace with <SignUp /> from @clerk/nextjs once Clerk env vars are configured.
// import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm rounded-md border-2 border-ink/15 bg-card p-8 shadow-brutal">
        <h1 className="font-display text-3xl uppercase tracking-tight">
          Criar conta
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Apenas por convite. A Inês envia-te o link.
        </p>
        {/* <SignUp /> */}
      </div>
    </div>
  );
}

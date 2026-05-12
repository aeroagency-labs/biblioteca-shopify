import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 py-12">
      <SignIn
        forceRedirectUrl="/app"
        appearance={{
          elements: {
            rootBox: "w-full max-w-sm",
            card: "border-2 border-ink/15 shadow-brutal rounded-md bg-card",
            headerTitle: "font-display uppercase tracking-tight text-2xl",
            formButtonPrimary:
              "bg-foreground text-background shadow-brutal-sm hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition rounded-md",
            socialButtonsBlockButton:
              "border-2 border-ink/15 hover:bg-foreground hover:text-background transition",
            footerAction: "hidden",
          },
          variables: {
            colorPrimary: "#0E0E0E",
            colorBackground: "#FAFAFA",
            borderRadius: "0.5rem",
            fontFamily: "var(--font-poppins), sans-serif",
          },
        }}
      />
    </div>
  );
}

import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="border-b-2 border-ink/10 px-6 py-24">
        <div className="mx-auto max-w-6xl">
          <p className="font-display text-sm uppercase tracking-[0.2em] text-muted-foreground">
            Plataforma exclusiva para clientes Inês Morais
          </p>
          <h1 className="mt-6 font-display text-6xl uppercase leading-[0.95] tracking-tight md:text-8xl">
            O segundo passo
            <br />
            para a tua loja
            <br />
            <span className="highlight-neon">online.</span>
          </h1>
          <p className="mt-8 max-w-2xl text-lg text-foreground/70">
            Aprende a operar o teu Shopify ao teu ritmo. Vídeos curtos e
            práticos para tudo o que precisas: produtos, coleções, banners,
            apps, pagamentos.
          </p>
          <div className="mt-10 flex items-center gap-4">
            <Link
              href="/sign-in"
              className="inline-flex items-center gap-2 rounded-md bg-foreground px-6 py-3 text-background shadow-brutal transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
            >
              Entrar na plataforma
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="https://inesmorais.pt"
              className="px-2 py-1 text-sm underline underline-offset-4"
            >
              Não és cliente? Conhece o serviço da Inês →
            </Link>
          </div>
        </div>
      </section>

      {/* What you get */}
      <section className="px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <h2 className="font-display text-4xl uppercase tracking-tight md:text-5xl">
            Tudo o que precisas para gerir a tua loja
          </h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                title: "Produtos & Coleções",
                desc: "Adiciona, organiza e gere o teu catálogo.",
              },
              {
                title: "Banners & Visual",
                desc: "Atualiza imagens e mantém a loja sempre fresca.",
              },
              {
                title: "Apps & Integrações",
                desc: "Reviews, fidelização, pesquisa, traduções.",
              },
              {
                title: "Pagamentos & Envios",
                desc: "Configurações que afetam diretamente a conversão.",
              },
              {
                title: "SEO & Tráfego",
                desc: "Os básicos que fazem diferença.",
              },
              {
                title: "Dúvidas em direto",
                desc: "Pergunta à Inês ou à equipa em qualquer vídeo.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-md border-2 border-ink/15 bg-card p-6 shadow-brutal-sm"
              >
                <h3 className="font-display text-xl uppercase tracking-tight">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-foreground/70">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

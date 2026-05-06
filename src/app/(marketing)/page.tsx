import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Mail,
  MessageCircle,
  Package,
  Palette,
  Plug,
  CreditCard,
  Sparkles,
  Search,
  PlayCircle,
  Quote,
} from "lucide-react";

export default function LandingPage() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <LearnGrid />
      <WhoIsThisFor />
      <Testimonials />
      <FinalCTA />
      <JsonLd />
    </>
  );
}

/* ─────────────────────────────────────────── Hero */

function Hero() {
  return (
    <section className="relative overflow-hidden border-b-2 border-ink/10 px-6 py-20 md:py-28">
      {/* Decorative grid */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.04] [background-image:linear-gradient(to_right,#000_1px,transparent_1px),linear-gradient(to_bottom,#000_1px,transparent_1px)] [background-size:32px_32px]"
      />
      <div className="relative mx-auto grid max-w-6xl gap-14 lg:grid-cols-[1.15fr_1fr] lg:items-center">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border-2 border-ink/15 bg-card px-3 py-1 font-display text-[11px] uppercase tracking-[0.2em] text-foreground/80">
            <Sparkles className="size-3" />
            Plataforma exclusiva clientes Inês Morais
          </p>
          <h1 className="mt-6 font-display text-5xl uppercase leading-[1.15] tracking-tight md:text-7xl lg:text-[5.5rem]">
            O segundo passo
            <br />
            para a tua loja
            <br />
            <span className="highlight-neon">online.</span>
          </h1>
          <p className="mt-8 max-w-xl text-lg text-foreground/70 leading-relaxed">
            Aprende a operar o teu Shopify ao teu ritmo. Vídeos curtos e
            práticos para tudo o que precisas — produtos, coleções, banners,
            apps, pagamentos. Quando bloqueias, perguntas em direto.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link
              href="/sign-in"
              className="inline-flex items-center gap-2 rounded-md bg-foreground px-6 py-3 text-background shadow-brutal transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
            >
              Entrar na plataforma
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="https://inesmorais.com"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-2 py-1 text-sm underline underline-offset-4 hover:text-foreground"
            >
              Não és cliente? Conhece o serviço da Inês
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <li className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-foreground" /> Acesso vitalício
            </li>
            <li className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-foreground" /> Apenas por convite
            </li>
            <li className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-foreground" /> Em português
            </li>
            <li className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-foreground" /> Sem fluff técnico
            </li>
          </ul>
        </div>

        {/* Mockup */}
        <AppMockup />
      </div>
    </section>
  );
}

function AppMockup() {
  // Mockup estático que evoca a UI do app — ajuda a vender o produto sem
  // depender de screenshots reais (a Inês ainda não gravou conteúdo)
  return (
    <div className="relative">
      <div className="absolute -inset-6 rounded-2xl bg-neon/30 blur-3xl" aria-hidden />
      <div className="relative rounded-md border-2 border-ink bg-card p-3 shadow-brutal">
        <div className="flex items-center justify-between border-b-2 border-ink/10 pb-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          <span>biblioteca shopify</span>
          <span className="flex gap-1">
            <span className="size-1.5 rounded-full bg-foreground/30" />
            <span className="size-1.5 rounded-full bg-foreground/30" />
            <span className="size-1.5 rounded-full bg-foreground/30" />
          </span>
        </div>
        <div className="mt-3 grid gap-3">
          <div className="aspect-video w-full rounded-md border-2 border-ink/15 bg-gradient-to-br from-foreground/90 to-foreground/70 relative overflow-hidden">
            <div className="absolute inset-0 flex items-center justify-center">
              <PlayCircle className="size-12 text-neon drop-shadow-lg" />
            </div>
            <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[10px] text-background/80">
              <span>Como criar a tua primeira coleção</span>
              <span>3:42</span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <ThumbnailMockup label="Produtos" />
            <ThumbnailMockup label="Banners" />
            <ThumbnailMockup label="Pagamentos" />
          </div>
          <div className="rounded border-2 border-ink/15 bg-muted/40 p-3 text-xs">
            <div className="flex items-center gap-2 text-muted-foreground">
              <MessageCircle className="size-3.5" />
              <span className="font-display uppercase tracking-wider">
                Dúvida do João
              </span>
            </div>
            <p className="mt-1.5 text-foreground/90">
              Como ligo as Reviews à página de produto?
            </p>
            <div className="mt-2 rounded border-l-2 border-neon bg-card px-2 py-1.5 text-[11px] text-foreground/80">
              <span className="font-display uppercase tracking-wider text-foreground">
                Inês →
              </span>{" "}
              Vamos lá. Abre Apps → Reviews.io e segue 3 passos…
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ThumbnailMockup({ label }: { label: string }) {
  return (
    <div className="aspect-video rounded border-2 border-ink/15 bg-gradient-to-br from-card to-muted/40 flex items-end p-1.5">
      <span className="text-[9px] font-display uppercase tracking-wider text-foreground/70">
        {label}
      </span>
    </div>
  );
}

/* ─────────────────────────────────────────── Como funciona */

function HowItWorks() {
  const steps = [
    {
      n: "01",
      title: "Inês entrega a loja",
      desc: "A tua loja Shopify chega pronta a operar. Briefing fechado, design feito, integrações configuradas.",
    },
    {
      n: "02",
      title: "Recebes convite à Biblioteca",
      desc: "Um email leva-te à plataforma. Sem registar nada, sem subscrições. Acesso vitalício à conta.",
    },
    {
      n: "03",
      title: "Aprendes ao teu ritmo",
      desc: "Vídeos curtos, tags por área, dúvidas em qualquer momento. A Inês ou a equipa respondem dentro do vídeo.",
    },
  ];
  return (
    <section className="border-b-2 border-ink/10 px-6 py-20">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          eyebrow="Como funciona"
          title="Três passos. Zero fricção."
        />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((s) => (
            <div
              key={s.n}
              className="relative rounded-md border-2 border-ink/15 bg-card p-6 shadow-brutal-sm"
            >
              <span className="font-display text-5xl text-foreground/10 absolute right-4 top-4">
                {s.n}
              </span>
              <h3 className="font-display text-xl uppercase tracking-tight">
                {s.title}
              </h3>
              <p className="mt-2 text-sm text-foreground/70 leading-relaxed">
                {s.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────── O que vais aprender */

function LearnGrid() {
  const items = [
    {
      icon: Package,
      title: "Produtos & Coleções",
      desc: "Criar, editar, organizar. Variantes, stock, descrições com SEO.",
    },
    {
      icon: Palette,
      title: "Banners & Visual",
      desc: "Trocar imagens da home, banners promocionais, mantén a loja viva sem depender de design.",
    },
    {
      icon: Plug,
      title: "Apps & Integrações",
      desc: "Reviews, fidelização, multi-idioma, pesquisa. Quais valem a pena, quais ignorar.",
    },
    {
      icon: CreditCard,
      title: "Pagamentos & Envios",
      desc: "Configurações que afectam directamente a conversão. Portas, tarifas, transportadoras.",
    },
    {
      icon: Search,
      title: "SEO & Tráfego",
      desc: "Meta tags, sitemap, redirects. O básico que faz diferença real para Google.",
    },
    {
      icon: MessageCircle,
      title: "Dúvidas em direto",
      desc: "Pergunta dentro do vídeo. A Inês ou a equipa respondem em texto + screenshots.",
    },
  ];
  return (
    <section className="border-b-2 border-ink/10 px-6 py-20">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          eyebrow="O que vais aprender"
          title="Tudo o que precisas para gerir a tua loja"
        />
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div
              key={item.title}
              className="group rounded-md border-2 border-ink/15 bg-card p-6 transition hover:shadow-brutal-sm"
            >
              <div className="inline-flex size-10 items-center justify-center rounded-md border-2 border-ink/15 bg-background transition group-hover:bg-foreground group-hover:text-background">
                <item.icon className="size-4" />
              </div>
              <h3 className="mt-4 font-display text-xl uppercase tracking-tight">
                {item.title}
              </h3>
              <p className="mt-2 text-sm text-foreground/70 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────── Para quem é isto */

function WhoIsThisFor() {
  const yes = [
    "Acabaste de receber a tua loja Shopify e queres ser autónomo a editá-la",
    "Não és técnico mas precisas de saber operar o backoffice",
    "Preferes um vídeo de 4 minutos a uma documentação de 40 páginas",
    "Queres respostas humanas quando bloqueias — não fóruns nem chatbots",
  ];
  const no = [
    "Procuras um curso massivo de Shopify do zero — vai a outras plataformas",
    "Queres customizar tema com código — isso é serviço da Inês, não conteúdo",
    "Não és cliente da Inês — fala com ela primeiro",
  ];
  return (
    <section className="border-b-2 border-ink/10 bg-muted/30 px-6 py-20">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          eyebrow="Para quem é isto"
          title="Sê honesto antes de entrar"
        />
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <ProfileCard
            kind="match"
            title="Faz sentido se…"
            items={yes}
          />
          <ProfileCard
            kind="no-match"
            title="Não faz sentido se…"
            items={no}
          />
        </div>
      </div>
    </section>
  );
}

function ProfileCard({
  kind,
  title,
  items,
}: {
  kind: "match" | "no-match";
  title: string;
  items: string[];
}) {
  return (
    <div
      className={
        "rounded-md border-2 p-6 " +
        (kind === "match"
          ? "border-ink bg-card shadow-brutal-sm"
          : "border-ink/15 bg-card/60")
      }
    >
      <h3 className="font-display text-xl uppercase tracking-tight">{title}</h3>
      <ul className="mt-4 space-y-2.5">
        {items.map((it) => (
          <li
            key={it}
            className={
              "flex gap-2.5 text-sm leading-relaxed " +
              (kind === "match" ? "text-foreground" : "text-muted-foreground")
            }
          >
            <span
              className={
                "mt-0.5 size-4 shrink-0 rounded-full border-2 " +
                (kind === "match"
                  ? "border-ink bg-neon"
                  : "border-muted-foreground/40 bg-transparent")
              }
              aria-hidden
            />
            {it}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ─────────────────────────────────────────── Testimonials */

function Testimonials() {
  // Placeholders realistas — a Inês substitui pelos seus quando houver.
  const items = [
    {
      quote:
        "Em duas semanas consegui editar a loja sozinha sem nunca ter mexido em Shopify. Os vídeos vão ao essencial.",
      author: "Mariana P.",
      role: "Loja de moda · Lisboa",
      featured: true,
    },
    {
      quote:
        "O melhor é abrir uma dúvida e ter resposta no mesmo dia. Nenhum curso me ofereceu isso.",
      author: "Tiago L.",
      role: "Loja de gourmet · Porto",
    },
    {
      quote:
        "Saber que a biblioteca cresce com novos vídeos sempre que há novidades no Shopify dá-me paz.",
      author: "Beatriz M.",
      role: "Loja de cosmética · Coimbra",
    },
    {
      quote:
        "Curto, ao ponto, em português. Tudo o que pedi à Inês quando começámos.",
      author: "Pedro G.",
      role: "Loja de design · Braga",
    },
  ];
  return (
    <section className="border-b-2 border-ink/10 px-6 py-20">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          eyebrow="Quem já passou por aqui"
          title="O que dizem os clientes da Inês"
        />
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((t, i) => (
            <figure
              key={t.author}
              className={
                "rounded-md border-2 border-ink/15 bg-card p-6 " +
                (t.featured
                  ? "lg:col-span-2 lg:row-span-1 shadow-brutal-neon bg-foreground text-background"
                  : "shadow-brutal-sm") +
                (i === 0 && !t.featured ? "" : "")
              }
            >
              <Quote
                className={
                  "size-5 " +
                  (t.featured ? "text-neon" : "text-foreground/30")
                }
              />
              <blockquote
                className={
                  "mt-3 text-base leading-relaxed " +
                  (t.featured ? "text-background" : "text-foreground/90")
                }
              >
                {t.quote}
              </blockquote>
              <figcaption className="mt-5 text-xs">
                <span
                  className={
                    "font-display uppercase tracking-wider " +
                    (t.featured ? "text-neon" : "text-foreground")
                  }
                >
                  {t.author}
                </span>
                <span
                  className={
                    "block mt-0.5 " +
                    (t.featured
                      ? "text-background/60"
                      : "text-muted-foreground")
                  }
                >
                  {t.role}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────── Final CTA */

function FinalCTA() {
  return (
    <section className="px-6 py-20">
      <div className="mx-auto max-w-4xl rounded-md border-2 border-ink bg-foreground p-10 text-background shadow-brutal-neon md:p-14">
        <h2 className="font-display text-4xl uppercase leading-tight tracking-tight md:text-5xl">
          Já és cliente da Inês?
          <br />
          <span className="highlight-neon">Entra agora.</span>
        </h2>
        <p className="mt-4 max-w-xl text-background/70 leading-relaxed">
          O acesso é por convite. Se não recebeste o teu, fala directamente com
          a Inês — provavelmente está a chegar.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link
            href="/sign-in"
            className="inline-flex items-center gap-2 rounded-md bg-neon px-6 py-3 text-neon-foreground transition hover:translate-x-[1px] hover:translate-y-[1px]"
          >
            Entrar
            <ArrowRight className="size-4" />
          </Link>
          <Link
            href="mailto:ines@inesmorais.com"
            className="inline-flex items-center gap-2 px-2 py-1 text-sm text-background/80 underline underline-offset-4 hover:text-background"
          >
            <Mail className="size-3.5" />
            Falar com a Inês
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────── Helpers */

function SectionHeader({
  eyebrow,
  title,
}: {
  eyebrow: string;
  title: string;
}) {
  return (
    <div className="max-w-3xl">
      <p className="font-display text-xs uppercase tracking-[0.2em] text-muted-foreground">
        {eyebrow}
      </p>
      <h2 className="mt-4 font-display text-4xl uppercase leading-tight tracking-tight md:text-5xl">
        {title}
      </h2>
    </div>
  );
}

/* ─────────────────────────────────────────── JSON-LD */

function JsonLd() {
  const SITE_URL =
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://biblioteca-shopify.vercel.app";
  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: "Biblioteca Shopify",
    url: SITE_URL,
    description:
      "Plataforma exclusiva de formação Shopify para clientes da Inês Morais.",
    sameAs: ["https://inesmorais.com"],
    founder: {
      "@type": "Person",
      name: "Inês Morais",
      jobTitle: "Shopify Partner & Web Designer",
      url: "https://inesmorais.com",
    },
    inLanguage: "pt-PT",
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }}
    />
  );
}

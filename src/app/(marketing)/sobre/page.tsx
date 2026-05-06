import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, MessageCircle, Target, Heart } from "lucide-react";

export const metadata: Metadata = {
  title: "Sobre",
  description:
    "Como nasceu a Biblioteca Shopify, a metodologia da Inês Morais e o que torna esta plataforma diferente de qualquer curso massivo.",
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl px-6 py-20">
      <header className="space-y-4">
        <p className="font-display text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Sobre
        </p>
        <h1 className="font-display text-5xl uppercase leading-[1.15] tracking-tight md:text-6xl">
          A formação que não cabia em mais um curso.
        </h1>
        <p className="text-lg text-foreground/70 leading-relaxed">
          A Biblioteca Shopify não é um curso massivo. É a formação contínua
          da Inês Morais — só para quem ela entrega uma loja, parte do
          processo de pôr donos não-técnicos a operar o backoffice com
          confiança.
        </p>
      </header>

      <Section
        icon={Target}
        title="Porque existe"
        body={[
          "A Inês entrega lojas Shopify chave-na-mão a clientes que, na sua maioria, nunca tinham mexido em ecommerce. O problema clássico aparecia depois: a loja arrancava bem, mas dois meses depois o cliente queria mudar um banner, adicionar uma coleção, instalar uma app — e não sabia onde clicar.",
          "Documentação não funciona (ninguém lê). Cursos em PDF não funcionam (ficam por ler). Tutoriais no YouTube em inglês não funcionam (não combinam com o tema da loja). A Biblioteca foi a resposta: vídeos curtos, em português, alinhados com as decisões que a Inês toma em cada projecto.",
        ]}
      />

      <Section
        icon={Heart}
        title="Princípios"
        body={[
          "Curto. Vídeos de 2-5 minutos. Se não cabe, dividimos em dois.",
          "Prático. Zero teoria gratuita. Cada vídeo deixa-te com uma acção concluída.",
          "Em português. PT-PT, com nomes reais de plug-ins, transportadoras, gateways de pagamento.",
          "Sem fluff visual. O conteúdo é a Inês a operar o painel — não slides, não introduções de 30s.",
        ]}
        list
      />

      <Section
        icon={MessageCircle}
        title="As dúvidas mudam tudo"
        body={[
          "A maior diferença está nas perguntas. Em qualquer vídeo da biblioteca podes abrir uma dúvida e a Inês ou a equipa responde — em texto, com screenshots, dentro do mesmo ecrã. Nada de tickets esquecidos, nada de fóruns. Resposta humana.",
          "É também por isso que a plataforma é por convite. Se a Inês não entregou a tua loja, não te conhece o suficiente para responder bem.",
        ]}
      />

      <div className="mt-16 rounded-md border-2 border-ink bg-card p-8 shadow-brutal-sm">
        <p className="font-display text-2xl uppercase tracking-tight">
          Quem é a Inês?
        </p>
        <p className="mt-3 text-foreground/80 leading-relaxed">
          Shopify Partner desde 2019, web designer focada em ecommerce de
          marca. Trabalha com lojas portuguesas em moda, gourmet, beleza e
          design. Entrega o site, ensina o backoffice, fica disponível.
        </p>
        <Link
          href="https://inesmorais.com"
          target="_blank"
          className="mt-5 inline-flex items-center gap-1.5 text-sm underline underline-offset-4"
        >
          Ver portfólio
          <ArrowUpRight className="size-3.5" />
        </Link>
      </div>
    </article>
  );
}

function Section({
  icon: Icon,
  title,
  body,
  list,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string[];
  list?: boolean;
}) {
  return (
    <section className="mt-14">
      <div className="flex items-center gap-3">
        <div className="rounded-md border-2 border-ink/15 bg-card p-2">
          <Icon className="size-4" />
        </div>
        <h2 className="font-display text-2xl uppercase tracking-tight">
          {title}
        </h2>
      </div>
      <div className="mt-4 space-y-4 text-foreground/80 leading-relaxed">
        {list ? (
          <ul className="space-y-2">
            {body.map((p) => (
              <li key={p} className="flex gap-3">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-foreground" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        ) : (
          body.map((p) => <p key={p}>{p}</p>)
        )}
      </div>
    </section>
  );
}

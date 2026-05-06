import type { Metadata } from "next";
import Link from "next/link";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export const metadata: Metadata = {
  title: "Perguntas frequentes",
  description:
    "FAQ da Biblioteca Shopify — acesso, conteúdo, dúvidas, suporte, cancelamento.",
};

const FAQ: { q: string; a: string }[] = [
  {
    q: "Como obtenho acesso?",
    a: "A Biblioteca é exclusiva para clientes da Inês Morais. Quando ela entrega a tua loja Shopify, recebes automaticamente um convite por email. Se não recebeste, fala com a Inês directamente.",
  },
  {
    q: "Quanto custa?",
    a: "O acesso à Biblioteca está incluído no serviço de entrega da loja Shopify pela Inês. Não há mensalidade nem renovação — é vitalício enquanto a tua conta estiver activa.",
  },
  {
    q: "Que conteúdo está disponível?",
    a: "Vídeos curtos (2-5 minutos) sobre como gerir o backoffice Shopify: produtos, coleções, banners, apps essenciais (reviews, fidelização, multi-idioma), pagamentos, envios, e SEO básico. Categorias por área. Vídeos relacionados aparecem automaticamente.",
  },
  {
    q: "Posso fazer perguntas?",
    a: "Sim — em qualquer vídeo. Abres uma dúvida (texto + screenshots se ajudar), e a Inês ou a equipa responde dentro do mesmo ecrã. Sem tickets, sem fóruns. Tempo médio de resposta: 1-2 dias úteis.",
  },
  {
    q: "Há novos vídeos?",
    a: "Sim. A Inês adiciona vídeos sempre que detecta uma dúvida recorrente entre clientes ou quando o Shopify lança funcionalidades novas. A biblioteca cresce contigo.",
  },
  {
    q: "Posso partilhar a conta com alguém?",
    a: "A regra base é uma conta por loja. O acesso é seu — pode partilhar credenciais com a sua equipa interna. Se precisar de múltiplas contas geridas separadamente, fale com a Inês.",
  },
  {
    q: "Em que língua está o conteúdo?",
    a: "Português europeu (PT-PT). Sem dobragens, sem versões. A Inês fala como quem está ao teu lado a operar o painel.",
  },
  {
    q: "Posso descarregar os vídeos?",
    a: "Não. Os vídeos são streaming privado (Bunny.net) — só visíveis dentro da plataforma. Mantém o conteúdo seguro e permite atualizá-lo quando o Shopify muda.",
  },
  {
    q: "E se a minha conta for desactivada?",
    a: "Mantém o histórico (vistas, dúvidas) mas perde acesso à plataforma. Pode ser reactivada a qualquer momento pela Inês — basta contactar.",
  },
  {
    q: "Como apago a minha conta?",
    a: "Envia um email para ines@inesmorais.com a pedir a remoção. Apagamos o teu acesso e dados pessoais; histórico anonimizado pode permanecer para análise interna.",
  },
];

export default function FAQPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-20">
      <header className="space-y-4">
        <p className="font-display text-xs uppercase tracking-[0.2em] text-muted-foreground">
          FAQ
        </p>
        <h1 className="font-display text-5xl uppercase leading-[1.15] tracking-tight md:text-6xl">
          Perguntas frequentes
        </h1>
        <p className="text-lg text-foreground/70">
          Se não respondemos aqui, fala com a Inês directamente.
        </p>
      </header>

      <Accordion type="single" collapsible className="mt-12">
        {FAQ.map((item, i) => (
          <AccordionItem
            key={item.q}
            value={`item-${i}`}
            className="border-b-2 border-ink/10"
          >
            <AccordionTrigger className="font-display text-base uppercase tracking-tight hover:no-underline">
              {item.q}
            </AccordionTrigger>
            <AccordionContent className="text-foreground/80 leading-relaxed">
              {item.a}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      <div className="mt-16 rounded-md border-2 border-ink/15 bg-card p-6">
        <p className="font-display text-lg uppercase tracking-tight">
          Não está aqui?
        </p>
        <p className="mt-2 text-sm text-foreground/70">
          Manda email à Inês — responde directamente.
        </p>
        <Link
          href="mailto:ines@inesmorais.com"
          className="mt-3 inline-flex items-center gap-1.5 text-sm underline underline-offset-4"
        >
          ines@inesmorais.com
        </Link>
      </div>

      <FAQJsonLd />
    </div>
  );
}

function FAQJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

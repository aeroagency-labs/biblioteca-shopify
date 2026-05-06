import { ImageResponse } from "next/og";

export const runtime = "edge";
export const contentType = "image/png";
export const size = { width: 1200, height: 630 };
export const alt = "Biblioteca Shopify — Inês Morais";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#fafaf9",
          padding: "72px",
          fontFamily: "system-ui, -apple-system, sans-serif",
          position: "relative",
        }}
      >
        {/* Decorative grid */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "linear-gradient(to right, rgba(0,0,0,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.05) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            position: "relative",
            zIndex: 1,
          }}
        >
          <div
            style={{
              fontSize: 32,
              fontWeight: 800,
              letterSpacing: "0.02em",
              color: "#0E0E0E",
              display: "flex",
              alignItems: "center",
            }}
          >
            BIBLIOTECA
            <span
              style={{
                marginLeft: 8,
                background: "#D9F23C",
                padding: "4px 12px",
                color: "#0E0E0E",
              }}
            >
              SHOPIFY
            </span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            position: "relative",
            zIndex: 1,
          }}
        >
          <div
            style={{
              fontSize: 96,
              fontWeight: 900,
              lineHeight: 1,
              letterSpacing: "-0.02em",
              textTransform: "uppercase",
              color: "#0E0E0E",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span>Formação Shopify.</span>
            <span style={{ display: "flex", alignItems: "center" }}>
              Em direto com a{" "}
              <span
                style={{
                  marginLeft: 16,
                  background: "#D9F23C",
                  padding: "0 16px",
                  color: "#0E0E0E",
                }}
              >
                Inês.
              </span>
            </span>
          </div>
          <p
            style={{
              marginTop: 32,
              fontSize: 28,
              color: "rgba(14,14,14,0.7)",
              maxWidth: 900,
            }}
          >
            Plataforma exclusiva de formação Shopify para clientes da Inês
            Morais. Vídeos curtos, dúvidas em direto, em português.
          </p>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 18,
            color: "rgba(14,14,14,0.5)",
            position: "relative",
            zIndex: 1,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
          }}
        >
          <span>biblioteca-shopify</span>
          <span>inesmorais.com</span>
        </div>
      </div>
    ),
    { ...size },
  );
}

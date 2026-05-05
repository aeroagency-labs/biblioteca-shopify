"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Save, Star, Palette, Megaphone } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

const SETTING_KEYS = ["brand.color", "brand.tagline", "app.notice"] as const;

export function SettingsView() {
  const settings = useQuery(api.settings.getMany, { keys: [...SETTING_KEYS] });
  const videos = useQuery(api.videos.list, { onlyPublished: false });

  if (settings === undefined || videos === undefined) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full rounded-md" />
        <Skeleton className="h-48 w-full rounded-md" />
      </div>
    );
  }

  const welcomeVideo = videos.find((v) => v.isWelcome) ?? null;

  return (
    <div className="space-y-8">
      <WelcomeVideoCard
        videos={videos}
        currentWelcomeId={welcomeVideo?._id ?? null}
      />
      <BrandCard
        color={(settings["brand.color"] as string | null) ?? ""}
        tagline={(settings["brand.tagline"] as string | null) ?? ""}
      />
      <NoticeCard notice={(settings["app.notice"] as string | null) ?? ""} />
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-md border-2 border-ink/15 bg-card p-6 shadow-brutal-sm">
      <header className="flex items-start gap-3">
        <div className="rounded-md border-2 border-ink/15 bg-background p-2">
          <Icon className="size-4" />
        </div>
        <div>
          <h2 className="font-display text-xl uppercase tracking-tight">
            {title}
          </h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </header>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function WelcomeVideoCard({
  videos,
  currentWelcomeId,
}: {
  videos: NonNullable<
    ReturnType<typeof useQuery<typeof api.videos.list>>
  >;
  currentWelcomeId: Id<"videos"> | null;
}) {
  const update = useMutation(api.videos.update);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Id<"videos"> | null>(
    currentWelcomeId,
  );

  const published = videos.filter((v) => v.isPublished);

  async function save() {
    setSelecting(true);
    try {
      // Marcar o seleccionado e desmarcar os anteriores em série
      if (selected) {
        await update({ videoId: selected, isWelcome: true });
      } else if (currentWelcomeId) {
        await update({ videoId: currentWelcomeId, isWelcome: false });
      }
      toast.success("Vídeo de boas-vindas actualizado");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro");
    } finally {
      setSelecting(false);
    }
  }

  return (
    <Section
      icon={Star}
      title="Vídeo de boas-vindas"
      description="O vídeo destacado na homepage do cliente. Apenas um pode estar marcado de cada vez."
    >
      {published.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Ainda não há vídeos publicados para escolher.
        </p>
      ) : (
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[260px]">
            <Select
              value={selected ?? "_none"}
              onValueChange={(v) =>
                setSelected(v === "_none" ? null : (v as Id<"videos">))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Sem vídeo de boas-vindas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="_none">Sem vídeo de boas-vindas</SelectItem>
                {published.map((v) => (
                  <SelectItem key={v._id} value={v._id}>
                    {v.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            onClick={save}
            disabled={selecting || selected === currentWelcomeId}
            className="shadow-brutal-sm"
          >
            <Save className="size-4 mr-1" />
            Guardar
          </Button>
        </div>
      )}
    </Section>
  );
}

function BrandCard({ color, tagline }: { color: string; tagline: string }) {
  const setSetting = useMutation(api.settings.set);
  const [colorVal, setColorVal] = useState(color);
  const [taglineVal, setTaglineVal] = useState(tagline);
  const [saving, setSaving] = useState(false);

  const dirty = colorVal !== color || taglineVal !== tagline;

  async function save() {
    setSaving(true);
    try {
      await Promise.all([
        colorVal !== color
          ? setSetting({ key: "brand.color", value: colorVal })
          : Promise.resolve(),
        taglineVal !== tagline
          ? setSetting({ key: "brand.tagline", value: taglineVal })
          : Promise.resolve(),
      ]);
      toast.success("Branding actualizado");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Section
      icon={Palette}
      title="Branding"
      description="Detalhes pequenos da marca usados em vários sítios da app."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-xs uppercase tracking-wider text-muted-foreground">
            Cor de destaque (CSS)
          </label>
          <div className="mt-1 flex gap-2">
            <Input
              value={colorVal}
              onChange={(e) => setColorVal(e.target.value)}
              placeholder="oklch(0.93 0.205 117)"
            />
            <span
              className="size-9 shrink-0 rounded-md border-2 border-ink/15"
              style={{
                background: colorVal || "var(--neon)",
              }}
              aria-hidden
            />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Aceita qualquer valor CSS válido. Default: lime/yellow neon.
          </p>
        </div>
        <div>
          <label className="text-xs uppercase tracking-wider text-muted-foreground">
            Tagline (opcional)
          </label>
          <Input
            className="mt-1"
            value={taglineVal}
            onChange={(e) => setTaglineVal(e.target.value)}
            placeholder="Backoffice Shopify simplificado"
          />
        </div>
      </div>
      <Button
        onClick={save}
        disabled={!dirty || saving}
        className="mt-5 shadow-brutal-sm"
      >
        <Save className="size-4 mr-1" />
        Guardar
      </Button>
    </Section>
  );
}

function NoticeCard({ notice }: { notice: string }) {
  const setSetting = useMutation(api.settings.set);
  const remove = useMutation(api.settings.remove);
  const [val, setVal] = useState(notice);
  const [saving, setSaving] = useState(false);

  return (
    <Section
      icon={Megaphone}
      title="Aviso global"
      description="Banner curto que aparece a todos os clientes. Útil para manutenções, novos vídeos, alterações de stack."
    >
      <Textarea
        value={val}
        onChange={(e) => setVal(e.target.value)}
        placeholder="Ex: Novo vídeo sobre desconto automático já no ar."
        rows={3}
      />
      <div className="mt-3 flex gap-2">
        <Button
          onClick={async () => {
            setSaving(true);
            try {
              if (val.trim()) {
                await setSetting({ key: "app.notice", value: val.trim() });
                toast.success("Aviso publicado");
              } else {
                await remove({ key: "app.notice" });
                toast.success("Aviso removido");
              }
            } catch (e) {
              toast.error(e instanceof Error ? e.message : "Erro");
            } finally {
              setSaving(false);
            }
          }}
          disabled={saving || val === notice}
          className="shadow-brutal-sm"
        >
          <Save className="size-4 mr-1" />
          Guardar
        </Button>
        {notice && (
          <Button
            variant="outline"
            onClick={async () => {
              setVal("");
              await remove({ key: "app.notice" });
              toast.success("Aviso removido");
            }}
            disabled={saving}
          >
            Remover
          </Button>
        )}
      </div>
    </Section>
  );
}

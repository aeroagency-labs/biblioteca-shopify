"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";

/**
 * Bunny Stream API — listagem de vídeos da library.
 *
 * Necessita 2 env vars no Convex deployment:
 *   npx convex env set BUNNY_STREAM_API_KEY <key>
 *   npx convex env set BUNNY_LIBRARY_ID <library-id>   (opcional — fallback NEXT_PUBLIC_BUNNY_LIBRARY_ID)
 *
 * Decisão: action (Node runtime) e não query — porque chama API externa.
 *
 * Reference: https://docs.bunny.net/reference/video_list
 */

type BunnyVideo = {
  guid: string;
  title: string;
  dateUploaded: string;
  length: number;
  status: number; // 0..8 — 4 = Finished
  thumbnailFileName: string;
  videoLibraryId: number;
  width?: number;
  height?: number;
  views?: number;
  storageSize?: number;
};

type BunnyListResponse = {
  items: BunnyVideo[];
  totalItems: number;
  currentPage: number;
  itemsPerPage: number;
};

const STATUS_LABELS: Record<number, string> = {
  0: "Criado",
  1: "Carregado",
  2: "A processar",
  3: "A transcodar",
  4: "Pronto",
  5: "Erro",
  6: "Falhou upload",
  7: "JIT segmenting",
  8: "JIT playlists",
};

function libraryId() {
  const id =
    process.env.BUNNY_LIBRARY_ID ?? process.env.NEXT_PUBLIC_BUNNY_LIBRARY_ID;
  if (!id) {
    throw new Error(
      "BUNNY_LIBRARY_ID (ou NEXT_PUBLIC_BUNNY_LIBRARY_ID) não definida no Convex env",
    );
  }
  return id;
}

function apiKey() {
  const key = process.env.BUNNY_STREAM_API_KEY;
  if (!key) {
    throw new Error(
      "BUNNY_STREAM_API_KEY não definida no Convex env. Corre `npx convex env set BUNNY_STREAM_API_KEY <key>`",
    );
  }
  return key;
}

function cdnHostname() {
  return (
    process.env.BUNNY_CDN_HOSTNAME ??
    process.env.NEXT_PUBLIC_BUNNY_CDN_HOSTNAME ??
    null
  );
}

function thumbnailUrl(video: BunnyVideo): string | null {
  const host = cdnHostname();
  if (!host || !video.thumbnailFileName) return null;
  return `https://${host}/${video.guid}/${video.thumbnailFileName}`;
}

type LibraryVideosResult = {
  items: Array<{
    guid: string;
    title: string;
    dateUploaded: string;
    length: number;
    status: number;
    statusLabel: string;
    thumbnailUrl: string | null;
    width: number | null;
    height: number | null;
    views: number | null;
    alreadyImported: boolean;
  }>;
  totalItems: number;
  currentPage: number;
  itemsPerPage: number;
  libraryId: string;
};

/**
 * Lista vídeos da library Bunny + cruza com vídeos já importados em Convex
 * para o admin saber quais ainda não estão na plataforma.
 */
export const listLibraryVideos = action({
  args: {
    page: v.optional(v.number()),
    perPage: v.optional(v.number()),
  },
  returns: v.object({
    items: v.array(
      v.object({
        guid: v.string(),
        title: v.string(),
        dateUploaded: v.string(),
        length: v.number(),
        status: v.number(),
        statusLabel: v.string(),
        thumbnailUrl: v.union(v.string(), v.null()),
        width: v.union(v.number(), v.null()),
        height: v.union(v.number(), v.null()),
        views: v.union(v.number(), v.null()),
        alreadyImported: v.boolean(),
      }),
    ),
    totalItems: v.number(),
    currentPage: v.number(),
    itemsPerPage: v.number(),
    libraryId: v.string(),
  }),
  handler: async (ctx, args): Promise<LibraryVideosResult> => {
    // Auth: só admin
    const user = await ctx.runQuery(api.users.current);
    if (!user || user.role !== "admin") {
      throw new Error("Apenas admin");
    }

    const lib = libraryId();
    const page = args.page ?? 1;
    const perPage = Math.min(args.perPage ?? 100, 100);

    const url = `https://video.bunnycdn.com/library/${lib}/videos?page=${page}&itemsPerPage=${perPage}&orderBy=date`;

    const res = await fetch(url, {
      headers: {
        AccessKey: apiKey(),
        Accept: "application/json",
      },
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(
        `Bunny API ${res.status}: ${text.slice(0, 200) || res.statusText}`,
      );
    }

    const data = (await res.json()) as BunnyListResponse;

    // Cruza com vídeos já em Convex para marcar duplicados
    const importedGuids = new Set<string>(
      (await ctx.runQuery(api.bunnyHelpers.listImportedGuids)) ?? [],
    );

    return {
      items: data.items.map((v) => ({
        guid: v.guid,
        title: v.title,
        dateUploaded: v.dateUploaded,
        length: v.length,
        status: v.status,
        statusLabel: STATUS_LABELS[v.status] ?? `Status ${v.status}`,
        thumbnailUrl: thumbnailUrl(v),
        width: v.width ?? null,
        height: v.height ?? null,
        views: v.views ?? null,
        alreadyImported: importedGuids.has(v.guid),
      })),
      totalItems: data.totalItems,
      currentPage: data.currentPage,
      itemsPerPage: data.itemsPerPage,
      libraryId: lib,
    };
  },
});

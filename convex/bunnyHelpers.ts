import { query } from "./_generated/server";

/**
 * Helpers chamados pelas actions Node-runtime de `bunny.ts`.
 * Separado para evitar mistura de runtimes no mesmo módulo.
 */

export const listImportedGuids = query({
  args: {},
  handler: async (ctx): Promise<string[]> => {
    const user = await ctx.auth.getUserIdentity();
    if (!user) return [];

    const videos = await ctx.db.query("videos").collect();
    return videos.map((v) => v.bunnyVideoId);
  },
});

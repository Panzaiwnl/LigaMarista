import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Midia, PostInstagram } from "@/lib/media/media-service";
import { agruparPorJogo, vincularVideos, type VideoJogo } from "@/lib/media/videos";
import { createMediaService } from "./container";
import { getLiga } from "./liga";

export const TAG_MIDIA = "midia";

/** Vídeos e posts do campeonato. Qualquer falha resulta em listas vazias, nunca em erro de página. */
export async function getMidia(): Promise<Midia> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 1800, expire: 86_400 });
  cacheTag(TAG_MIDIA);
  try {
    return await createMediaService().carregar();
  } catch {
    return { videos: [], posts: [], avisos: [] };
  }
}

export interface MidiaPorJogo {
  videos: Record<string, VideoJogo>;
  posts: Record<string, PostInstagram[]>;
}

/** Mídia indexada pelo id do jogo. */
export async function getMidiaPorJogo(): Promise<MidiaPorJogo> {
  const [midia, liga] = await Promise.all([getMidia(), getLiga()]);
  return {
    videos: Object.fromEntries(vincularVideos(midia.videos, liga.jogos)),
    posts: Object.fromEntries(agruparPorJogo(midia.posts, liga.jogos)),
  };
}

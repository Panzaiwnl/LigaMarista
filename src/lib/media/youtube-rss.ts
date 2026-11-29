import { z } from "zod";
import type { Fetcher } from "../sheets/gviz/client";
import type { Video, VideoSource } from "./videos";

const ID_VIDEO = /^[A-Za-z0-9_-]{6,20}$/;

const videoSchema = z.object({
  id: z.string().regex(ID_VIDEO),
  titulo: z.string().min(1),
  publicadoEm: z.string().min(10),
});

const desescapar = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

/** Parser puro do feed Atom do YouTube (só os campos que usamos). */
export function parseYoutubeFeed(xml: string): Video[] {
  const out: Video[] = [];
  for (const [, entrada] of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const r = videoSchema.safeParse({
      id: entrada.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1],
      titulo: desescapar(entrada.match(/<title>([^<]*)<\/title>/)?.[1] ?? ""),
      publicadoEm: entrada.match(/<published>([^<]+)<\/published>/)?.[1],
    });
    if (!r.success) continue;
    out.push({
      ...r.data,
      url: `https://www.youtube.com/watch?v=${r.data.id}`,
      miniatura: `https://i.ytimg.com/vi/${r.data.id}/hqdefault.jpg`,
    });
  }
  return out;
}

/**
 * Feed RSS público do canal: gratuito e sem chave, mas limitado aos 15 vídeos mais recentes.
 * Para o histórico completo, uma fonte com a YouTube Data API pode implementar VideoSource.
 */
export class YoutubeRssSource implements VideoSource {
  constructor(
    private readonly channelId: string,
    private readonly fetcher: Fetcher,
  ) {}

  async listar(): Promise<Video[]> {
    const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(this.channelId)}`;
    const res = await this.fetcher(url);
    if (!res.ok) throw new Error(`YouTube RSS respondeu HTTP ${res.status}`);
    return parseYoutubeFeed(await res.text());
  }
}

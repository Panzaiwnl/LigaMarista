import { z } from "zod";
import type { Fetcher } from "../sheets/gviz/client";
import { urlYoutube } from "./links";

/** Busca de título de vídeo (DIP: a implementação real usa o oEmbed público do YouTube). */
export interface TituloVideoSource {
  titulo(id: string): Promise<string | null>;
}

const oembedSchema = z.object({ title: z.string().min(1) });

/** oEmbed oficial do YouTube: público e sem chave. Vídeo privado/removido → null. */
export class YoutubeOembed implements TituloVideoSource {
  constructor(private readonly fetcher: Fetcher) {}

  async titulo(id: string): Promise<string | null> {
    try {
      const res = await this.fetcher(
        `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(urlYoutube(id))}`,
      );
      if (!res.ok) return null;
      const r = oembedSchema.safeParse(JSON.parse(await res.text()));
      return r.success ? r.data.title : null;
    } catch {
      return null;
    }
  }
}

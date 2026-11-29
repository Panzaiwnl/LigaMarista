import type { Aviso } from "../domain/types";
import type { SheetClient } from "../sheets/client";
import { loadSource } from "../sheets/source";
import { midiaSource } from "../sheets/tabs/midia";
import { miniaturaYoutube, urlInstagram, urlYoutube } from "./links";
import type { ReferenciaJogo, VideoJogo, VideoSource } from "./videos";
import { enriquecer, lerTituloVideo } from "./videos";
import type { TituloVideoSource } from "./youtube-oembed";

export interface PostInstagram extends ReferenciaJogo {
  id: string;
  formato: "p" | "reel";
  url: string;
  /** Linha na aba Mídia (linhas de baixo = mais recentes). */
  linha: number;
}

export interface Midia {
  /** Recentes do RSS primeiro, depois os colados na planilha (sem repetir). */
  videos: VideoJogo[];
  /** Mais recentes primeiro. */
  posts: PostInstagram[];
  avisos: Aviso[];
}

/** Quantos títulos buscar em paralelo no oEmbed (gentil com o YouTube). */
const LOTE_OEMBED = 8;

/**
 * Junta as fontes de mídia sem chaves de API:
 * - RSS do canal (15 vídeos mais recentes);
 * - aba opcional "Mídia" da planilha (links de YouTube e Instagram colados pela organização).
 * Cada fonte que falhar vira aviso; o resto continua.
 */
export class MediaService {
  constructor(
    private readonly planilha: SheetClient,
    private readonly rss: VideoSource,
    private readonly titulos: TituloVideoSource,
  ) {}

  async carregar(): Promise<Midia> {
    const avisos: Aviso[] = [];
    const [doRss, daPlanilha] = await Promise.all([
      this.rss.listar().then(enriquecer).catch((e: unknown) => {
        avisos.push({ aba: "YouTube", mensagem: e instanceof Error ? e.message : "feed indisponível" });
        return [] as VideoJogo[];
      }),
      loadSource(this.planilha, midiaSource)
        .then((r) => (avisos.push(...r.avisos), r.data))
        // Aba ainda não criada (ou com outro formato): o site segue só com o RSS.
        .catch(() => []),
    ]);

    const porId = new Map(doRss.map((v) => [v.id, v]));
    const extras: VideoJogo[] = [];
    const semTitulo = daPlanilha.filter((m) => m.tipo === "youtube" && !porId.has(m.id));

    // Títulos dos vídeos que não estão no RSS, em lotes.
    const titulos = new Map<string, string | null>();
    for (let i = 0; i < semTitulo.length; i += LOTE_OEMBED) {
      const lote = semTitulo.slice(i, i + LOTE_OEMBED);
      const r = await Promise.all(lote.map((m) => this.titulos.titulo(m.id)));
      lote.forEach((m, k) => titulos.set(m.id, r[k]));
    }

    for (const m of daPlanilha) {
      if (m.tipo !== "youtube") continue;
      const doFeed = porId.get(m.id);
      // O que a organização escreveu na planilha tem prioridade sobre o título.
      const referenciaPlanilha = { timeA: m.timeA, timeB: m.timeB, dia: m.dia };
      if (doFeed) {
        if (m.timeA && m.timeB) Object.assign(doFeed, { timeA: m.timeA, timeB: m.timeB, dia: m.dia ?? doFeed.dia });
        continue;
      }
      if (extras.some((v) => v.id === m.id)) continue;
      const titulo = titulos.get(m.id) ?? null;
      if (titulo === null && !(m.timeA && m.timeB)) {
        avisos.push({ aba: "Mídia", mensagem: `Linha ${m.linha}: vídeo indisponível ou privado.` });
        continue;
      }
      const doTitulo = titulo ? lerTituloVideo(titulo) : { timeA: null, timeB: null, dia: null };
      extras.push({
        id: m.id,
        titulo: titulo ?? "Vídeo do jogo",
        publicadoEm: "",
        url: urlYoutube(m.id),
        miniatura: miniaturaYoutube(m.id),
        timeA: referenciaPlanilha.timeA ?? doTitulo.timeA,
        timeB: referenciaPlanilha.timeB ?? doTitulo.timeB,
        dia: referenciaPlanilha.dia ?? doTitulo.dia,
      });
    }

    const posts = daPlanilha
      .flatMap((m) =>
        m.tipo === "instagram"
          ? [{ id: m.id, formato: m.formato, url: urlInstagram(m.id, m.formato), linha: m.linha, timeA: m.timeA, timeB: m.timeB, dia: m.dia }]
          : [],
      )
      .filter((p, i, arr) => arr.findIndex((o) => o.id === p.id) === i)
      .sort((a, b) => b.linha - a.linha);

    return { videos: [...doRss, ...extras], posts, avisos };
  }
}

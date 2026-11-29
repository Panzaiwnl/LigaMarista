import { describe, expect, it } from "vitest";
import type { Jogo } from "../domain/types";
import { enriquecer, lerTituloVideo, vincularVideos } from "./videos";
import { parseYoutubeFeed, YoutubeRssSource } from "./youtube-rss";

const FEED = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns="http://www.w3.org/2005/Atom">
 <title>Canal</title>
 <entry>
  <yt:videoId>iweV_y_XDOw</yt:videoId>
  <title>MARISTA LEAGUE 2026 - México x França (17/10/2026)</title>
  <published>2026-11-03T12:00:00+00:00</published>
 </entry>
 <entry>
  <yt:videoId>zG3SVayuahs</yt:videoId>
  <title>MARISTA LEAGUE 2026 - Argentina 3x1 Gana (13/09/2026)</title>
  <published>2026-09-17T12:00:00+00:00</published>
 </entry>
 <entry>
  <yt:videoId>abcdefghijk</yt:videoId>
  <title>Bastidores &amp; resenha</title>
  <published>2026-08-01T12:00:00+00:00</published>
 </entry>
 <entry><title>sem id</title></entry>
</feed>`;

const jogo = (id: string, m: string, v: string, dia: string): Jogo =>
  ({ id, mandante: m, visitante: v, dia, linha: 1, fase: "liga" }) as unknown as Jogo;

describe("títulos dos vídeos", () => {
  it("lê times e data, com ou sem placar e sem acentos", () => {
    expect(lerTituloVideo("MARISTA LEAGUE 2026 - Uzbequistão x Argentina (18/10/2026)")).toEqual({ timeA: "UZB", timeB: "ARG", dia: "2026-10-18" });
    expect(lerTituloVideo("MARISTA LEAGUE 2026 - Catar 5x3 EUA (12/09/2026)")).toEqual({ timeA: "CAT", timeB: "EUA", dia: "2026-09-12" });
    expect(lerTituloVideo("MARISTA LEAGUE 2026 - Mexico x Holanda (03/10/2026)")).toMatchObject({ timeA: "MEX", timeB: "HOL" });
    expect(lerTituloVideo("Bastidores da final")).toEqual({ timeA: null, timeB: null, dia: null });
  });
});

describe("feed do YouTube", () => {
  it("extrai vídeos válidos e ignora entradas quebradas", () => {
    const videos = parseYoutubeFeed(FEED);
    expect(videos.map((v) => v.id)).toEqual(["iweV_y_XDOw", "zG3SVayuahs", "abcdefghijk"]);
    expect(videos[2].titulo).toBe("Bastidores & resenha");
    expect(videos[0]).toMatchObject({
      url: "https://www.youtube.com/watch?v=iweV_y_XDOw",
      miniatura: "https://i.ytimg.com/vi/iweV_y_XDOw/hqdefault.jpg",
    });
  });

  it("a fonte RSS usa o canal informado e falha com HTTP de erro", async () => {
    const urls: string[] = [];
    const ok = new YoutubeRssSource("UC123", async (u) => (urls.push(u), { ok: true, status: 200, text: async () => FEED }));
    expect(await ok.listar()).toHaveLength(3);
    expect(urls[0]).toBe("https://www.youtube.com/feeds/videos.xml?channel_id=UC123");
    const erro = new YoutubeRssSource("UC123", async () => ({ ok: false, status: 404, text: async () => "" }));
    await expect(erro.listar()).rejects.toThrow(/404/);
  });
});

describe("vínculo vídeo ↔ jogo", () => {
  it("liga pelo par de times em qualquer ordem e pela data do título", () => {
    const videos = enriquecer(parseYoutubeFeed(FEED));
    const jogos = [
      jogo("t1-mex-fra", "MEX", "FRA", "2026-04-10"), // mesmo confronto, outra data
      jogo("t2-mex-fra", "MEX", "FRA", "2026-10-17"),
      jogo("t2-arg-gan", "ARG", "GAN", "2026-09-13"),
    ];
    const mapa = vincularVideos(videos, jogos);
    expect(mapa.get("t2-mex-fra")?.id).toBe("iweV_y_XDOw");
    expect(mapa.get("t2-arg-gan")?.id).toBe("zG3SVayuahs");
    expect(mapa.has("t1-mex-fra")).toBe(false);
  });

  it("tolera data trocada por até 2 dias, mas não mais", () => {
    const [v] = enriquecer(parseYoutubeFeed(FEED));
    expect(vincularVideos([v], [jogo("a", "FRA", "MEX", "2026-10-18")]).get("a")?.id).toBe(v.id);
    expect(vincularVideos([v], [jogo("b", "FRA", "MEX", "2026-10-25")]).size).toBe(0);
  });
});

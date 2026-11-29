import { describe, expect, it } from "vitest";
import { parseDataBr } from "../domain/dates";
import type { Jogo } from "../domain/types";
import { parseFixture } from "../sheets/__fixtures__";
import { InMemorySheetClient } from "../sheets/memory-client";
import { assertQueryAllowed, PolicyEnforcingSheetClient } from "../sheets/privacy";
import { midiaSource } from "../sheets/tabs/midia";
import { parseLinkMidia } from "./links";
import { MediaService } from "./media-service";
import { agruparPorJogo, type Video } from "./videos";

const MIDIA = `Link,Confronto,Data do jogo
https://www.instagram.com/p/DAbc123xyz/,Brasil x México,07/03/2026
https://www.instagram.com/maristaleagueoficial/reel/RRee11_/,,
https://youtu.be/AAAAAAAAAAA,,
https://www.youtube.com/watch?v=BBBBBBBBBBB&t=10,FRA x KOR,08/03/26
https://www.youtube.com/watch?v=iweV_y_XDOw,,
https://exemplo.com/malicioso,,
`;

const RSS: Video[] = [
  {
    id: "iweV_y_XDOw",
    titulo: "MARISTA LEAGUE 2026 - México x França (17/10/2026)",
    publicadoEm: "2026-11-03T12:00:00+00:00",
    url: "https://www.youtube.com/watch?v=iweV_y_XDOw",
    miniatura: "https://i.ytimg.com/vi/iweV_y_XDOw/hqdefault.jpg",
  },
];

const servico = (opts: { sheets?: Record<string, string>; rssFalha?: boolean } = {}) => {
  const consultas: string[] = [];
  const oembed = {
    async titulo(id: string) {
      consultas.push(id);
      return id === "AAAAAAAAAAA" ? "MARISTA LEAGUE 2026 - Argentina x Gana (13/09/2026)" : null;
    },
  };
  const rss = { listar: async () => (opts.rssFalha ? Promise.reject(new Error("RSS fora")) : RSS) };
  const client = new PolicyEnforcingSheetClient(new InMemorySheetClient(opts.sheets ?? { Mídia: MIDIA }));
  return { svc: new MediaService(client, rss, oembed), consultas };
};

describe("links de mídia", () => {
  it("reconhece YouTube e Instagram em vários formatos", () => {
    expect(parseLinkMidia("https://youtu.be/AAAAAAAAAAA")).toEqual({ tipo: "youtube", id: "AAAAAAAAAAA" });
    expect(parseLinkMidia("https://m.youtube.com/watch?v=BBBBBBBBBBB&t=1")).toEqual({ tipo: "youtube", id: "BBBBBBBBBBB" });
    expect(parseLinkMidia("https://www.youtube.com/shorts/CCCCCCCCCCC")).toEqual({ tipo: "youtube", id: "CCCCCCCCCCC" });
    expect(parseLinkMidia("https://www.instagram.com/p/DAbc123xyz/?img_index=1")).toEqual({ tipo: "instagram", id: "DAbc123xyz", formato: "p" });
    expect(parseLinkMidia("https://instagram.com/reels/XyZ12345/")).toEqual({ tipo: "instagram", id: "XyZ12345", formato: "reel" });
  });

  it("recusa qualquer outro endereço ou id malformado", () => {
    for (const u of [
      "https://exemplo.com/p/abc",
      "javascript:alert(1)",
      "https://youtube.com.evil.com/watch?v=AAAAAAAAAAA",
      "https://youtu.be/curto",
      "https://www.instagram.com/maristaleagueoficial/",
      "não é link",
    ]) {
      expect(parseLinkMidia(u), u).toBeNull();
    }
  });

  it("lê datas dd/mm/aaaa e dd/mm/aa", () => {
    expect(parseDataBr("07/03/2026")).toBe("2026-03-07");
    expect(parseDataBr("8/3/26")).toBe("2026-03-08");
    expect(parseDataBr("32/01/2026")).toBeNull();
  });
});

describe("aba Mídia", () => {
  it("só pode ler as colunas A–C", () => {
    expect(() => assertQueryAllowed({ sheet: "Mídia", columns: ["A", "B", "C"] })).not.toThrow();
    expect(() => assertQueryAllowed({ sheet: "Mídia", columns: ["D"] })).toThrow();
  });

  it("lê links, confronto e data e avisa sobre links estranhos", async () => {
    const { data, avisos } = await parseFixture(midiaSource, MIDIA);
    expect(data).toHaveLength(5);
    expect(data[0]).toMatchObject({ tipo: "instagram", id: "DAbc123xyz", timeA: "BRA", timeB: "MEX", dia: "2026-03-07" });
    expect(data[3]).toMatchObject({ tipo: "youtube", id: "BBBBBBBBBBB", timeA: "FRA", timeB: "KOR", dia: "2026-03-08" });
    expect(avisos).toEqual([{ aba: "Mídia", mensagem: "Linha 7: link não reconhecido (use YouTube ou Instagram)." }]);
  });
});

describe("MediaService", () => {
  it("junta RSS e planilha sem repetir e busca títulos só quando precisa", async () => {
    const { svc, consultas } = servico();
    const m = await svc.carregar();
    expect(m.videos.map((v) => v.id)).toEqual(["iweV_y_XDOw", "AAAAAAAAAAA", "BBBBBBBBBBB"]);
    // iweV… já veio do RSS: não consulta oEmbed
    expect(consultas.sort()).toEqual(["AAAAAAAAAAA", "BBBBBBBBBBB"]);
    expect(m.videos[1]).toMatchObject({ timeA: "ARG", timeB: "GAN", dia: "2026-09-13", titulo: expect.stringContaining("Argentina") });
    // Sem título (oEmbed falhou), mas a planilha disse o confronto: entra assim mesmo
    expect(m.videos[2]).toMatchObject({ titulo: "Vídeo do jogo", timeA: "FRA", timeB: "KOR", dia: "2026-03-08" });
  });

  it("lista posts do Instagram dos mais recentes para os mais antigos", async () => {
    const m = await servico().svc.carregar();
    expect(m.posts.map((p) => [p.id, p.formato, p.url])).toEqual([
      ["RRee11_", "reel", "https://www.instagram.com/reel/RRee11_/"],
      ["DAbc123xyz", "p", "https://www.instagram.com/p/DAbc123xyz/"],
    ]);
  });

  it("sem a aba Mídia, segue só com o RSS; sem RSS, segue com a planilha", async () => {
    const semAba = await servico({ sheets: {} }).svc.carregar();
    expect(semAba.videos.map((v) => v.id)).toEqual(["iweV_y_XDOw"]);
    expect(semAba.posts).toEqual([]);

    const semRss = await servico({ rssFalha: true }).svc.carregar();
    // iweV… não tem título (oEmbed simulado devolve null) nem confronto na planilha: vira aviso
    expect(semRss.videos.map((v) => v.id)).toEqual(["AAAAAAAAAAA", "BBBBBBBBBBB"]);
    expect(semRss.avisos.map((a) => a.aba)).toEqual(expect.arrayContaining(["YouTube", "Mídia"]));
  });

  it("agrupa vários posts no mesmo jogo", async () => {
    const m = await servico().svc.carregar();
    const jogos = [{ id: "t1-r1-bra-mex", mandante: "BRA", visitante: "MEX", dia: "2026-03-07" }] as unknown as Jogo[];
    const extra = { ...m.posts[1], id: "OUTRO1" };
    const mapa = agruparPorJogo([...m.posts, extra], jogos);
    expect(mapa.get("t1-r1-bra-mex")?.map((p) => p.id)).toEqual(["DAbc123xyz", "OUTRO1"]);
  });
});

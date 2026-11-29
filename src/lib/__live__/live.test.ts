/**
 * Verificação contra a planilha real (npm run test:live). Imprime só contagens e avisos
 * — nunca linhas de dados — e confere que o cálculo bate com a Classificação oficial.
 */
import { describe, expect, it } from "vitest";
import { calcularClassificacao } from "../domain/standings";
import { TIMES } from "../domain/teams";
import { LeagueService } from "../league/league-service";
import { GvizSheetClient } from "../sheets/gviz/client";
import { PolicyEnforcingSheetClient } from "../sheets/privacy";

const ID = process.env.SHEET_ID ?? "1Rq984xiApTZHJvNf6X0ziq3lIBoAVCyKzcBA-ADBJYc";

describe("planilha real", () => {
  it("carrega e é consistente", { timeout: 60_000 }, async () => {
    const client = new PolicyEnforcingSheetClient(new GvizSheetClient(ID, (url) => fetch(url)));
    const liga = await new LeagueService(client).carregar();

    const porFase = liga.jogos.reduce<Record<string, number>>((acc, j) => {
      const k = `${j.copa ?? "-"}/${j.fase}`;
      acc[k] = (acc[k] ?? 0) + 1;
      return acc;
    }, {});
    console.log("jogos por fase", porFase);
    console.log("chaves", liga.chaves.map((c) => `${c.copa} ${c.fase} ${c.timeA}x${c.timeB} ${c.golsA ?? ""}${c.penaltisA !== null ? `(${c.penaltisA})` : ""}-${c.golsB ?? ""}${c.penaltisB !== null ? `(${c.penaltisB})` : ""} ${c.jogoId ? "✓" : "✗"}`));
    console.log("atletas", liga.atletas.length, "inscritos", liga.atletas.filter((a) => a.inscrito).length);
    console.log("súmulas", liga.sumulas.length, "sem jogo", liga.sumulas.filter((s) => !s.jogoId).length);
    console.log("estatísticas", liga.estatisticas.length, "suspensões", liga.suspensoes.length,
      liga.suspensoes.reduce<Record<string, number>>((a, s) => ((a[s.situacao] = (a[s.situacao] ?? 0) + 1), a), {}));
    console.log("avisos", liga.avisos.length);
    for (const a of liga.avisos) console.log(`  [${a.aba}] ${a.mensagem}`);

    const calc = calcularClassificacao(liga.jogos, TIMES.map((t) => t.id));
    for (const oficial of liga.classificacao) {
      const c = calc.find((l) => l.time === oficial.time)!;
      expect({ t: c.time, p: c.pontos, j: c.jogos, gp: c.golsPro, gc: c.golsContra }).toEqual({
        t: oficial.time, p: oficial.pontos, j: oficial.jogos, gp: oficial.golsPro, gc: oficial.golsContra,
      });
    }
    // Nenhum dado pessoal no agregado.
    expect(JSON.stringify(liga)).not.toMatch(/\d{3}\.\d{3}\.\d{3}-\d{2}|@[a-z0-9-]+\.[a-z]/i);
  });
});

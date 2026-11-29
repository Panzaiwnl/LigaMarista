import { proximaRodada, ultimosResultados } from "../domain/schedule";
import type { Jogo, Liga } from "../domain/types";
import { locais, rotuloDoJogo } from "./format";

export interface DiaDeJogos {
  dia: string;
  jogos: Jogo[];
}

export interface HomeView {
  proxima: {
    titulo: string;
    dias: DiaDeJogos[];
    locais: string[];
    /** Primeiro jogo com horário, para a contagem regressiva. */
    inicio: string | null;
  } | null;
  ultimos: { titulo: string; dias: DiaDeJogos[] } | null;
}

function porDia(jogos: readonly Jogo[]): DiaDeJogos[] {
  const mapa = new Map<string, Jogo[]>();
  for (const j of jogos) {
    if (!j.dia) continue;
    mapa.set(j.dia, [...(mapa.get(j.dia) ?? []), j]);
  }
  return [...mapa].map(([dia, js]) => ({ dia, jogos: js }));
}

const juntar = (itens: string[]) =>
  itens.length <= 1 ? (itens[0] ?? "") : `${itens.slice(0, -1).join(", ")} e ${itens.at(-1)}`;

/**
 * Título de um grupo de jogos: "Copa Prata · Quartas", "Copa Ouro · Oitavas e Quartas",
 * "2º turno · Rodada 9".
 */
export function tituloDoGrupo(jogos: readonly Jogo[]): string {
  const definidos = jogos.filter((j) => j.mandante);
  if (definidos.length === 0) return "Mata-mata";
  const porCopa = new Map<string, string[]>();
  for (const j of definidos) {
    const [grupo, detalhe] = rotuloDoJogo(j).split(" · ");
    const lista = porCopa.get(grupo) ?? [];
    if (detalhe && !lista.includes(detalhe)) lista.push(detalhe);
    porCopa.set(grupo, lista);
  }
  return [...porCopa].map(([grupo, detalhes]) => (detalhes.length ? `${grupo} · ${juntar(detalhes)}` : grupo)).join(" | ");
}

/**
 * Monta a Home. A referência de "agora" é o momento da leitura da planilha, para que a
 * página possa ser cacheada (a contagem regressiva no cliente usa a hora real).
 */
export function montarHome(liga: Liga): HomeView {
  const agora = new Date(liga.atualizadoEm);
  const proximos = proximaRodada(liga.jogos, agora);
  const ultimos = ultimosResultados(liga.jogos);

  return {
    proxima: proximos.length
      ? {
          titulo: tituloDoGrupo(proximos),
          dias: porDia(proximos),
          locais: locais(proximos),
          inicio: proximos.find((j) => j.data && !j.data.includes("T00:00:00"))?.data ?? null,
        }
      : null,
    ultimos: ultimos.length ? { titulo: tituloDoGrupo(ultimos), dias: porDia(ultimos) } : null,
  };
}

import { jogoRealizado } from "./results";
import type { Jogo } from "./types";

/** Data de hoje em Brasília, AAAA-MM-DD. */
export function hojeEmBrasilia(agora: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(agora);
}

function diasEntre(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** Janela de uma "rodada" no calendário: sábado e domingo do mesmo fim de semana. */
const JANELA_DIAS = 1;

/**
 * Próxima rodada: jogos ainda não realizados a partir de hoje, agrupando o fim de semana
 * do primeiro deles. Inclui confrontos "a definir" do mata-mata.
 */
export function proximaRodada(jogos: readonly Jogo[], agora: Date): Jogo[] {
  const hoje = hojeEmBrasilia(agora);
  const futuros = jogos.filter((j) => !jogoRealizado(j) && j.dia !== null && j.dia >= hoje);
  if (futuros.length === 0) return [];
  const primeiro = futuros.reduce((min, j) => (j.dia! < min ? j.dia! : min), futuros[0].dia!);
  return futuros
    .filter((j) => diasEntre(primeiro, j.dia!) <= JANELA_DIAS)
    .sort((a, b) => (a.data ?? "").localeCompare(b.data ?? "") || a.linha - b.linha);
}

/** Jogos do último dia com resultado (com placar de verdade, não W.O. sem data). */
export function ultimosResultados(jogos: readonly Jogo[]): Jogo[] {
  const realizados = jogos.filter((j) => jogoRealizado(j) && j.dia !== null && j.placar !== null);
  if (realizados.length === 0) return [];
  const ultimoDia = realizados.reduce((max, j) => (j.dia! > max ? j.dia! : max), realizados[0].dia!);
  return realizados
    .filter((j) => diasEntre(j.dia!, ultimoDia) <= JANELA_DIAS)
    .sort((a, b) => (a.data ?? "").localeCompare(b.data ?? "") || a.linha - b.linha);
}

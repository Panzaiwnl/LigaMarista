import type { Copa, Fase, Jogo } from "../domain/types";

const TZ = "America/Sao_Paulo";

const fmtDiaLongo = new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" });
const fmtDiaCurto = new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, weekday: "short", day: "2-digit", month: "2-digit" });
const fmtHora = new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });

/** Meio-dia evita que o fuso mude o dia ao formatar só a data. */
const meioDia = (dia: string) => new Date(`${dia}T12:00:00-03:00`);

/** "sábado, 28 de novembro" */
export function diaPorExtenso(dia: string): string {
  return fmtDiaLongo.format(meioDia(dia));
}

/** Primeira letra maiúscula, sem mexer nas demais ("Sábado, 28 de novembro"). */
export function inicial(texto: string): string {
  return texto.charAt(0).toLocaleUpperCase("pt-BR") + texto.slice(1);
}

/** "sáb., 28/11" */
export function diaCurto(dia: string): string {
  return fmtDiaCurto.format(meioDia(dia));
}

/** "13:00", ou null quando o jogo não tem horário (meia-noite = não informado). */
export function hora(jogo: Pick<Jogo, "data">): string | null {
  if (!jogo.data || jogo.data.includes("T00:00:00")) return null;
  return fmtHora.format(new Date(jogo.data));
}

export const NOME_FASE: Record<Fase, string> = {
  liga: "Fase de liga",
  oitavas: "Oitavas",
  quartas: "Quartas",
  semi: "Semifinal",
  final: "Final",
  "mata-mata": "Mata-mata",
};

export const NOME_COPA: Record<Copa, string> = { ouro: "Copa Ouro", prata: "Copa Prata" };

/** "1º turno · Rodada 5" / "Copa Ouro · Quartas" */
export function rotuloDoJogo(j: Pick<Jogo, "fase" | "copa" | "turno" | "rodada">): string {
  if (j.fase === "liga") return `${j.turno}º turno · Rodada ${j.rodada}`;
  return j.copa ? `${NOME_COPA[j.copa]} · ${NOME_FASE[j.fase]}` : NOME_FASE[j.fase];
}

/** Locais distintos de um conjunto de jogos, na ordem em que aparecem. */
export function locais(jogos: readonly Pick<Jogo, "local">[]): string[] {
  return [...new Set(jogos.map((j) => j.local).filter((l): l is string => !!l))];
}

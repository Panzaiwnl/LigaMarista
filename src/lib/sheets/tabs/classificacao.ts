import { z } from "zod";
import { resolveTime } from "../../domain/teams";
import { normalizeKey, parseIntOrNull } from "../../domain/text";
import { TIME_IDS, type Aviso, type Copa, type TimeId } from "../../domain/types";
import { SheetFormatError } from "../errors";
import type { SheetSource } from "../source";
import { columnIndex, columnRange, readRows, type RowReader } from "../table";
import { findHeaderRow, validateRecords, type Candidate } from "../validation";

const SHEET = "Classificação";
/** Até AT: a aba não tem colunas além de ~AU e o gviz rejeita colunas inexistentes. */
const COLUNAS = columnRange("B", "AT");
/** O chaveamento fica à direita da tabela (que termina na coluna K). */
const PRIMEIRA_COLUNA_CHAVE = columnIndex("M");

export const linhaTabelaSchema = z.object({
  posicao: z.number().int().positive(),
  time: z.enum(TIME_IDS),
  pontos: z.number().int(),
  jogos: z.number().int().min(0),
  vitorias: z.number().int().min(0),
  empates: z.number().int().min(0),
  derrotas: z.number().int().min(0),
  golsPro: z.number().int().min(0),
  golsContra: z.number().int().min(0),
  saldo: z.number().int(),
});
export type LinhaTabela = z.infer<typeof linhaTabelaSchema>;

export type FaseChave = "oitavas" | "quartas" | "semi" | "final";

export interface ConfrontoChaveBruto {
  copa: Copa;
  fase: FaseChave;
  lado: "esquerda" | "direita" | "centro";
  /** Linha do primeiro time, para ordenar visualmente. */
  linha: number;
  timeA: TimeId;
  timeB: TimeId | null;
  golsA: number | null;
  golsB: number | null;
  penaltisA: number | null;
  penaltisB: number | null;
  placarIlegivel: boolean;
}

export interface ClassificacaoBruta {
  tabela: LinhaTabela[];
  chaves: ConfrontoChaveBruto[];
}

const FASES_POR_TEXTO: Record<string, FaseChave> = {
  OITAVAS: "oitavas",
  "OITAVAS DE FINAL": "oitavas",
  QUARTAS: "quartas",
  "QUARTAS DE FINAL": "quartas",
  SEMI: "semi",
  SEMIFINAL: "semi",
  SEMIFINAIS: "semi",
  FINAL: "final",
};
/** Fases a partir do centro do chaveamento, para inferir colunas sem cabeçalho. */
const FASES_DO_CENTRO: FaseChave[] = ["semi", "quartas", "oitavas"];
const ORDEM_COPAS: Copa[] = ["ouro", "prata"];

/** "2(5)" → {gols:2, penaltis:5}; "3" → {gols:3, penaltis:null}. */
export function parsePlacarChave(texto: string): { gols: number | null; penaltis: number | null } {
  const m = texto.trim().match(/^(\d+)\s*(?:\((\d+)\))?$/);
  if (!m) return { gols: null, penaltis: null };
  return { gols: Number(m[1]), penaltis: m[2] !== undefined ? Number(m[2]) : null };
}

function parseTabela(rows: RowReader[], header: number, avisos: Aviso[]): LinhaTabela[] {
  const candidates: Candidate[] = [];
  for (const row of rows.slice(header + 1)) {
    const posicao = parseIntOrNull(row.text("B"));
    const time = resolveTime(row.text("C"));
    if (posicao === null || time === null) continue;
    const [pontos, jogos, vitorias, empates, derrotas, golsPro, golsContra, saldo] = columnRange("D", "K").map(
      (c) => parseIntOrNull(row.text(c)),
    );
    candidates.push({
      line: row.line,
      value: { posicao, time, pontos, jogos, vitorias, empates, derrotas, golsPro, golsContra, saldo },
    });
  }
  const tabela = validateRecords(SHEET, linhaTabelaSchema, candidates, avisos);
  if (tabela.length < 2) throw new SheetFormatError(SHEET, "tabela de classificação não encontrada em B–K");
  return tabela;
}

interface Cabecalho {
  linha: number;
  col: number;
  fase: FaseChave;
}

/** Varre uma coluna a partir de `inicio` e devolve as células com time, até achar texto estranho. */
function segmentoDeTimes(grid: RowReader[], col: string, inicio: number, fim: number) {
  const achados: { linha: number; time: TimeId }[] = [];
  for (let i = inicio; i < fim; i++) {
    const texto = grid[i].text(col);
    if (texto === "") continue;
    const time = resolveTime(texto);
    if (time) {
      achados.push({ linha: i, time });
      continue;
    }
    if (/^JOGO\s*\d+$/.test(normalizeKey(texto)) || parseIntOrNull(texto) !== null) continue;
    break; // "Pote A", outro título: fim do segmento
  }
  return achados;
}

function parseChaves(rows: RowReader[], avisos: Aviso[]): ConfrontoChaveBruto[] {
  const colunas = COLUNAS.filter((c) => columnIndex(c) >= PRIMEIRA_COLUNA_CHAVE);

  // 1. Cabeçalhos de fase e blocos (cada "FINAL" abre um bloco/copa).
  const cabecalhos: Cabecalho[] = [];
  rows.forEach((row, linha) => {
    for (const c of colunas) {
      const fase = FASES_POR_TEXTO[normalizeKey(row.text(c))];
      if (fase) cabecalhos.push({ linha, col: columnIndex(c), fase });
    }
  });
  const finais = cabecalhos.filter((h) => h.fase === "final");
  const chaves: ConfrontoChaveBruto[] = [];

  finais.forEach((final, b) => {
    const copa = ORDEM_COPAS[b];
    if (!copa) {
      avisos.push({ aba: SHEET, mensagem: `Chaveamento extra na linha ${final.linha + 1} ignorado.` });
      return;
    }
    const fimBloco = finais[b + 1]?.linha ?? rows.length;
    const doBloco = cabecalhos.filter((h) => h.linha === final.linha);

    // 2. Colunas com times neste bloco.
    const colunasComTimes = colunas
      .map((c) => ({ c, idx: columnIndex(c), times: segmentoDeTimes(rows, c, final.linha + 1, fimBloco) }))
      .filter((x) => x.times.length > 0);

    for (const lado of ["esquerda", "direita"] as const) {
      const doLado = (idx: number) => (lado === "esquerda" ? idx < final.col - 1 : idx > final.col + 1);
      // Slots de fase deste lado: cabeçalhos + colunas de times sem cabeçalho, do centro para fora.
      const slots: { idx: number; fase: FaseChave | null }[] = doBloco
        .filter((h) => h.fase !== "final" && doLado(h.col))
        .map((h) => ({ idx: h.col, fase: h.fase }));
      for (const col of colunasComTimes.filter((x) => doLado(x.idx))) {
        if (!slots.some((s) => Math.abs(s.idx - col.idx) <= 1)) slots.push({ idx: col.idx, fase: null });
      }
      slots.sort((a, b) => Math.abs(a.idx - final.col) - Math.abs(b.idx - final.col));
      slots.forEach((s, i) => (s.fase ??= FASES_DO_CENTRO[i] ?? null));

      for (const col of colunasComTimes.filter((x) => doLado(x.idx))) {
        const slot = slots.find((s) => Math.abs(s.idx - col.idx) <= 1);
        if (!slot?.fase) continue;
        // Placar fica do lado de fora do time: à direita na esquerda, à esquerda na direita.
        const colPlacar = COLUNAS[COLUNAS.indexOf(col.c) + (lado === "esquerda" ? 1 : -1)];
        chaves.push(...parear(rows, col.times, colPlacar, copa, slot.fase, lado));
      }
    }

    // 3. Final: times na coluna do cabeçalho FINAL ou vizinhas.
    const centro = colunasComTimes.filter((x) => Math.abs(x.idx - final.col) <= 1);
    for (const col of centro) {
      const colPlacar = COLUNAS[COLUNAS.indexOf(col.c) + 1];
      chaves.push(...parear(rows, col.times, colPlacar, copa, "final", "centro"));
    }
  });

  return chaves;
}

function parear(
  rows: RowReader[],
  times: { linha: number; time: TimeId }[],
  colPlacar: string | undefined,
  copa: Copa,
  fase: FaseChave,
  lado: ConfrontoChaveBruto["lado"],
): ConfrontoChaveBruto[] {
  const out: ConfrontoChaveBruto[] = [];
  for (let i = 0; i < times.length; i += 2) {
    const a = times[i];
    const b = times[i + 1] ?? null;
    const placar = (linha: number | undefined) => {
      if (linha === undefined || !colPlacar) return { gols: null, penaltis: null, ilegivel: false };
      const cel = rows[linha].cell(colPlacar);
      return { ...parsePlacarChave(cel.value ?? ""), ilegivel: cel.dropped && !cel.value };
    };
    const pa = placar(a.linha);
    const pb = placar(b?.linha);
    out.push({
      copa,
      fase,
      lado,
      linha: a.linha + 1,
      timeA: a.time,
      timeB: b?.time ?? null,
      golsA: pa.gols,
      golsB: pb.gols,
      penaltisA: pa.penaltis,
      penaltisB: pb.penaltis,
      placarIlegivel: pa.ilegivel || pb.ilegivel,
    });
  }
  return out;
}

/** Aba "Classificação": tabela pronta (B–K) e chaveamento visual à direita. */
export const classificacaoSource: SheetSource<ClassificacaoBruta> = {
  sheet: SHEET,
  columns: COLUNAS,
  parse(table) {
    const avisos: Aviso[] = [];
    const rows = readRows(table);
    const header = findHeaderRow(SHEET, rows, { C: "Times" });
    const tabela = parseTabela(rows, header, avisos);
    const chaves = parseChaves(rows, avisos);
    if (chaves.length === 0) avisos.push({ aba: SHEET, mensagem: "Chaveamento do mata-mata não encontrado." });
    return { data: { tabela, chaves }, avisos };
  },
};

import { vencedor } from "../domain/results";
import type { Copa, ConfrontoChave, Jogo, Liga, TimeId } from "../domain/types";

type FaseChave = ConfrontoChave["fase"];
type Lado = "esquerda" | "direita";

export interface CardConfronto {
  chave: string;
  fase: FaseChave;
  timeA: TimeId | null;
  timeB: TimeId | null;
  golsA: number | null;
  golsB: number | null;
  penaltisA: number | null;
  penaltisB: number | null;
  vencedor: TimeId | null;
  jogo: Pick<Jogo, "id" | "dia" | "data" | "local"> | null;
}

export interface ColunaChave {
  fase: FaseChave;
  lado: Lado | "centro";
  cards: CardConfronto[];
}

export interface ChaveView {
  copa: Copa;
  /** Da esquerda (fase mais externa) para a direita, com a final no centro. */
  colunas: ColunaChave[];
}

const DE_FORA_PARA_DENTRO: FaseChave[] = ["oitavas", "quartas", "semi"];

function vencedorDoConfronto(c: ConfrontoChave, jogo: Jogo | undefined): TimeId | null {
  if (jogo) return vencedor(jogo);
  if (c.golsA === null || c.golsB === null || !c.timeB) return null;
  const a = c.golsA * 100 + (c.penaltisA ?? 0);
  const b = c.golsB * 100 + (c.penaltisB ?? 0);
  return a === b ? null : a > b ? c.timeA : c.timeB;
}

function card(c: ConfrontoChave, jogos: Map<string, Jogo>): CardConfronto {
  const jogo = c.jogoId ? jogos.get(c.jogoId) : undefined;
  return {
    chave: `${c.copa}-${c.fase}-${c.lado}-${c.ordem}`,
    fase: c.fase,
    timeA: c.timeA,
    timeB: c.timeB,
    golsA: c.golsA,
    golsB: c.golsB,
    penaltisA: c.penaltisA,
    penaltisB: c.penaltisB,
    vencedor: vencedorDoConfronto(c, jogo),
    jogo: jogo ? { id: jogo.id, dia: jogo.dia, data: jogo.data, local: jogo.local } : null,
  };
}

const vazio = (chave: string, fase: FaseChave): CardConfronto => ({
  chave, fase, timeA: null, timeB: null, golsA: null, golsB: null, penaltisA: null, penaltisB: null, vencedor: null, jogo: null,
});

function montarCopa(copa: Copa, chaves: ConfrontoChave[], jogos: Map<string, Jogo>): ChaveView {
  const lado = (l: Lado) => {
    const doLado = chaves.filter((c) => c.lado === l);
    const inicio = DE_FORA_PARA_DENTRO.findIndex((f) => doLado.some((c) => c.fase === f));
    const fases = inicio < 0 ? ["semi" as const] : DE_FORA_PARA_DENTRO.slice(inicio);
    let esperado = 0;
    return fases.map((fase): ColunaChave => {
      const reais = doLado.filter((c) => c.fase === fase).map((c) => card(c, jogos));
      // Cada fase tem metade dos confrontos da anterior; completa com "a definir".
      esperado = esperado === 0 ? Math.max(reais.length, 1) : Math.max(Math.ceil(esperado / 2), reais.length);
      const cards = [...reais];
      while (cards.length < esperado) cards.push(vazio(`${copa}-${fase}-${l}-${cards.length}`, fase));
      return { fase, lado: l, cards };
    });
  };

  const final = chaves.filter((c) => c.fase === "final").map((c) => card(c, jogos));
  const esquerda = lado("esquerda");
  const direita = lado("direita").reverse();
  return {
    copa,
    colunas: [...esquerda, { fase: "final", lado: "centro", cards: final.length ? final : [vazio(`${copa}-final`, "final")] }, ...direita],
  };
}

/** Chaveamentos de cada copa presente na planilha (Ouro primeiro). */
export function montarChaves(liga: Pick<Liga, "chaves" | "jogos">): ChaveView[] {
  const jogos = new Map(liga.jogos.map((j) => [j.id, j]));
  return (["ouro", "prata"] as const)
    .map((copa) => ({ copa, chaves: liga.chaves.filter((c) => c.copa === copa) }))
    .filter((x) => x.chaves.length > 0)
    .map((x) => montarCopa(x.copa, x.chaves, jogos));
}

/** Para o celular: as mesmas colunas agrupadas por fase, de fora para dentro. */
export function porFase(view: ChaveView): { fase: FaseChave; cards: CardConfronto[] }[] {
  const ordem: FaseChave[] = [...DE_FORA_PARA_DENTRO, "final"];
  return ordem
    .map((fase) => ({ fase, cards: view.colunas.filter((c) => c.fase === fase).flatMap((c) => c.cards) }))
    .filter((g) => g.cards.length > 0);
}

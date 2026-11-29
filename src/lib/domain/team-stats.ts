import { golsDoTime } from "./results";
import type { EstatisticaJogo, EstatisticaLado, Jogo, TimeId } from "./types";

export interface MediasTime {
  time: TimeId;
  /** Jogos com estatística registrada (W.O. não tem). */
  jogosComEstatistica: number;
  feitas: EstatisticaLado;
  cedidas: EstatisticaLado;
  golsPro: number;
  golsContra: number;
  /** Gols ÷ finalizações nos jogos com estatística; null se não houver finalizações. */
  eficiencia: number | null;
}

const ZERO: EstatisticaLado = { finalizacoes: 0, chutesAoGol: 0, escanteios: 0, faltas: 0 };
const somar = (a: EstatisticaLado, b: EstatisticaLado): EstatisticaLado => ({
  finalizacoes: a.finalizacoes + b.finalizacoes,
  chutesAoGol: a.chutesAoGol + b.chutesAoGol,
  escanteios: a.escanteios + b.escanteios,
  faltas: a.faltas + b.faltas,
});
const dividir = (a: EstatisticaLado, n: number): EstatisticaLado =>
  n === 0
    ? ZERO
    : {
        finalizacoes: a.finalizacoes / n,
        chutesAoGol: a.chutesAoGol / n,
        escanteios: a.escanteios / n,
        faltas: a.faltas / n,
      };

/**
 * Médias por jogo calculadas da BD Est., considerando só os jogos que têm estatística.
 * (A aba "Estatísticas" divide por todos os jogos, inclusive W.O., e subestima as médias.)
 */
export function mediasDoTime(time: TimeId, estatisticas: readonly EstatisticaJogo[], jogos: readonly Jogo[]): MediasTime {
  const porId = new Map(jogos.map((j) => [j.id, j]));
  let feitas = ZERO;
  let cedidas = ZERO;
  let golsPro = 0;
  let golsContra = 0;
  let n = 0;
  for (const e of estatisticas) {
    const jogo = porId.get(e.jogoId);
    if (!jogo || (jogo.mandante !== time && jogo.visitante !== time)) continue;
    const [minha, dele] = jogo.mandante === time ? [e.mandante, e.visitante] : [e.visitante, e.mandante];
    feitas = somar(feitas, minha);
    cedidas = somar(cedidas, dele);
    const g = golsDoTime(jogo, time);
    golsPro += g.pro;
    golsContra += g.contra;
    n++;
  }
  return {
    time,
    jogosComEstatistica: n,
    feitas: dividir(feitas, n),
    cedidas: dividir(cedidas, n),
    golsPro,
    golsContra,
    eficiencia: feitas.finalizacoes > 0 ? golsPro / feitas.finalizacoes : null,
  };
}

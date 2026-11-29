import { toIsoBrasilia } from "../domain/dates";
import { custoPorGols, custoPorReferencia, mesmoPar, vincularPorCusto } from "../domain/matching";
import { marcarFaseDeLiga } from "../domain/phases";
import { jogoRealizado, woDe } from "../domain/results";
import { calcularClassificacao } from "../domain/standings";
import { getTime, TIMES, timeDoRegistro } from "../domain/teams";
import type {
  Atleta, Aviso, ConfrontoChave, EstatisticaJogo, Jogo, Liga, LinhaClassificacao,
  LinhaSumula, Placar, Suspensao, TimeId,
} from "../domain/types";
import type { AtletaBruto } from "../sheets/tabs/atletas";
import type { EstatisticaBruta } from "../sheets/tabs/bd-est";
import type { SuspensaoBruta } from "../sheets/tabs/cartoes";
import type { ClassificacaoBruta, ConfrontoChaveBruto } from "../sheets/tabs/classificacao";
import type { JogoBruto } from "../sheets/tabs/jogos";
import type { SumulaBruta } from "../sheets/tabs/sumulas";

/** Dados já lidos de cada aba. Partes opcionais permitem degradar com elegância. */
export interface DadosBrutos {
  jogos: JogoBruto[];
  classificacao: ClassificacaoBruta | null;
  sumulas: SumulaBruta[];
  atletas: AtletaBruto[];
  suspensoes: SuspensaoBruta[];
  estatisticas: EstatisticaBruta[];
}

const lower = (t: TimeId | null) => (t ?? "tbd").toLowerCase();

// ---------------------------------------------------------------- jogos

function montarJogos(brutos: JogoBruto[]): Jogo[] {
  const ehLiga = marcarFaseDeLiga(brutos);
  const ids = new Set<string>();
  return brutos.map((b, i) => {
    const liga = ehLiga[i];
    let id = liga
      ? `t${b.turno}-r${b.rodada}-${lower(b.mandante)}-${lower(b.visitante)}`
      : `mm-${b.dia ?? "sem-data"}-${b.hora?.replace(":", "") ?? "x"}-${lower(b.mandante)}-${lower(b.visitante)}`;
    if (ids.has(id)) id = `${id}-l${b.linha}`;
    ids.add(id);

    const placar: Placar | null =
      b.golsMandante !== null && b.golsVisitante !== null ? { mandante: b.golsMandante, visitante: b.golsVisitante } : null;

    return {
      id,
      linha: b.linha,
      fase: liga ? "liga" : "mata-mata",
      copa: null,
      turno: liga ? b.turno : null,
      rodada: liga ? b.rodada : null,
      data: toIsoBrasilia(b.dia, b.hora),
      dia: b.dia,
      local: b.local,
      arbitro: b.arbitro,
      mesarios: b.mesarios,
      mandante: b.mandante,
      visitante: b.visitante,
      placar,
      penaltis: null,
      wo: woDe(b.woMandante, b.woVisitante),
      melhorMandante: b.melhorMandante,
      melhorVisitante: b.melhorVisitante,
    } satisfies Jogo;
  });
}

// ---------------------------------------------------------------- mata-mata

function vincularChaves(brutas: ConfrontoChaveBruto[], jogos: Jogo[], avisos: Aviso[]): ConfrontoChave[] {
  const mataMata = jogos.filter((j) => j.fase !== "liga");
  const usados = new Set<string>();
  const ordemPorFase = new Map<string, number>();

  return brutas.map((c) => {
    const jogo = c.timeB ? mataMata.find((j) => !usados.has(j.id) && mesmoPar(j, c.timeA, c.timeB!)) : undefined;
    if (jogo) {
      usados.add(jogo.id);
      jogo.fase = c.fase;
      jogo.copa = c.copa;
      const invertido = jogo.mandante !== c.timeA;
      const doMandante = (a: number | null, b: number | null) => (invertido ? b : a);
      const doVisitante = (a: number | null, b: number | null) => (invertido ? a : b);
      const pm = doMandante(c.penaltisA, c.penaltisB);
      const pv = doVisitante(c.penaltisA, c.penaltisB);
      if (pm !== null && pv !== null) jogo.penaltis = { mandante: pm, visitante: pv };
      // Se a aba Jogos ainda não tem o placar, usa o do chaveamento.
      const gm = doMandante(c.golsA, c.golsB);
      const gv = doVisitante(c.golsA, c.golsB);
      if (!jogo.placar && gm !== null && gv !== null) jogo.placar = { mandante: gm, visitante: gv };
      if (jogo.placar && jogo.placar.mandante === jogo.placar.visitante && !jogo.penaltis) {
        avisos.push({
          aba: "Classificação",
          mensagem: `${getTime(c.timeA).nome} x ${getTime(c.timeB!).nome} (${c.fase}) empatou e não há pênaltis registrados.`,
        });
      }
    }
    if (c.placarIlegivel) {
      avisos.push({ aba: "Classificação", mensagem: `Placar ilegível no chaveamento (${c.copa}, ${c.fase}, linha ${c.linha}).` });
    }
    const chaveFase = `${c.copa}-${c.fase}`;
    const ordem = ordemPorFase.get(chaveFase) ?? 0;
    ordemPorFase.set(chaveFase, ordem + 1);
    return {
      copa: c.copa,
      fase: c.fase,
      ordem,
      lado: c.lado,
      timeA: c.timeA,
      timeB: c.timeB,
      golsA: c.golsA,
      golsB: c.golsB,
      penaltisA: c.penaltisA,
      penaltisB: c.penaltisB,
      placarIlegivel: c.placarIlegivel,
      jogoId: jogo?.id ?? null,
    };
  });
}

// ---------------------------------------------------------------- atletas e súmulas

function montarAtletas(brutos: AtletaBruto[], sumulas: SumulaBruta[]): Atleta[] {
  const atletas = new Map<string, Atleta>();
  for (const a of brutos) {
    atletas.set(a.registro, {
      registro: a.registro,
      nome: a.nome,
      time: a.time,
      goleiro: a.goleiro,
      exAluno: a.exAluno,
      anoFormatura: a.exAluno === false ? null : a.anoFormatura,
      marcadorP: a.marcadorP,
      aptoMataMata: a.aptoMataMata,
      status: a.status,
      inscrito: true,
    });
  }
  // Atletas que só aparecem nas súmulas (times fora do elenco atual, ex.: Japão/Coreia).
  for (const s of sumulas) {
    if (atletas.has(s.registro)) continue;
    const nome = s.atleta.replace(/\(P\)|\(GK\)/gi, "").replace(/\s+/g, " ").trim();
    atletas.set(s.registro, {
      registro: s.registro,
      nome,
      time: timeDoRegistro(s.registro),
      goleiro: /\(GK\)/i.test(s.atleta),
      exAluno: null,
      anoFormatura: null,
      marcadorP: /\(P\)/i.test(s.atleta),
      aptoMataMata: null,
      status: null,
      inscrito: false,
    });
  }
  return [...atletas.values()];
}

interface GrupoSumula {
  turno: number | null;
  rodada: number | null;
  timeA: TimeId;
  timeB: TimeId;
  linhas: SumulaBruta[];
  golsPorTime: Partial<Record<TimeId, number>>;
}

function agruparSumulas(sumulas: SumulaBruta[]): GrupoSumula[] {
  const grupos = new Map<string, GrupoSumula>();
  for (const s of sumulas) {
    const k = `${s.turno}|${s.rodada}|${s.timeA}|${s.timeB}`;
    let g = grupos.get(k);
    if (!g) {
      g = { turno: s.turno, rodada: s.rodada, timeA: s.timeA, timeB: s.timeB, linhas: [], golsPorTime: {} };
      grupos.set(k, g);
    }
    g.linhas.push(s);
    const t = timeDoRegistro(s.registro);
    if (t) g.golsPorTime[t] = (g.golsPorTime[t] ?? 0) + s.gols;
  }
  return [...grupos.values()];
}

function montarSumulas(sumulas: SumulaBruta[], jogos: Jogo[], avisos: Aviso[]): LinhaSumula[] {
  const grupos = agruparSumulas(sumulas);
  const vinculos = vincularPorCusto(grupos, jogos, (g, j) => {
    const base = custoPorReferencia(g, j);
    return base === null ? null : base + custoPorGols(g.golsPorTime, j);
  });

  const out: LinhaSumula[] = [];
  for (const g of grupos) {
    const jogo = vinculos.get(g) ?? null;
    if (!jogo) {
      avisos.push({
        aba: "Súmulas",
        mensagem: `Súmula ${g.timeA} x ${g.timeB} (turno ${g.turno ?? "-"}, rodada ${g.rodada ?? "-"}) sem jogo correspondente.`,
      });
    }
    for (const s of g.linhas) {
      out.push({
        jogoId: jogo?.id ?? null,
        registro: s.registro,
        time: timeDoRegistro(s.registro),
        gols: s.gols,
        assistencias: s.assistencias,
        amarelos: s.amarelos,
        azuis: s.azuis,
        vermelhos: s.vermelhos,
        mom: s.mom,
      });
    }
  }
  return out;
}

// ---------------------------------------------------------------- estatísticas e suspensões

function montarEstatisticas(brutas: EstatisticaBruta[], jogos: Jogo[], avisos: Aviso[]): EstatisticaJogo[] {
  const refs = brutas.map((b) => ({ ...b, timeA: b.mandante, timeB: b.visitante }));
  const vinculos = vincularPorCusto(refs, jogos, custoPorReferencia);
  return refs.flatMap((r) => {
    const jogo = vinculos.get(r);
    if (!jogo) {
      avisos.push({ aba: "BD Est.", mensagem: `Linha ${r.linha}: estatística sem jogo correspondente.` });
      return [];
    }
    const invertido = jogo.mandante !== r.mandante;
    return [{
      jogoId: jogo.id,
      mandante: invertido ? r.estVisitante : r.estMandante,
      visitante: invertido ? r.estMandante : r.estVisitante,
    }];
  });
}

function montarSuspensoes(brutas: SuspensaoBruta[], jogos: Jogo[]): Suspensao[] {
  return brutas.map((s) => {
    const jogo =
      s.time && s.turno !== null && s.rodada !== null
        ? jogos.find(
            (j) => j.fase === "liga" && j.turno === s.turno && j.rodada === s.rodada && (j.mandante === s.time || j.visitante === s.time),
          )
        : undefined;
    return {
      registro: s.registro,
      atleta: s.atleta,
      time: s.time,
      cartao: s.cartao,
      turno: s.turno,
      rodada: s.rodada,
      jogoId: jogo?.id ?? null,
      situacao: !jogo ? "indefinida" : jogoRealizado(jogo) ? "cumprida" : "a-cumprir",
    };
  });
}

// ---------------------------------------------------------------- classificação

function montarClassificacao(bruta: ClassificacaoBruta | null, jogos: Jogo[], avisos: Aviso[]): LinhaClassificacao[] {
  const calculada = calcularClassificacao(jogos, TIMES.map((t) => t.id));
  if (!bruta) return calculada;

  const porTime = new Map(calculada.map((l) => [l.time, l]));
  return bruta.tabela.map((oficial) => {
    const calc = porTime.get(oficial.time);
    if (calc && (calc.pontos !== oficial.pontos || calc.jogos !== oficial.jogos || calc.saldo !== oficial.saldo)) {
      avisos.push({
        aba: "Classificação",
        mensagem: `${getTime(oficial.time).nome}: tabela da planilha (${oficial.pontos} pts, ${oficial.jogos} J) difere do cálculo pelos jogos (${calc.pontos} pts, ${calc.jogos} J).`,
      });
    }
    // A tabela oficial manda; a sequência recente vem dos jogos.
    return { ...oficial, ultimos: calc?.ultimos ?? [] };
  });
}

// ---------------------------------------------------------------- agregado

export function montarLiga(dados: DadosBrutos, avisosLeitura: Aviso[], agora: Date): Liga {
  const avisos = [...avisosLeitura];
  const jogos = montarJogos(dados.jogos);
  const chaves = dados.classificacao ? vincularChaves(dados.classificacao.chaves, jogos, avisos) : [];

  return {
    atualizadoEm: agora.toISOString(),
    times: TIMES,
    jogos,
    classificacao: montarClassificacao(dados.classificacao, jogos, avisos),
    chaves,
    atletas: montarAtletas(dados.atletas, dados.sumulas),
    sumulas: montarSumulas(dados.sumulas, jogos, avisos),
    suspensoes: montarSuspensoes(dados.suspensoes, jogos),
    estatisticas: montarEstatisticas(dados.estatisticas, jogos, avisos),
    avisos,
  };
}

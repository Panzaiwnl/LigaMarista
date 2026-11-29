import type { Aviso, Liga } from "../domain/types";
import type { SheetClient } from "../sheets/client";
import { SheetFormatError, SheetUnavailableError } from "../sheets/errors";
import { loadSource, type SheetSource } from "../sheets/source";
import { atletasSource } from "../sheets/tabs/atletas";
import { bdEstSource } from "../sheets/tabs/bd-est";
import { cartoesSource } from "../sheets/tabs/cartoes";
import { classificacaoSource } from "../sheets/tabs/classificacao";
import { jogosSource } from "../sheets/tabs/jogos";
import { sumulasSource } from "../sheets/tabs/sumulas";
import { montarLiga } from "./build-league";

export interface LeagueSources {
  jogos: typeof jogosSource;
  classificacao: typeof classificacaoSource;
  sumulas: typeof sumulasSource;
  atletas: typeof atletasSource;
  cartoes: typeof cartoesSource;
  bdEst: typeof bdEstSource;
}

export const DEFAULT_SOURCES: LeagueSources = {
  jogos: jogosSource,
  classificacao: classificacaoSource,
  sumulas: sumulasSource,
  atletas: atletasSource,
  cartoes: cartoesSource,
  bdEst: bdEstSource,
};

/**
 * Orquestra a leitura das abas e monta o agregado Liga.
 * Depende só da abstração SheetClient (DIP) e recebe as fontes por injeção (OCP).
 */
export class LeagueService {
  constructor(
    private readonly client: SheetClient,
    private readonly sources: LeagueSources = DEFAULT_SOURCES,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async carregar(): Promise<Liga> {
    const avisos: Aviso[] = [];

    /** Abas secundárias: se falharem, o site continua com aviso. */
    const opcional = async <T>(source: SheetSource<T>, fallback: T): Promise<T> => {
      try {
        const r = await loadSource(this.client, source);
        avisos.push(...r.avisos);
        return r.data;
      } catch (e) {
        if (e instanceof SheetFormatError || e instanceof SheetUnavailableError) {
          avisos.push({ aba: source.sheet, mensagem: e.message });
          return fallback;
        }
        throw e;
      }
    };

    // Jogos é obrigatória: sem ela não há site — o erro sobe para a tela de erro.
    const [jogos, classificacao, sumulas, atletas, suspensoes, estatisticas] = await Promise.all([
      loadSource(this.client, this.sources.jogos).then((r) => (avisos.push(...r.avisos), r.data)),
      opcional(this.sources.classificacao, null),
      opcional(this.sources.sumulas, []),
      opcional(this.sources.atletas, []),
      opcional(this.sources.cartoes, []),
      opcional(this.sources.bdEst, []),
    ]);

    return montarLiga({ jogos, classificacao, sumulas, atletas, suspensoes, estatisticas }, avisos, this.clock());
  }
}

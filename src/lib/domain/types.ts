/**
 * Modelo de domínio do Marista League.
 * Tudo aqui é serializável (objetos simples) para poder atravessar o cache do Next
 * e chegar ao cliente já normalizado — nunca contém CPF, e-mail ou telefone.
 */

export const TIME_IDS = [
  "ALG", "ARG", "BRA", "CAT", "EUA", "FRA", "GAN",
  "HOL", "JAP", "KOR", "MEX", "POR", "URU", "UZB",
] as const;
export type TimeId = (typeof TIME_IDS)[number];

export interface Time {
  id: TimeId;
  nome: string;
  slug: string;
  /** Código ISO do país (arquivo da bandeira). */
  iso: string;
  /** Emoji — só para texto puro (metadados); na tela use o componente <Bandeira>. */
  bandeira: string;
}

export type Fase = "liga" | "oitavas" | "quartas" | "semi" | "final" | "mata-mata";
export type Copa = "ouro" | "prata";

/** Quem perdeu por W.O. (perde −3 pontos, conforme a planilha). */
export type WO = null | "mandante" | "visitante" | "duplo";

export type Resultado = "V" | "E" | "D";

export interface Placar {
  mandante: number;
  visitante: number;
}

export interface Jogo {
  /** Identificador estável e legível, usado em URLs. */
  id: string;
  /** Linha na aba Jogos (1-based), útil para depurar divergências. */
  linha: number;
  fase: Fase;
  copa: Copa | null;
  turno: number | null;
  rodada: number | null;
  /** ISO 8601 com fuso de Brasília, ou null quando não informado (ex.: W.O. antecipado). */
  data: string | null;
  /** Só a data (AAAA-MM-DD), útil para agrupar jogos do mesmo dia. */
  dia: string | null;
  local: string | null;
  arbitro: string | null;
  mesarios: string[];
  mandante: TimeId | null;
  visitante: TimeId | null;
  placar: Placar | null;
  penaltis: Placar | null;
  wo: WO;
  melhorMandante: string | null;
  melhorVisitante: string | null;
}

export interface LinhaClassificacao {
  posicao: number;
  time: TimeId;
  pontos: number;
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  golsPro: number;
  golsContra: number;
  saldo: number;
  /** Do mais antigo para o mais recente. */
  ultimos: Resultado[];
}

export interface ConfrontoChave {
  copa: Copa;
  fase: Exclude<Fase, "liga" | "mata-mata">;
  /** Ordem visual dentro da fase (de cima para baixo, esquerda e depois direita). */
  ordem: number;
  lado: "esquerda" | "direita" | "centro";
  timeA: TimeId | null;
  timeB: TimeId | null;
  golsA: number | null;
  golsB: number | null;
  penaltisA: number | null;
  penaltisB: number | null;
  /** True quando o gviz descartou uma célula de placar (provável placar com pênaltis). */
  placarIlegivel: boolean;
  jogoId: string | null;
}

export interface Atleta {
  registro: string;
  nome: string;
  time: TimeId | null;
  goleiro: boolean;
  exAluno: boolean | null;
  anoFormatura: number | null;
  /** Marcador "(P)" na planilha — significado a confirmar. */
  marcadorP: boolean;
  aptoMataMata: boolean | null;
  status: string | null;
  /** False para atletas que só aparecem nas súmulas (ex.: Japão/Coreia). */
  inscrito: boolean;
}

export interface LinhaSumula {
  jogoId: string | null;
  registro: string;
  /** Time deduzido pelo prefixo do registro (pode divergir do lado em que jogou). */
  time: TimeId | null;
  gols: number;
  assistencias: number;
  amarelos: number;
  azuis: number;
  vermelhos: number;
  mom: number;
}

export type TipoCartao = "CAM" | "CAZ" | "CV";

export interface Suspensao {
  registro: string;
  atleta: string;
  time: TimeId | null;
  cartao: TipoCartao | null;
  turno: number | null;
  rodada: number | null;
  jogoId: string | null;
  situacao: "a-cumprir" | "cumprida" | "indefinida";
}

export interface EstatisticaLado {
  finalizacoes: number;
  chutesAoGol: number;
  escanteios: number;
  faltas: number;
}

export interface EstatisticaJogo {
  jogoId: string;
  mandante: EstatisticaLado;
  visitante: EstatisticaLado;
}

export interface Aviso {
  aba: string;
  mensagem: string;
}

/** Agregado completo entregue às telas. */
export interface Liga {
  atualizadoEm: string;
  times: Time[];
  jogos: Jogo[];
  classificacao: LinhaClassificacao[];
  chaves: ConfrontoChave[];
  atletas: Atleta[];
  sumulas: LinhaSumula[];
  suspensoes: Suspensao[];
  estatisticas: EstatisticaJogo[];
  avisos: Aviso[];
}

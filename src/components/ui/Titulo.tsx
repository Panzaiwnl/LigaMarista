import type { ElementType } from "react";

interface Props {
  /** Primeira linha (roxo), ex.: "PRÓXIMA". */
  topo: string;
  /** Segunda linha (magenta), ex.: "RODADA". */
  base: string;
  as?: ElementType;
  tamanho?: "md" | "lg" | "xl";
  /** Para fundos escuros: ciano e verde neon no lugar de roxo e magenta. */
  claro?: boolean;
  className?: string;
}

const TAMANHOS = {
  md: "text-4xl sm:text-5xl",
  lg: "text-5xl sm:text-7xl",
  xl: "text-6xl sm:text-8xl",
};

/** Título em duas cores, como nas artes do Instagram. */
export function Titulo({ topo, base, as: Tag = "h2", tamanho = "lg", claro = false, className = "" }: Props) {
  return (
    <Tag className={`titulo ${TAMANHOS[tamanho]} ${className}`}>
      <span className={`block ${claro ? "text-ciano" : "text-roxo"}`}>{topo}</span>
      <span className={`block ${claro ? "text-verde" : "text-magenta"}`}>{base}</span>
    </Tag>
  );
}

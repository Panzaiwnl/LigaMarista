"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Itens de menu. Novas páginas entram aqui (OCP: sem mexer no layout). */
export const ITENS_MENU = [
  { href: "/", rotulo: "Início" },
  { href: "/jogos", rotulo: "Resultados" },
  { href: "/classificacao", rotulo: "Tabela" },
  { href: "/mata-mata", rotulo: "Mata-mata" },
  { href: "/rankings", rotulo: "Rankings" },
  { href: "/cartoes", rotulo: "Cartões" },
] as const;

export function Navegacao() {
  const pathname = usePathname();
  return (
    <nav aria-label="Principal" className="-mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {ITENS_MENU.map((item) => {
        const ativo = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={ativo ? "page" : undefined}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-bold transition-colors ${
              ativo ? "bg-verde text-marinho" : "text-white/80 hover:bg-white/10 hover:text-white"
            }`}
          >
            {item.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}

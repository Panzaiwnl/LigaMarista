import type { Metadata, Viewport } from "next";
import { Archivo, Inter } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { AtualizadoHa } from "@/components/client/AtualizadoHa";
import { Navegacao } from "@/components/client/Navegacao";
import { getLiga } from "@/server/liga";
import { SOCIAL } from "@/config/social";
import "./globals.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], style: ["normal", "italic"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Marista League 2026", template: "%s · Marista League" },
  description: "Tabela, jogos, mata-mata e estatísticas do Marista League, o torneio dos ex-alunos maristas.",
};

export const viewport: Viewport = { themeColor: "#24174c" };

/** Rodapé com o "atualizado há": isolado para que uma falha da planilha não derrube o layout. */
async function Atualizacao() {
  const em = await getLiga().then(
    (liga) => liga.atualizadoEm,
    () => null,
  );
  return em ? <AtualizadoHa em={em} /> : <span>Planilha indisponível no momento</span>;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${archivo.variable} ${inter.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <header className="sticky top-0 z-20 bg-marinho/95 backdrop-blur">
          <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <Link href="/" className="titulo text-2xl leading-none text-white">
              Marista <span className="text-verde">League</span>
            </Link>
            <Navegacao />
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-10">{children}</main>

        <footer className="bg-marinho text-sm text-white/70">
          <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-6 sm:flex-row sm:justify-between">
            <p>
              Dados da planilha oficial ·{" "}
              <Suspense fallback={<span>carregando…</span>}>
                <Atualizacao />
              </Suspense>
            </p>
            <p className="flex gap-4">
              <a className="font-semibold text-ciano hover:underline" href={SOCIAL.instagram.url} target="_blank" rel="noopener noreferrer">
                Instagram
              </a>
              <a className="font-semibold text-ciano hover:underline" href={SOCIAL.youtube.url} target="_blank" rel="noopener noreferrer">
                YouTube
              </a>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}

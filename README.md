# Marista League 2026

Site do torneio dos ex-alunos maristas. Lê a planilha oficial **ao vivo, só no servidor**, e mostra tabela, mata-mata e jogos.

## Rodar

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # testes dos parsers e do domínio (CSVs fictícios)
npm run test:live    # confere o pipeline contra a planilha real (só contagens)
```

Atualização forçada após uma rodada (com `REVALIDATE_TOKEN` configurado):

```bash
curl -X POST https://<site>/api/revalidar -H "Authorization: Bearer $REVALIDATE_TOKEN"
```

## Vídeos e Instagram (sem chaves de API)

- **YouTube:** os 15 vídeos mais recentes do canal entram sozinhos (RSS público). Cada vídeo é ligado ao jogo
  pelo título no padrão `Time x Time (dd/mm/aaaa)`.
- **Aba opcional "Mídia"** na planilha, para o histórico e para o Instagram:

  | A: Link | B: Confronto (opcional) | C: Data do jogo (opcional) |
  |---|---|---|
  | https://www.instagram.com/p/XXXX/ | Brasil x México | 07/03/2026 |
  | https://youtu.be/XXXXXXXXXXX | | |

  - Só links de YouTube e Instagram são aceitos; o resto é ignorado.
  - Vídeo do YouTube sem confronto: o site lê o título do vídeo (oEmbed público).
  - Post do Instagram: preencha B e C para ele aparecer na página do jogo; sem isso, aparece só na Home.
  - Linhas de baixo = mais recentes.

## Arquitetura (SOLID)

```
src/lib/sheets/        transporte e leitura das abas
  client.ts            interface SheetClient (DIP)
  gviz/                cliente gviz (JSON detecta células descartadas, ex.: "2(5)")
  privacy.ts           política: abas permitidas, colunas explícitas, sem CPF/e-mail/telefone, sem "Multa"
  memory-client.ts     cliente em memória para testes (LSP)
  tabs/*.ts            um SheetSource por aba: valida cabeçalho + zod (SRP, OCP)
src/lib/domain/        regras puras: times, W.O., classificação, fases, vínculo súmula→jogo, rankings
src/lib/league/        LeagueService (orquestra) + build-league (monta o agregado Liga)
src/lib/view/          modelos de tela (home, chaveamento, zonas)
src/server/            composition root + cache do Next ("use cache", 5 min, tag "planilha")
src/app/               páginas
```

Para adicionar uma feature (bolão, recordes, simulador): crie um serviço em `src/lib/domain` que recebe `Liga`,
uma página em `src/app` e um item em `ITENS_MENU`. Nada existente precisa mudar.

## Privacidade

- Toda consulta passa pela `PolicyEnforcingSheetClient`; "Atletas inscritos" só lê A, B, C, G–N.
- A resposta bruta da planilha não é cacheada (`no-store`); só o agregado normalizado.
- Mensagens de erro nunca incluem conteúdo de células.
# LigaMarista

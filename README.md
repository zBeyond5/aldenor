# Aldenor — A Lâmina do Amanhecer

RPG pixel-art de fantasia medieval jogável no navegador. Kael, de
Pedraverde, busca a Lâmina do Amanhecer tomada pelo dragão Malachar
na Fortaleza Negra. Capítulo I é a jornada original; Capítulo II —
*Os Fragmentos do Amanhecer* — abre após a queda de Malachar, com a
cerimônia das cinco classes, a Costa do Naufrágio e as Minas de
Brasa. Coop de dupla privada e o evento Lua Sangrenta fazem parte do
jogo atual.

**Jogar (staging, canal de teste):** https://aldenor-staging.pages.dev

## Para IAs e desenvolvedores — comece aqui

- [`AGENTS.md`](AGENTS.md) — regras do projeto em ordens curtas.
- [`docs/handoff/`](docs/handoff/README.md) — pacote plug-and-play:
  estado atual, backlog vivo, skills instaláveis, referências,
  ferramentas, recuperação e fluxo completo.
- Página central do Notion (contexto vivo):
  https://app.notion.com/p/43ad8065789081918666e558330282e0?pvs=204

## Estrutura

- `original/` — build pré-migração preservada sem alterações;
  referência e ponto de retorno. Intocável.
- `core/` — regras determinísticas (combate, loot, quests, RNG,
  save), sem dependência de navegador; solo e coop usam o mesmo.
- `src/game/arte` — cliente Canvas 2D: template, CSS e script do jogo em
  arquivos numerados em `src/game/`. Arte 100% por código.
- `server/` — servidor coop autoritativo (Node local e Cloudflare
  Worker + Durable Objects), mesma lógica nos dois hospedeiros.
- `build.js` — monta `dist/index.html` autocontido.
- `tests/` e `tools/` — suíte, smokes, auditorias e simulações.
- `docs/` — deploy, calibragem coop, handoff e documentos de missão.

## Rodar e testar

```bash
npm ci
npm run build          # dist/index.html
npm test               # suíte completa
npm run typecheck:core && npm run typecheck:server
npm run test:smoke     # Playwright
```

Teclado no desktop, toque no celular (retrato é o formato
principal). Progresso salvo automaticamente no navegador, com
export/import por código ou arquivo dentro do jogo.

## Estado

Solo e coop jogáveis no staging; Lua Sangrenta completa; rodadas
incrementais de polimento e conteúdo em andamento. Tudo PARTIAL até
o playtest do autor no aparelho — detalhe vivo em
[`docs/handoff/ESTADO-ATUAL.md`](docs/handoff/ESTADO-ATUAL.md).

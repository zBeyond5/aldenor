# Aldenor — A Lâmina do Amanhecer

RPG pixel-art de fantasia medieval jogável no navegador. Kael, de Pedraverde,
busca a Lâmina do Amanhecer tomada pelo dragão Malachar na Fortaleza Negra.
O Capítulo I é a jornada original; o Capítulo II — *Os Fragmentos do
Amanhecer* — abre após a queda de Malachar, com a cerimônia das cinco classes
(Cavaleiro, Patrulheiro, Mago, Ladino e Clérigo), a Costa do Naufrágio e as
Minas de Brasa.

## Estrutura

- `original/` — a build completa do jogo como estava antes da migração para
  este repositório (arquivo único, 2026-12-12), preservada sem alterações.
  É a referência e o ponto de retorno da migração.
- `src/` — template HTML, CSS, aparência do herói, tela inicial e script
  principal dividido em arquivos numerados em `src/game/`.
- `build.js` — monta `dist/index.html` com `node build.js` ou `npm run build`.
  A build reproduz `original/index.html` byte a byte.
- `tests/` — testes de identidade, sintaxe e dados, executados com `npm test`.
- `.github/workflows/ci.yml` — roda os testes em Node 22 e publica a build no
  GitHub Pages após os testes passarem em um push na `main`.
- `MODULARIZACAO.md` — mapa dos arquivos e resultados da etapa 1.

## Como jogar

Abra `original/index.html` em qualquer navegador moderno. Teclado no desktop,
toque no celular (retrato é o formato principal). O progresso é salvo
automaticamente no navegador e pode ser exportado/importado por código ou
arquivo dentro do jogo.

## Estado

Capítulo II concluído e validado (equilíbrio, NG+, mapa e traçado dourado de
missões). Migração para este repositório em andamento: primeiro o original
preservado, depois a modularização.

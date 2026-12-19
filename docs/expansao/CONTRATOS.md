# Contratos de conteúdo — A Ordem de Malachar (prompt 03)

Validador puro: `core/expansao-conteudo.js`
(`validateContentCatalog`, `adaptLegacyCatalog`). Roda no fluxo de
build via `tools/expansao/validar-conteudo.mjs` (chamado por
`build.js` antes de gerar `dist/`): catálogo antigo adaptado da
extração canônica + piloto isolado de teste. Arquivo gerado
(`server/data/world-data.js`, `dist/`) nunca é editado à mão.

## Relações

- **região → clima → encontro → espécie → item**
  `regioes[].climas[]`, `encontros[].{regiao,clima,especie,itens[]}`,
  `especies[].itens[]` (drops). Clima do encontro precisa ocorrer na
  região quando a região declara climas.
- **ação → habilidade → efeito → apresentação → ajuda**
  `acoes[].{habilidade,efeito,apresentacao,ajuda,preRequisitos[]}`,
  `habilidades[].efeito`. Efeito precisa ser conhecido
  (`efeitos[]` do catálogo ou `EXPANSAO_EFEITOS_CONHECIDOS`).

## Regras

- IDs estáveis independentes de tradução: `^[a-z][a-z0-9_]*$`;
  nome traduzível em `nome`, nunca no ID. Identificadores antigos
  preservados (adaptador não renomeia nada).
- Catálogo imutável × progresso salvo: campos de progresso
  (`obtido`, `quantidade`, `progresso`, `concluido`, `visto`,
  `equipado`, `nivelAtual`) são recusados no catálogo.
- Extensões opcionais: clima/apresentação/ajuda ausentes são
  aceitos (dados antigos); o que está presente é conferido.
- Falhas apontam **ID + campo**: duplicata, referência inexistente,
  ciclo de pré-requisitos, efeito desconhecido, item exclusivo
  compartilhado (marcado ou com 2+ donos espécie/encontro).
- Piloto isolado (Sibila, chuva, Caramujo, Espiral) vive só em
  `tests/fixtures/expansao/piloto-conteudo.json`, com IDs
  `piloto_*`; teste prova a ausência no bundle. Nenhuma regra nova
  de gameplay entra por este prompt.

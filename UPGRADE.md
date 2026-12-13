# Aldenor — Plano de upgrade integral (2026-12-12, v2)

Plano fundamentado em pesquisa (renderização, arte/luz, arquitetura),
consulta à skill pixelcore, master design ALDENOR 4.0 do Notion e inventário
real do código. Cobre polimento e expansão de **todos** os sistemas
existentes, aproveitando a troca de arquitetura. Princípio central:
**evoluir sem reescrever** — nenhuma fase troca o renderizador da cena, o
formato do save ou o gameplay validado sem decisão explícita do Christyan.

## 1. Estado atual (base canônica)

- Capítulo I + II concluídos e validados: cinco classes, combate por
  distância, Costa do Naufrágio, Minas de Brasa, desafio (status/elementos,
  relíquias, elites), NG+ 0–3, mapa com autotile e traçado dourado.
  Gate de chefes 8–12 ações nas cinco classes.
- Repositório público `zBeyond5/aldenor`: `original/` byte-idêntico à build
  pré-migração; `src/` com template (436 linhas), `styles.css` (2.070),
  `appearance.js` (236), `title.js` (1.595) e 25 arquivos em `src/game/`
  (14.685 linhas no total); `build.js` sem dependências reproduz o original
  byte a byte; testes Node (identidade, sintaxe, dados); Actions com testes
  + deploy Pages (**404 pendente de correção em 2026-12-12**).
- Save v4 com CRC32, migração v2/v3, autosave e export/import.
- Inventário por sistema (linhas): mapas/sprites 609, animações/ícones 503,
  missões/classes/combate 372, progressão/cerimônia 682, Costa/Minas 821,
  grafo/diálogos 367, estado/equipamentos 296, áudio 367,
  efeitos/acessibilidade 626, canvas/câmera 489, iluminação/sprites 525,
  terreno/decoração 772, cenário/personagens 796, renderização 782,
  loop/desempenho 332, movimento/interação 493, diálogos Costa/Eldrin 768,
  encontros 624, turnos/desfechos 944, loja/objetivos/minimapa 395,
  painel/HUD 457, menu 641, salvamento 784, ações/controles 580,
  tela inicial/retrato 660.

## 2. Diagnóstico e stack

O gargalo visual é **luz e pós-processamento**, não framework nem sprites.
Eastward/Sea of Stars/HD-2D resolvem luz com geometria 3D, normal maps
pintados ou pipeline próprio — custo de produção, não incremental aqui.

**Fica:** Canvas 2D na cena, arte por código, Web Audio próprio, build sem
dependências, `node:test`, save local com export/import.
**Entra em fases:** lightmap Canvas quantizado; camada WebGL2 própria de
luz/pós com flag e fallback; PWA; JSDoc + `checkJs`; ES modules folha por
folha; backend autoritativo só para o coop (4.0).
**Não entra:** Phaser (reescrita disfarçada, ~344 KB gzip), PixiJS agora
(exige bundler; só com gargalo medido), WebGPU direto (suporte mobile
incompleto, ganho nulo no gênero), sprite sheets como fonte da arte,
Tone/Howler, TypeScript strict em massa, Vite sem gatilho.

**Pixelcore:** a engine completa não entra (recompor cenas = editar tudo);
o método entra adaptado — luz calculada nunca pintada, emissivos como luzes
reais, paleta com rampas e snap, planos de profundidade com haze, clusters
não speckle, movimento em px inteiro, look rounds por região.

## 3. Trilhas de trabalho

### Trilha A — Rede de segurança (primeiro, sempre)
Testes de save v2–v4/migração/checksum/corrupção, combate (fórmula K=8,
intenções, distância), pathfinding do traçado, RNG determinístico; smokes
Playwright em retrato (abrir, nova aventura, mover, batalhar, salvar)
falhando em erro de console, no CI.
*Aceite:* CI verde com smokes. É o que permite polir módulo a módulo e o
pré-requisito do core do multiplayer.

### Trilha B — Luz e atmosfera
B1. Lightmap Canvas quantizado com dithering + emissivos aditivos + color
script por região/horário + paleta-mestre com rampas e teste de cores fora
da paleta. Sem tocar no renderizador.
B2. Camada WebGL2 de luz/pós sobre a cena (luzes pontuais, dia/noite,
vinheta, grading, bloom seletivo em baixa resolução), flag + fallback.
Adição de renderizador: pede decisão explícita.
*Aceite:* leitura no retrato e FPS estável no celular do Christyan; A/B
com flag; zero regressão nos testes.

### Trilha C — Polimento e expansão por sistema
Cada sistema é uma fatia própria: brief, implementação revisável, testes,
playtest do Christyan, publicação atrás de flag quando visual. Polir =
qualidade do existente; expandir = capacidade/conteúdo novo.

- **Combate** (`17`, `18` — 1.568 linhas): assinaturas por resultado
  (acerto/crítico/bloqueio/esquiva/morte), telegraphs proporcionais ao
  dano, animações por classe e assinatura, log recolhível, ritmo
  (skip/velocidade). Expandir: composições de inimigos usando arquétipos
  existentes, interações status/elemento mais legíveis. Orçamento de
  partículas e hit-stop por impacto, respeitando reduzir movimento.
- **Mapa e mundo** (`00`, `11`, `12`, `13` — 2.959): leitura de transições,
  margens e dossel já iniciados; expandir clima (chuva/névoa com custo
  medido), ciclo dia/noite visual ligado à Trilha B, interiores e segredos
  nos mapas atuais, eventos dinâmicos leves sem quebrar flags.
- **Personagem** (`appearance.js`, `06`, `24`): poses e retratos
  consistentes; expandir opções de aparência, equipamento visível no
  sprite, animações idle/andar por classe, movimento secundário
  (capa/cabelo/respiração).
- **Inventário e equipamentos** (`06`, `20`, `21`): organização e leitura;
  expandir comparação de itens lado a lado, filtros/ordenação, visão do
  set Amanhecer com bônus, gestão de mochila e overflow sem perda.
- **Missões e diário** (`02`, `05`, `19`): rastreamento e traçado mais
  claros; expandir diário da jornada (feitos, regiões, chefes) e prévia de
  recompensas.
- **NPCs e diálogos** (`05`, `16`): retratos e ritmo de typewriter;
  expandir falas contextuais por progresso e escolhas leves sem ramificar
  a campanha.
- **Áudio** (`07`): mixagem e buses; expandir camadas adaptativas por
  região/perigo e SFX por material/terreno. Sem biblioteca nova.
- **UI/HUD/menus** (`20`, `21`, `24`, `styles.css`): consistência visual,
  alvos de toque ≥44 px, safe areas, acessibilidade (contraste, rótulos,
  reduzir movimento/flashes); expandir configurações de qualidade.
- **Save** (`22`): mensagens e recuperação claras; expandir múltiplos
  slots e backups automáticos locais, mantendo export/import e migração
  testada.
- **Performance** (`14`, `09`): orçamento de FPS/p95 medido no aparelho do
  Christyan, qualidade adaptativa (partículas, resolução do lightmap) por
  dispositivo, sem degradar o retrato.

### Trilha D — Distribuição
PWA instalável/offline a partir do Pages (manifest, ícones 192/512,
standalone retrato, service worker com cache versionado e network-first
para HTML). Espelho no itch.io quando houver versão para divulgar,
lembrando que save não atravessa origens sozinho.

### Trilha E — Arquitetura contínua
JSDoc + `checkJs` (`tsc --noEmit` no CI) nos módulos-folha e tipos do save;
ES modules folha por folha (dados, RNG, fórmulas, pathfinding, codec)
atrás de ponte; Vite/TS amplo/IndexedDB/nuvem só com gatilho concreto.
Esta trilha é a ponte para o core compartilhado do multiplayer.

### Trilha F — Multiplayer cooperativo (ALDENOR 4.0)
Conforme master design do Notion, fundamentado em `ALDENOR-4.0.md`:
preflight de infraestrutura (Cloudflare Workers + Durable Objects, conta e
deploy só com aprovação), core compartilhado com adapters solo/coop,
identidade/lobby/persistência, vertical slice em Pedraverde, combate em
dupla (PLAN/LOCK/RESOLVE, proteger, sincronia, resgate), campanha I+II
completa, polimento e release com aprovação. Singleplayer preservado é
critério de aceite, com paridade testada a cada fase.

## 4. Sequência recomendada

1. Destravar o Pages (404) — frontend público estável.
2. Trilha A (rede de segurança).
3. Trilha B1 (luz no Canvas) + fatias da Trilha C de maior retorno
   (combate, inventário, personagem), intercaladas.
4. Trilha D (PWA) com o Pages estável.
5. Trilha F preflight + core (com Trilha E correndo em fatias).
6. Trilha F vertical slice → combate coop → campanha; B2 (WebGL2) só após
   combate coop estável, para não somar frentes de risco.
7. Polimento final, release e divulgação (itch.io) com aprovação.

Cada fatia termina jogável, testada e publicada; nenhuma deixa o jogo
quebrado no meio. Codex é pedido fase a fase, conforme a regra vigente.

## 5. Prontidão para execução (checklist)

- [ ] Pages no ar (corrigir 404: aba Actions / Settings → Pages).
- [ ] Decisão do Codex para a Trilha A.
- [ ] Decisões do 4.0 confirmadas (dupla privada, loot por pessoa, pausa
      em desconexão, sem import solo, stack Cloudflare, segundo jogador
      de teste).
- [ ] Conta Cloudflare e autorização de deploy (só na Trilha F).
- [x] Repositório, build reproduzível, testes base e CI de testes.
- [x] Plano de upgrade e fundamentação do 4.0 registrados.

## 6. Riscos honestos

- Escopo: polimento por sistema + luz + multiplayer é programa de meses,
  não de dias; a sequência existe para cada entrega valer sozinha.
- Custo zero não é garantido no backend (cotas do free tier); telemetria e
  alarmes fazem parte da Trilha F.
- Save continua por navegador até decisão de nuvem; PWA e itch.io não
  mudam isso sozinhos.
- Playtest do Christyan no celular é a autoridade visual acima de probes;
  gates de diversão do coop exigem dois humanos reais.

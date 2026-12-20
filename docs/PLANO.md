# Aldenor — Plano completo em 6 etapas

Aprovado pelo dono em 2026-12-12. Poucas etapas, agrupadas por área para
ninguém mexer no mesmo arquivo três vezes. Cada etapa: autorização do dono
para o Codex → brief com contexto → revisão com testes rodados pelo Luke →
publicação → CI (testes + smokes) → A/B/playtest no aparelho do dono.
Save, gameplay e balanceamento intocados salvo onde a etapa diz o contrário.
Documentos de apoio: `UPGRADE.md` (trilhas A–F), `AUDITORIA-FRONTEND.md`,
`FUNDAMENTACAO.md`, `ALDENOR-4.0.md` (multiplayer fundamentado).

## Concluído antes das etapas
Migração para o GitHub (repo público `zBeyond5/aldenor`) e GitHub Pages no
ar em zbeyond5.github.io/aldenor; modularização `src/` com build
byte-idêntico ao original; Trilha A (21 testes Node + 5 smokes Playwright
no CI); correção do interruptor Reduzir movimento (escolha do jogador
vence o sistema).

## Etapa 1 — Luz ✅ (2026-12-12, commit 282ba2c)
Lightmap quantizado com dithering ordenado, emissivos com núcleo, color
script por região/horário, paleta-mestre com teste, flag A/B "Luz
aprimorada". Relatório: `TRILHA-B1.md`. Pendente só o A/B do dono no
aparelho.

## Etapa 2 — Arte e identidade
Tudo que o olho vê, numa passagem só:
- Contorno colorido automático (sel-out) nos atores + teste de silhueta
  automatizado; rostos Tier 2 e âncoras corrigidos.
- Rampas nomeadas por material com hue-shifting + teste de paleta.
- Patente visual: elite com aura/escala, chefes maiores com cor-assinatura.
- Redesenho de forma dos monstros que falharem no teste de silhueta
  (Harpia/Rainha, Salamandra, Caranguejo, Brigão, Afogado, Malachar e
  demais apontados na auditoria).
- Equipamento visível completo em camadas assadas no cache: arma, escudo,
  elmo, armadura, botas, luvas, amuleto, anel; raridade por material/gema;
  aura de set 2/4/6/8; retrato e tela inicial incluídos; fim da espada
  fantasma.
- Idle por tipo, antecipação de ataque inimigo, morte com dissolução.
- Identidade do título estendida ao jogo: tokens semânticos únicos, poda
  do CSS morto, Cinzel nos títulos de painel, um ouro só, ícones SVG num
  sistema só.

## Etapa 3 — Decisão e cerimônia
Tudo que a mão e o ouvido sentem:
- Batalha agrupada em 4–5 verbos com divulgação progressiva, HP/MP do
  herói junto aos comandos, barra por inimigo, atalhos visíveis no desktop.
- Menus agrupados em 4–5 destinos; layout de retrato por zonas do polegar.
- Juice e som com assinatura distinta por desfecho; números de dano com
  hierarquia; barra de HP com rastro; cerimônia de recompensa (loot por
  raridade, contadores, level up, toast de quest entregue).
- Feedback que falta, transições tokenizadas, acessibilidade completa
  (trap de Tab no título, progressbar, região viva enxuta).

## Etapa 4 — Fechamento singleplayer
PWA instalável e offline a partir do Pages; playtest completo do dono e
ajustes finos; portão de decisão da B2 (camada WebGL2 de luz/pós, só com
aval explícito); estado registrado no Notion. itch.io é vitrine opcional
depois desta etapa, se o dono quiser.

## Etapa 5 — Multiplayer: fundação (Aldenor 4.0)
- Fechar as 7 decisões do master design (dupla privada sem matchmaking/
  PvP/chat; começar juntos no Capítulo I; loot/XP/ouro por pessoa com flags
  coletivas; pausa em desconexão; sem importar solo→coop na v1; stack
  Cloudflare; quem é o segundo jogador de teste em aparelho real).
- Preflight de infraestrutura: Cloudflare Workers + Durable Objects
  (conta e deploy só com aprovação do dono).
- Core compartilhado com adapters solo/coop — a Trilha E como ponte: RNG
  semeado em encontros/loot, resolvedor de turno completo testado, ESM/
  tipagem leve folha por folha onde o core exigir.
- Vertical slice cooperativo em Pedraverde para exatamente dois humanos.
- Singleplayer preservado, com paridade testada a cada passo.

## Etapa 6 — Multiplayer: campanha e release
Combate em dupla (PLAN/LOCK/RESOLVE, proteger, sincronia, resgate);
campanha Capítulos I+II completa em coop; polimento; teste em dois
aparelhos reais; release com aprovação do dono.

## Fora do plano (registrado)
Capítulo III: hoje é só gancho narrativo, sem conteúdo autorizado.
Nenhuma etapa executa multiplayer, conta externa ou deploy além do Pages
sem aprovação explícita do dono naquela etapa.

# ALDENOR 4.0 — Companheiros do Amanhecer: plano fundamentado (2026-12-12)

Atualização do master design do Notion (2026-12-11) contra o contexto real
de hoje. O design original continua válido no mérito; o que muda são as
premissas de estado, hospedagem, arquitetura e sequência. Nada aqui autoriza
execução: é a base para o Christyan aprovar, ajustar ou adiar.

## O que mudou desde o documento original

1. **Capítulo II está concluído e validado**, não em execução. As nove
   aplicações da expansão + correção do gate de chefes estão no jogo:
   cinco classes com cerimônia de Eldrin, combate por distância, Costa do
   Naufrágio, Minas de Brasa, sistemas de desafio (status/elementos,
   relíquias, elites), NG+ tiers 0–3 e quest final Dois de três. Gate de
   chefes fechado em 8–12 ações comprometidas nas cinco classes (Harpia
   Rainha 95 HP/13 ATK, Forjador Cego 145 HP, couraça de chefe Tier 2).
   Mapa melhorado e traçado dourado de missões aplicados em 2026-12-12.
2. **As tensões que o documento mandava auditar já têm resposta no código:**
   cerimônia preserva nível/XP/ouro/talentos/aparência/itens e HP/MP atuais
   mesmo acima do novo máximo derivado; skills = fundação + uma assinatura
   de nível 4 por classe; drop = 40% comum / 100% chefe-mini, exatamente
   1 item, pity pessoal 20/40/75; save v4 com CRC32 e migração v2/v3;
   NG+ implementado com `ngPlus.tier`. A base canônica de integração é a
   build atual, não um snapshot futuro.
3. **Hospedagem mudou.** O jogo migrou para o GitHub (repo público
   `zBeyond5/aldenor`, `original/` preservado byte a byte, `src/` com 25
   arquivos concatenados por `build.js` sem dependências, testes em Node,
   Actions). O frontend público passa a ser o GitHub Pages
   (`zbeyond5.github.io/aldenor`) — deploy ainda retornando 404 em
   2026-12-12, pendente de correção na aba Actions/Settings. Isso
   simplifica o preflight de rede do §10.1 original: origem conhecida e
   estável, sem iframe opaco do Muse, CORS/WSS entre Pages e backend
   testáveis de verdade. Cookie cross-site continua improvável; token de
   sessão em memória + segredo de recuperação segue sendo o desenho certo,
   e o localStorage da origem do Pages é persistente para guardar a
   identidade do dispositivo com consentimento.
4. **Existe um plano de upgrade aprovado em paralelo** (luz, PWA,
   arquitetura), com a Fase 0 — testes de save/combate/pathfinding +
   smokes Playwright — já aprovada. Essa fase é pré-requisito direto das
   Fases 0–1 do 4.0: sem rede de testes e sem core extraível, multiplayer
   vira reescrita disfarçada.
5. **Fluxo de implementação mudou:** o Codex pode trabalhar direto no
   repositório com diff revisável (sempre com autorização por tarefa, como
   manda a regra vigente), e cada fase termina publicada pelo Actions
   atrás de flag, não como build solta no card.

## Sequência unificada recomendada

1. **Destravar o Pages** (404 atual) — sem frontend público estável não há
   preflight de rede honesto.
2. **Upgrade Fase 0** — rede de testes (save v2–v4, migração, checksum,
   combate, pathfinding) + smokes Playwright em retrato. Serve ao upgrade
   e ao 4.0 ao mesmo tempo.
3. **4.0 Fase 0 — Preflight de infraestrutura** — conta Cloudflare
   (criação e deploy só com aprovação explícita), Worker + Durable Object
   de staging, prova de WSS/CORS/reconexão entre Pages e backend com dois
   navegadores/dispositivos reais. Gate: rede real comprovada ou blocker
   explícito, como o documento original exige.
4. **4.0 Fase 1 — Core compartilhado** — extrair regras puras dos arquivos
   numerados de `src/game/` (dados e fórmulas já estão semi-separados),
   adapters solo/coop, paridade solo provada pelos testes da etapa 2.
5. **4.0 Fases 2–4** — identidade/lobby/persistência, vertical slice em
   Pedraverde, combate cooperativo (PLAN/LOCK/RESOLVE, proteger, sincronia,
   resgate), cada uma com seu gate do documento original.
6. **4.0 Fases 5–7** — campanha completa I+II, polimento, release com
   aprovação explícita.
7. **Upgrade visual (luz/PWA) intercalado** — Fase 1 do upgrade (lightmap
   Canvas) pode entrar entre as etapas 4 e 5 sem conflito; a camada
   WebGL2 de luz/pós só depois do combate coop estável, para não somar
   duas frentes de risco. PWA quando o Pages estiver estável.

## Decisões do documento original a confirmar

São recomendações fechadas do master design, não decisões já tomadas pelo
Christyan. Confirmar ou trocar antes da Fase 0 do 4.0:

- Dupla privada permanente, exatamente dois humanos, sem matchmaking/PvP/
  chat livre/voz.
- Ambos começam juntos no Capítulo I; classes escolhidas após Malachar.
- Loot e recompensas por pessoa (até dois drops por encontro), flags e
  troféus coletivos; singleplayer mantém 1 item por drop.
- Pausa segura em desconexão; nenhum avanço unilateral de história.
- Sem importar save solo para coop na primeira versão.
- Cloudflare Workers + Durable Objects como stack (alternativa Colyseus
  só se Cloudflare inviável); custo dentro do free tier a revalidar na
  data do deploy, gasto só com aprovação.
- Quem é o segundo jogador dos testes reais (dois dispositivos, duas
  redes) — sem ele, os gates de diversão ficam emulados, e isso deve ser
  declarado, não disfarçado.

## Riscos e limites honestos

- Multiplayer é o maior salto de escopo do projeto: backend autoritativo,
  segurança, reconexão e balanceamento em dupla. O documento original já
  trata isso com gates; a tentação a evitar é pular o preflight.
- Custo zero não é garantido: free tier do Cloudflare tem cotas diárias;
  exceder pode derrubar o serviço no dia. Telemetria e alarmes de cota
  fazem parte da Fase 2 em diante.
- Singleplayer preservado integralmente é critério de aceite, não
  consequência automática: paridade solo testada a cada fase.
- Nenhuma fase do 4.0 começa sem autorização da fase anterior entregue e
  validada; Codex é pedido fase a fase.

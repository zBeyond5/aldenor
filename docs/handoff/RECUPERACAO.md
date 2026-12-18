# Recuperação — incidentes conhecidos e como sair deles

Diagnóstico antes de ação: reproduzir, medir, achar a causa raiz.
Nunca repetir uma ação irreversível sem conferir se ela já surtiu
efeito. Registrar o incidente e a correção no Notion/ESTADO-ATUAL.

## Staging servindo build velha ou divergente

Sintoma clássico: correção publicada, playtest mostra o defeito
igual. Causas provadas, nesta ordem:

1. **Deploy caiu em Preview** — Pages de staging só atualiza o link
   principal com `--branch staging`. Redeployar na branch certa.
2. **CDN propagando** — esperar ~1–2 min e reconferir.
3. **Falso alarme de hash** — comparar hash normalizado (sem o bloco
   `__ALDENOR_BUILD__`), nunca o cru. Ver FERRAMENTAS.md.
4. **Worker atrás do frontend** — conferir `/health`: protocolo e
   digest têm que bater com a build. Se o servidor mudou, deploy do
   Worker `--env staging` e contrato contra a URL real.

Se a verificação falhar depois de publicar: redeployar a build
anterior conhecida-boa e declarar a divergência; meia fatia nunca
fica no staging.

## Push falhou

- `"no repository at origin"` — o repo local não tem remote; a rota
  é o conector `push-files` com manifesto de árvore completa
  (FERRAMENTAS.md). Não é falta de aprovação nem de rede.
- Aprovação pendente/negada no cartão: não insistir nem repetir em
  loop. Trabalho local continua; push agrupado vai na próxima
  entrega aprovada. Registrar no ESTADO-ATUAL que o remoto está atrás.
- Push aceito mas remoto divergente: conferir árvore remota completa
  e CI; snapshot parcial é a causa histórica — republicar a árvore
  rastreada inteira, sem `--force`.

## Save corrompido ou incompatível

- O jogo guarda backups rotativos do autosave (`.bak1–.bak3`) e
  recupera de autosave corrompido; export/import por código ou
  arquivo tem checksum.
- Save antigo tem que carregar: migração é aditiva e testada
  (v2/v3 → v4). Se uma mudança quebra save, a mudança está errada,
  não o save.
- Nunca "consertar" save de jogador editando estado na mão sem
  backup do original e sem registrar o que foi feito.

## Campanha coop travada

- Diálogo sem saída, card de missão sumido e proposta órfã já foram
  bugs reais: FECHAR sempre presente, banner de proposta fora do
  painel e acionável em qualquer superfície, expiração proativa com
  aviso, `travel.cancel`/`ngplus.cancel` existem.
- Campanha travada migra sem reabrir diálogo obsoleto; desconectar
  pausa sem apagar identidade; `recover` rotaciona o token e revoga
  socket antigo.
- Provar com dois navegadores/contextos contra o servidor real, em
  390×844, incluindo um jogador longe do outro e desconexão no meio
  da batalha. Teste unitário não prova softlock resolvido.
- Rollback de servidor não reverte estado SQLite da campanha:
  mudança de formato exige migração na leitura compatível por pelo
  menos um deploy.

## CI quebrada

- Ler o log antes de chutar: já houve Playwright sem suporte ao
  chromium-headless-shell no runner novo (correção: job em
  `ubuntu-24.04`, `npm ci`, `npx playwright install --only-shell
  chromium`).
- Workflow (`.github/workflows/ci.yml`) o conector não publica;
  edição de workflow é commit web do Christyan, **na branch certa**
  — editar na `main` por engano já foi armadilha mapeada.
- Typecheck remoto não executado é NOT RUN, não PASS. Declarar como
  tal no relatório.

## Executor parado ou trabalho invisível

- Build/missão pausada além do comum: diagnosticar a causa (espera
  de aprovação, ferramenta travada, contexto estourado) em vez de
  só esperar. Aprovação de push nunca bloqueia trabalho local.
- Silêncio por desenho lê como não-execução: relatar a cada fatia
  fechada, com o que mudou na tela e o próximo passo.
- Antes de retomar trabalho interrompido, ler o checkpoint da missão
  e o `git status`/`git log`: conferir o que já foi feito antes de
  repetir qualquer passo.

## Rollback geral

- Ponto de retorno por tag de checkpoint e pela pasta `original/`
  (build pré-migração intacta). Voltar código é redeployar a build
  anterior conhecida-boa e verificar o link exato de novo.
- Rollback não apaga save nem campanha: compatibilidade de formato
  é o que torna o retorno seguro.

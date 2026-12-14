# Aldenor Coop — servidor local (Missão 01)

Fundação autoritativa local, sem deploy/gasto. Wrangler/Miniflare não
estavam disponíveis offline: o contrato roda num servidor Node real
(HTTP + SSE, persistência atômica em `server/data/*.json`) e o
adaptador Cloudflare (`worker.js` + `wrangler.toml`, Durable Object
SQLite) está estruturado sobre a mesma lógica pura (`room.js`), mas
**não testado** — validar no preflight antes de qualquer deploy.

## Iniciar
```bash
node server/node-server.js        # http://127.0.0.1:8787
node build.js                     # jogo solo (inalterado)
# abrir dist/index.html?coop=1    # UI coop atrás de feature flag
```

## Contrato
- `POST /campaigns` cria dupla + convite (15 min, uso único)
- `POST /campaigns/:id/join {invite}` segundo jogador (limite 2)
- `POST /campaigns/:id/recover {recovery}` retoma identidade
- `POST /campaigns/:id/ready` (header `x-token`); dois prontos = ativo
- `POST /campaigns/:id/command` comando com id/revisão/fingerprint;
  recibo persistido, duplicado não reaplica, rejeição não muta/RNG
- `GET /campaigns/:id/snapshot`, `GET /campaigns/:id/events` (SSE;
  fechar a conexão pausa a sessão)

Estado: mundo coletivo + jogadores por ID (inventário/ouro/pity por
pessoa), revisão autoritativa, RNG do servidor (core/rng.js).
Segredos só como hash SHA-256 no estado; token/recuperação nunca em URL.

## Prova
`node --test tests/multiplayer-server.test.js` — dois clientes
independentes, movimento validado, adversariais, pausa/reconexão e
reinício do servidor recuperando o estado.

## Limitações / handoff Missão 02
Exploração cooperativa completa (mapa/colisão reais), combate PLAN→LOCK
→RESOLVE com dois heróis no Core, WebSocket hibernation no DO e
preflight Cloudflare (conta/cotas/CORS) com aprovação do proprietário.

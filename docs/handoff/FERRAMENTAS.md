# Ferramentas, comandos, deploy e push

Node 22. Instalar dependências uma vez: `npm ci`.

## Portões (rodar antes de publicar qualquer coisa)

```bash
npm test                        # suíte completa (node --test)
npm run typecheck:core          # Core tipado
npm run typecheck:server        # servidor tipado
npm run test:smoke              # Playwright (builda antes)
node server/gen-world-data.mjs --check   # se tocou catálogo/mapa/coop
node tools/regressao.mjs        # regressão jogável, quando aplicável
```

Mudou `ENEMIES`, mapa ou catálogo solo? Regenerar os dados do coop
(`node server/gen-world-data.mjs`) e conferir com `--check` — o
servidor lê a cópia gerada e o digest muda.

Ferramentas do repo em `tools/` (usar antes de reescrever):
`captura.mjs` (captura real 390×844), `auditoria-mapas.mjs`,
`auditoria-contraste.mjs`, `auditoria-toque.mjs`, `sim-*.mjs`
(balanceamento por simulação) e `regressao.mjs`.

## Build local

```bash
npm run build        # gera dist/index.html autocontido
```

Build de staging/produção sem endpoint HTTPS **falha de propósito**
(sem localhost silencioso).

## Deploy de staging (único deploy autorizado por padrão)

Frontend e Worker são separados. Ordem: frontend primeiro, Worker
depois, quando os dois mudam.

```bash
ALDENOR_ENV=staging \
ALDENOR_COOP_ENDPOINT=https://aldenor-coop-staging.hlivescript.workers.dev \
node build.js
npx wrangler pages deploy dist --project-name aldenor-staging --branch staging
npx wrangler deploy --config server/wrangler.toml --env staging   # só se o servidor mudou
```

**Armadilha conhecida:** a branch de produção do Pages de staging é
`staging`. Deploy em outra branch cai em Preview e **não atualiza**
https://aldenor-staging.pages.dev — já fez correção boa parecer
falha em playtest. Sempre `--branch staging`.

Produção (`--env production`, merge na `main`) só com decisão
explícita do Christyan. Conta Cloudflare é dele, plano gratuito
autorizado para staging; nunca expor credencial nem código de
dispositivo.

## Verificar o link exato (obrigatório após deploy)

Publicar não é o deploy aceitar: é o link que ele joga servir a
build nova.

1. Baixar https://aldenor-staging.pages.dev e conferir HTTP 200.
2. Comparar o hash **normalizado** da página servida com o de
   `dist/index.html`, removendo o bloco `window.__ALDENOR_BUILD__`
   dos dois lados — o hash cru sempre difere (configuração muda
   entre local e staging) e comparar cru gera falso alarme.
3. Conferir o bloco de build: ambiente staging, transporte
   websocket, protocolo 2.
4. `GET https://aldenor-coop-staging.hlivescript.workers.dev/health`
   → `ok`, protocolo e `worldDataDigest` batendo com a build.
5. Propagação de CDN leva ~1–2 min: se divergir, esperar e
   reconferir antes de declarar divergência.

## Push ao GitHub

Repo público `zBeyond5/aldenor`. Cada push exige aprovação do
Christyan. Regras:

- Um push agrupado por entrega fechada; commits locais granulares.
- Publicar a **árvore rastreada completa** (`git ls-files`), nunca
  snapshot parcial — snapshot parcial já divergiu o remoto duas
  vezes. Manifesto NUL-delimitado fora da pasta-fonte.
- Rota atual no ambiente do Luke: conector GitHub `push-files`
  (o repo local não tem remote configurado; `git push` falha com
  "no repository at origin"). Limitação honesta: essa rota publica
  um snapshot da árvore num commit só — o histórico granular local
  não vai ao remoto. Push git de verdade, com remote e credencial
  do Christyan, é a evolução recomendada para trabalho multi-IA.
- Depois do push: conferir a árvore remota completa e a CI naquele
  estado antes de declarar publicado. Nunca `--force`.

## Nunca commitar

Segredos e credenciais de qualquer tipo, `.wrangler/`, `dist/`,
`node_modules/`, `test-results/`, `playwright-report/`, saves
pessoais, tokens de campanha. O `.gitignore` cobre os gerados;
segredo é responsabilidade de quem commita — conferir
`git status` e o diff antes de cada commit.

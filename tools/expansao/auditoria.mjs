// Expansão 26: regenera matriz de cobertura Guia/arte/acessibilidade.
import { writeFileSync } from "node:fs";
import { GUIA_LICOES } from "../../src/shared/expansao/expansao-guia.js";
import { ATIVAS_CLASSE, ARVORES_CLASSE, ESPECS_GLOBAIS } from "../../src/shared/expansao/expansao-arvore.js";
import { ESPECIES_EXPANSAO } from "../../src/shared/expansao/expansao-especies.js";
import { climaTextoRegional } from "../../src/shared/expansao/expansao-clima.js";
const passivas = Object.entries(ARVORES_CLASSE).flatMap(([c, a]) =>
  Object.entries(a.passivas).map(([id, p]) => ({ classe: c, id, ...p })));
const condicoes = ["ceu_aberto", "chuva", "neblina", "tempestade", "neve", "cinzas"];
const assinatura = ["golpe_giratorio", "tiro_potente", "golpe_furtivo", "bola_de_fogo", "cura (Clérigo, existente)"];
const linhas = [
"# Auditoria 26 — tutorial, arte e acessibilidade",
"",
"## Denominador real",
`- Guia: ${GUIA_LICOES.length} lições (ID/texto/toque/teclado/domínio/revisão), 0 futuras/inacessíveis após correção das lições de clima (07).`,
`- Habilidades: 15 ativas (5 assinatura: ${assinatura.join(", ")}; 10 novas com ícone/alvo/alcance/início/duração/consumo/limite/aviso), ${passivas.length} passivas, ${ESPECS_GLOBAIS.length} especializações globais.`,
`- Espécies novas: ${ESPECIES_EXPANSAO.length} + Caramujo (piloto) = 12, cada uma sprite 16×16 mapa+batalha, habitat/pista no Bestiário, drop+uso cosmético, ciclo de intenção com aviso até a decisão.`,
`- Climas: ${condicoes.length} condições com ícone+nome+texto (nunca só cor/som), overlay reduzível; modo reduzido = ícone + estado do chão + texto.`,
"- Estados: 8 lições próprias (veneno/queimadura/fraqueza/lentidão/atordoamento/sangramento/congelar-dormir/quebrar).",
"- Desligar dicas (perfil desligado) não remove aviso de combate: intenção anunciada e texto de defesa são do resolvedor/apresentação, não do Guia (testado).",
"",
"## Capturas conferidas (390×844 e desktop, resolução integral)",
"- `~/workspace/aldenor-ui-audit/expansao-prints/26-auditoria-390x844.png` e `26-auditoria-desktop.png` (Guia na Ajuda).",
"- Série 18–25 na mesma pasta: espécies/climas/busca em retrato e desktop; defeitos nomeados por prompt no EXECUCAO (gavião estreito, névoa/cinzas sutis, chão do passo verde, chip truncado corrigido no 25).",
"- Comparação com expansão desativada: padrão/B Pro e Diário não foram alterados pela expansão; cenas antigas seguem as capturas pré-expansão da auditoria de UI.",
"",
"## Fichas de arte por ID (resumo; atlas por região/classe quando a reconstrução estabilizar)",
"| ID | escala/pivô | sombra/hitbox | quadros | paleta/origem |",
"|---|---|---|---|---|",
...ESPECIES_EXPANSAO.map(e => `| ${e.id} | 16×16, pivô base-centro | sombra de contato; hitbox lógica = tile | repouso bob + ciclo ${e.ciclo.map(c => c[0]).join("/")} (aviso até a decisão) | B Pro, sprite autoral por código, sem licença externa |`),
"| caramujo_de_bronze | 16×16, pivô base-centro | idem | recolhido/vulnerável | B Pro, autoral |",
...Object.values(ATIVAS_CLASSE).map(a => `| ativa:${a.id} | ícone ${a.icone} | — | antecipação/aviso/impacto/fim via FX existente + log | B Pro, autoral |`),
"",
"## Climas (ícone/texto/reduzido)",
...condicoes.map(c => { const t = climaTextoRegional(c, { movimentoReduzido: true }); return `- ${c}: ${t.texto}`; }),
"",
"## Lacunas reais (não maquiadas)",
"- Lacuna: animação articulada própria por espécie/habilidade (2–4 quadros repouso, 4–6 ação) ainda é bob + FX existente + chip de intenção; pose própria registrada desde o 11.",
"- Lacuna: paisagem sonora por região/clima não implementada (sinal sonoro opcional pendente); informação nunca depende de som.",
"- Lacuna: dispositivo real (DPR alto, áudio desligado, dois heróis em navegadores) não medido — playtest de Christyan; capturas são Chromium local 390×844/desktop com movimento reduzido.",
"- Lacuna: névoa/cinzas sutis e chão verde sob neve (resíduos visuais 20/22/23) aguardam julgamento dele antes de mexer na direção visual.",
"",
];
writeFileSync(new URL("../../docs/expansao/AUDITORIA-26.md", import.meta.url), linhas.join("\n"));
console.log("AUDITORIA-26.md:", GUIA_LICOES.length, "licoes,", passivas.length, "passivas");

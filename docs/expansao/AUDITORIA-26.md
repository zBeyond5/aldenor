# Auditoria 26 — tutorial, arte e acessibilidade

## Denominador real
- Guia: 56 lições (ID/texto/toque/teclado/domínio/revisão), 0 futuras/inacessíveis após correção das lições de clima (07).
- Habilidades: 15 ativas (5 assinatura: golpe_giratorio, tiro_potente, golpe_furtivo, bola_de_fogo, cura (Clérigo, existente); 10 novas com ícone/alvo/alcance/início/duração/consumo/limite/aviso), 20 passivas, 8 especializações globais.
- Espécies novas: 11 + Caramujo (piloto) = 12, cada uma sprite 16×16 mapa+batalha, habitat/pista no Bestiário, drop+uso cosmético, ciclo de intenção com aviso até a decisão.
- Climas: 6 condições com ícone+nome+texto (nunca só cor/som), overlay reduzível; modo reduzido = ícone + estado do chão + texto.
- Estados: 8 lições próprias (veneno/queimadura/fraqueza/lentidão/atordoamento/sangramento/congelar-dormir/quebrar).
- Desligar dicas (perfil desligado) não remove aviso de combate: intenção anunciada e texto de defesa são do resolvedor/apresentação, não do Guia (testado).

## Capturas conferidas (390×844 e desktop, resolução integral)
- `~/workspace/aldenor-ui-audit/expansao-prints/26-auditoria-390x844.png` e `26-auditoria-desktop.png` (Guia na Ajuda).
- Série 18–25 na mesma pasta: espécies/climas/busca em retrato e desktop; defeitos nomeados por prompt no EXECUCAO (gavião estreito, névoa/cinzas sutis, chão do passo verde, chip truncado corrigido no 25).
- Comparação com expansão desativada: padrão/B Pro e Diário não foram alterados pela expansão; cenas antigas seguem as capturas pré-expansão da auditoria de UI.

## Fichas de arte por ID (resumo; atlas por região/classe quando a reconstrução estabilizar)
| ID | escala/pivô | sombra/hitbox | quadros | paleta/origem |
|---|---|---|---|---|
| besouro_de_ambar | 16×16, pivô base-centro | sombra de contato; hitbox lógica = tile | repouso bob + ciclo refletindo/abertura/investida (aviso até a decisão) | B Pro, sprite autoral por código, sem licença externa |
| gaviao_do_meio_dia | 16×16, pivô base-centro | sombra de contato; hitbox lógica = tile | repouso bob + ciclo circulando/mergulho/pousado (aviso até a decisão) | B Pro, sprite autoral por código, sem licença externa |
| ra_de_vidro | 16×16, pivô base-centro | sombra de contato; hitbox lógica = tile | repouso bob + ciclo inflando/salto/pouso (aviso até a decisão) | B Pro, sprite autoral por código, sem licença externa |
| cao_de_cerracao | 16×16, pivô base-centro | sombra de contato; hitbox lógica = tile | repouso bob + ciclo pegadas/bote/recuo (aviso até a decisão) | B Pro, sprite autoral por código, sem licença externa |
| mariposa_do_farol | 16×16, pivô base-centro | sombra de contato; hitbox lógica = tile | repouso bob + ciclo reflexo/verdadeiro/giro (aviso até a decisão) | B Pro, sprite autoral por código, sem licença externa |
| caranguejo_para_raios | 16×16, pivô base-centro | sombra de contato; hitbox lógica = tile | repouso bob + ciclo carregando/descarga/repouso (aviso até a decisão) | B Pro, sprite autoral por código, sem licença externa |
| raia_de_vendaval | 16×16, pivô base-centro | sombra de contato; hitbox lógica = tile | repouso bob + ciclo circulando/rajada/pouso (aviso até a decisão) | B Pro, sprite autoral por código, sem licença externa |
| lobo_de_geada | 16×16, pivô base-centro | sombra de contato; hitbox lógica = tile | repouso bob + ciclo marcando/primeiro_bote/segundo_bote/recuo (aviso até a decisão) | B Pro, sprite autoral por código, sem licença externa |
| ibex_de_cristal | 16×16, pivô base-centro | sombra de contato; hitbox lógica = tile | repouso bob + ciclo baixando/investida/pos_investida (aviso até a decisão) | B Pro, sprite autoral por código, sem licença externa |
| salamandra_de_fuligem | 16×16, pivô base-centro | sombra de contato; hitbox lógica = tile | repouso bob + ciclo acumulando/brasas/ventre (aviso até a decisão) | B Pro, sprite autoral por código, sem licença externa |
| corvo_da_forja | 16×16, pivô base-centro | sombra de contato; hitbox lógica = tile | repouso bob + ciclo sinalizando/imitando/investida (aviso até a decisão) | B Pro, sprite autoral por código, sem licença externa |
| caramujo_de_bronze | 16×16, pivô base-centro | idem | recolhido/vulnerável | B Pro, autoral |
| ativa:muralha | ícone escudo | — | antecipação/aviso/impacto/fim via FX existente + log | B Pro, autoral |
| ativa:quebra_guarda | ícone faisca | — | antecipação/aviso/impacto/fim via FX existente + log | B Pro, autoral |
| ativa:passo_recuado | ícone passo | — | antecipação/aviso/impacto/fim via FX existente + log | B Pro, autoral |
| ativa:marca_caca | ícone pena | — | antecipação/aviso/impacto/fim via FX existente + log | B Pro, autoral |
| ativa:cortina_fumaca | ícone fumaca | — | antecipação/aviso/impacto/fim via FX existente + log | B Pro, autoral |
| ativa:lamina_retorno | ícone lamina | — | antecipação/aviso/impacto/fim via FX existente + log | B Pro, autoral |
| ativa:laco_gelo | ícone gelo | — | antecipação/aviso/impacto/fim via FX existente + log | B Pro, autoral |
| ativa:descarga_arcana | ícone anel | — | antecipação/aviso/impacto/fim via FX existente + log | B Pro, autoral |
| ativa:elo_luz | ícone elo | — | antecipação/aviso/impacto/fim via FX existente + log | B Pro, autoral |
| ativa:selo_aurora | ícone selo | — | antecipação/aviso/impacto/fim via FX existente + log | B Pro, autoral |

## Climas (ícone/texto/reduzido)
- ceu_aberto: ☀ Céu aberto (efeitos reduzidos: ícone e texto)
- chuva: ☂ Chuva (efeitos reduzidos: ícone e texto)
- neblina: ≋ Neblina (efeitos reduzidos: ícone e texto)
- tempestade: ⚡ Tempestade (efeitos reduzidos: ícone e texto)
- neve: ❄ Neve (efeitos reduzidos: ícone e texto)
- cinzas: ∴ Cinzas (efeitos reduzidos: ícone e texto)

## Lacunas reais (não maquiadas)
- Lacuna: animação articulada própria por espécie/habilidade (2–4 quadros repouso, 4–6 ação) ainda é bob + FX existente + chip de intenção; pose própria registrada desde o 11.
- Lacuna: paisagem sonora por região/clima não implementada (sinal sonoro opcional pendente); informação nunca depende de som.
- Lacuna: dispositivo real (DPR alto, áudio desligado, dois heróis em navegadores) não medido — playtest de Christyan; capturas são Chromium local 390×844/desktop com movimento reduzido.
- Lacuna: névoa/cinzas sutis e chão verde sob neve (resíduos visuais 20/22/23) aguardam julgamento dele antes de mexer na direção visual.

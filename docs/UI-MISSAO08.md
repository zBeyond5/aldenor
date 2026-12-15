# Missão 08 — Global UI/UX Redesign (PARTIAL até playtest humano)

Pipeline DEC-015. Direção comparada em 390×844: A "bronze enxuto"
(identidade 3.5) escolhida; B "pergaminho claro" rejeitada (quebra a
noite medieval, contraste pior sobre o cenário); C "só ícones"
rejeitada (ilegível para quem chega). Capturas antes/depois e prints
por superfície em `~/workspace/aldenor-08/` (fora do repo).

## O que mudou
- Menu: Continuar / Nova aventura / Cooperativo / Configurações.
  Carregar jogo vive em Configurações.
- Criação: nome + dificuldade + iniciar numa tela; desafios e
  personalização de aparência atrás de disclosure.
- Coop: Continuar primeiro (se houver), nome + Criar campanha como
  ação principal; Entrar com convite e Recuperar sob demanda.
  Lobby: Convidar (compartilhamento nativo, fallback copiar link),
  código/link/renovar sob demanda.
- HUD: sem XP% nem fase permanentes, sem legenda do minimapa, som
  como ícone. Objetivo em chip único.
- Personagem/Mochila: sem duplicar consumíveis; conjunto Amanhecer
  sob demanda; nota de bolsa só quando cheia; categorias nomeadas
  (Equipamentos / Materiais e Missão).
- Combate: motivos limitados aos 2 primeiros; linha de dificuldade
  removida (relíquias ativas continuam visíveis).
- UX writing: sem PLAN/LOCK/RESOLVE, checkpoint, dano bruto,
  "Sair (guardar identidade)", "Confirmar travessia" → Viajar juntos.
- Dev fora da vista: medidor de FPS e endereço do servidor só com
  `?dev=1`; erro de conexão sem URL do backend.
- Design system: tokens carvão/bronze/marfim, moldura 9-slice via
  border-image em gradiente (sem asset), alvos ≥44px, botão afunda
  2px, foco visível, entrada com easing, safe areas, movimento
  reduzido respeitado (CSS e preferência do jogo).

## Métricas antes × depois (contagem na tela, 390×844)
- Menu principal: 5 → 4 itens.
- Coop inicial: 4 cartões/formulários simultâneos → 1 ação principal
  + 2 disclosures fechados.
- Criação: rolagem obrigatória → cabe numa tela sem rolar.
- HUD permanente: 8 informações → 5 (nome/nível, HP, MP, XP fina, ouro).
- Personagem: 10 cartões → 6. Mochila: 6 cartões → 2.

## Validação
171/171 testes (6 novos em tests/ui-missao08.test.js), typecheck,
build, 15/15 smokes, contrato remoto 13/13, lobby real com dois
contextos contra servidor local, staging publicado na branch
`staging` do Pages e conferido por HTTP (hash idêntico ao dist).

## Limitações declaradas
- Loja coop e inventário coop continuam listas funcionais (sem o
  refinamento visual da loja solo); drawer/panel coop não unificados.
- Abas do menu continuam 9 (roláveis com snap, ativa sempre visível),
  não reagrupadas em 5.
- Ajuda ainda contém spoilers do Capítulo II.
- styles.css não consolidado arquivo a arquivo; o design system é a
  seção final documentada que unifica as superfícies.
- Sem playtest humano: veredito máximo PARTIAL.

Rollback: republicar o dist anterior no Pages staging
(`wrangler pages deploy dist --project-name aldenor-staging
--branch staging`) a partir do commit anterior da branch.

## Polimento soft (2026-12-14 22:34, pedido dele, PARTIAL)
"Tudo mais soft e menos agressivo, harmonia e incorporação visual,
evitar muitos elementos numa tela só." Camada final em styles.css:
tokens dessaturados, painéis translúcidos de borda única (sem
moldura dupla), botões sem sombra dura/recorte, ghost sem navy
residual, selos como texto discreto, HUD translúcido, barras
dessaturadas, respiro maior. Elementos removidos por redundância:
lobby 4 pílulas → 1 linha de estado (sem "Conectado"); diário sem
selo "Disponível" (4→0 na tela inicial); talentos sem
"Disponível/Sem pontos" por linha (4→0). Selos de exceção
(Em andamento, Completa, Pronta para entregar, Máximo,
desconectado) preservados. Capturas antes/depois 390×844 e prints
por superfície em `~/workspace/aldenor-08/polimento/`.
Validação: 174/174 testes (3 novos), typecheck, 15/15 smokes,
contrato remoto 13/13, staging na branch `staging` conferido por
HTTP (hash idêntico ao dist). PARTIAL até o playtest dele.

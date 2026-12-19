# 18 — Migração completa, etapa 6: interiores (?art=pro)

Base: Pedraverde B Pro melhorada (docs/art/10) + inventário da
validação 10 rodadas + etapas 1–5 (docs/art/13–17). Só apresentação
`?art=pro`; baseline, hybrid, signature e padrão preservados
(capturas baseline conferem: painel sem cena, idêntico ao modelo).
Core/save/balance/coop intocados. Veredito máximo PARTIAL até
playtest de Christyan.

## Escopo honesto: quais interiores existem

O inventário (seção 2) é explícito: interior de casa/loja/forja
**não existe como mapa** — é painel DOM sobre o exterior; os mapas
interiores (Cripta, Farol, Minas, Coração, Galeria) já foram
migrados nas etapas 2–4. A etapa 6 fecha os dois lados sem inventar
mapa novo (inventar mudaria modelo/save/coop): (a) os três
interiores de serviço que faltavam — Forja do Borin (comprar/
forja/vender), Banca do Tomas e Banca do Ivo — ganham cena interior
B Pro no topo do painel, só no pro; (b) passe de coesão nos cinco
mapas interiores com correção do resíduo nomeado da etapa 2
(colunas do Farol). Casas de Lia/Eldrin/Mira não têm interior
jogável nem painel próprio: diálogo continua o do modelo, declarado
— não foi fingido um interior que o jogo não tem.

## Cena interior (composição gate B, sobre o modelo)

- Parede contínua sem quadriculação (macro irregular que atravessa
  a cena, junta de pedra esparsa), três planos: janela em arco com
  o céu dos 4 horários ao fundo (telhados de Pedraverde no Borin,
  mar/vela no Tomas, mar no Ivo; Lua carmesim com disco e feixe),
  comerciante e props semânticos no meio, balcão contínuo em
  primeiro plano com itens do lugar. Profundidade sutil: paredes
  laterais em perspectiva, montantes, faixa baixa recuada, vinheta —
  nunca grade. Um foco por loja: boca da forja com arco de pedra,
  lamparina da banca, lente Fresnel do farol com feixe contido em
  varredura lenta.
- Componentes preservados: o comerciante é o sprite do modelo
  (Borin/Tomas via `portraitFor`; Ivo = ELDER com a paleta dele —
  `portraitFor` não o conhecia e caía no herói), atrás do balcão,
  respiro sutil. Props do lugar: suporte de armas, bigorna clássica
  com chifre/face/cintura no cepo e martelo encostado (Borin); rede
  com caimento e boias, âncora de braços curvos, corda deitada,
  caixote, barril e saco (Tomas); carta náutica com linha da costa
  e rosa dos ventos, escada maciça, lata de óleo e chave (Ivo).
  Abas, preços, ações e textos do painel intocados; a cena rola com
  o painel e o cabeçalho sticky continua logo abaixo.
- Horários/Lua: janela, feixe e tinta do interior inteiro seguem
  manhã/tarde/noite/Lua Sangrenta (âmbar, carvão quente, carmesim)
  sem apagar a leitura da lista.
- VFX com ciclo surgimento→deriva→fim: brasas da forja (mais na
  aba Forja, chama maior), motes de poeira nas bancas, cor pela Lua;
  reduzir movimento/flashes congela no estado médio e o loop morre
  quando o painel sai da tela.

## Mapas interiores (coesão + resíduo da etapa 2)

Cripta, Farol, Minas, Coração e Galeria conferidos em captura
manhã/Lua: composição das etapas 2–4 íntegra (tapete até o boss,
lanterna landmark, landmark cristal-ember, água espelhada).
Correção: as colunas do salão do Farol liam nichos escuros/caixas
empilhadas — as pontas da corrida vertical caíam no ramo parede e
viravam bloco escuro; agora a coluna inteira (pontas inclusive) é
fuste de pedra quente assentado no piso, com luz NW, sombra SE,
capitel/base claros e estreitos. Resíduos que seguem declarados das
etapas 3–4 (sarcófagos repetem por posição do modelo, piso das
Minas plano em área grande, traços da água da Galeria) não foram
reabertos nesta etapa.

## Rejeições internas (captura integral 390×844, uma a uma)

Antes: loja era lista sobre o exterior, sem interior nem
comerciante; horário só na faixa do mapa.
1ª passada: halo oval de borda dura, boca da forja lendo caixão,
bigorna cogumelo, espadas vela, rede grade (quadriculação), âncora
cruz, lanterna janela gradeada/alvo, carta gráfico em N, escada
flutuante → glow radial, arco de pedra com fogo largo e lenha,
bigorna clássica, lâminas diagonais, rede com caimento, âncora
curva, lente Fresnel com núcleo vertical, costa/rosa dos ventos,
escada maciça. 2ª passada: Lua oval e cena esticada na vertical —
a regra global de canvas (`aspect-ratio: 3/2`) mandava na cena;
aspect-ratio próprio 354/104. Coluna do Farol: bloco escuro
persistiu após clarear capitel/base; a causa era a detecção (pontas
fora da corrida), corrigida e recapturada.
Resíduos nomeados: cena é faixa de cabeçalho (~115px), não sala
jogável — decisão de escopo, não limitação escondida; cabeça do
Borin é a do sprite do modelo (careca/barba, lê vazia em escala 3);
espadas do suporte ainda finas; fogo da forja ainda triangular;
captura das Minas foi realocada pelo jogo para local seguro (toast
na captura), prova das Minas segue a da etapa 4. Enviar ao
Christyan: `loja-borin-manha`, `banca-ivo-noite`,
`interior-farol-salao-manha`.

## Prova

30 capturas 390×844 DSF2 (3 lojas × 4 horários + aba Forja × 4 +
4 baseline + 5 mapas interiores × manhã/Lua) olhadas uma a uma,
zero erros de página, em
`~/workspace/aldenor-ui-audit/migracao-completa/capturas-etapa06/`
(antes em `capturas-etapa06-antes/`, passadas em `-p1`/`-p2`).
Suíte 662/662, typecheck core/server ok. Sem staging/push. Notion
pendente do integrador.

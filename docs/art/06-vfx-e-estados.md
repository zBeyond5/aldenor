# 06 — VFX sempre: surgimento, reação, fim

Regra permanente do Christyan (2026-12-18): sempre que possível,
visual effects com o repertório estudado (pixelfx e afins), **sem
esperar pedido**. Efeito final é reimplementado por código no motor
genérico (anel+motes, cor por evento, forte/fraco) — referência de
look não vira asset copiado.

## Anatomia obrigatória de todo estado/ação
1. **Surgimento:** nasce com forma e cor do significado (barreira
   azul de defesa fecha ao redor do corpo, não pisca pronta).
2. **Reação:** responde a cada tipo de contato (barreira ondula/
   trinca no golpe físico, repele com anel no mágico, absorve com
   motes no projétil) e ao tempo (pulso fraco, nunca estático).
3. **Fim:** desintegra/dissolve com direção (sobe, cai, espalha);
   corte seco só onde o corte é a informação (morte → card, após a
   animação completa).

Vale para: defesa, buff/debuff, cura, dano, spawn, morte, drop,
level-up, coleta, porta, teleporte, clima, água, brasa, névoa.
Estado visual sem os três tempos é defeito, não simplicidade.

## Hierarquia e orçamento
- Fraco pequeno e raro; forte só no raro. Se todo golpe é explosão,
  nenhum golpe importa. Um foco por tela também vale para VFX.
- Cor é semântica fechada (`functional-vfx.json`) + forma; VFX pode
  sair da rampa do bioma, nunca da semântica.
- Tetos medidos: pool com teto por plataforma (120 mobile/240),
  dedupe anti-spam por posição+cor, zero `shadowBlur`, gradiente
  cacheado. VFX novo entra com custo medido (FPS/sonda de
  partículas antes/durante/depois prova spawn→fim melhor que foto).
- Orçamento de build não financia VFX apagando documentação nem
  corta efeito por teto histórico: categorias têm orçamento próprio
  (relatório 04 do pipeline); estouro se discute na categoria.

## Acessibilidade e legibilidade
- Reduzir movimento/flashes: interruptor global cobre todo efeito
  novo; pulso vira fade, flash vira mudança de valor sem estrobo.
- Efeito nunca esconde intenção, HP ou o ator por mais que o instante
  do impacto; partícula sobre o rosto do herói em idle reprova.
- Ambiente vivo é VFX também: folha, poeira, faísca, gota, espuma —
  barato, com teto por cena e desligável, é o que separa lugar de
  textura (ver biomas em 03).

# 11 — Migração integral B Pro melhorada (2026-12-18)
Decisão Christyan: reconstrução visual integral como camada de
upscaling fiel sobre os modelos existentes, preservando A/B/C/
Signature e o padrão até aprovação dele.
- `?art=pro` agora vale em todos os mapas (vila/floresta/lago,
  cripta, costa, farol interior, minas, coração, galeria):
  detalhe de bioma em cluster no centro do tile sobre o desenho
  existente, paleta por mapa, acento raro, água com espuma/brilho,
  atmosfera/VFX por bioma e horário, sombra projetada nas
  entidades fora da vila. Caches estáticos reaproveitados e
  invalidados por mapa. Core/save/balance/coop intocados.
- Arenas/personagens/UI já estavam no nível aprovado (intenção
  cor+forma, buffs abaixo, morte SAO, drops raridade, 4 horários);
  specs das frentes A/B/C em aldenor-ui-audit/migracao-integral/
  registram o próximo degrau (atlas por bioma, ator 16x24, ícones
  únicos) sem fingir que já entrou.
- Lacuna declarada: captura de exploração galeria/farol barrada
  pela validação de save de captura; código cobre os mapas.
Veredito PARTIAL até playtest/aprovação dos prints.

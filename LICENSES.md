# Licenças e procedência de assets — Aldenor

Regra do pipeline (fases 4–6+14): item novo = linha nova aqui e no
manifesto `assets/manifests/assets.json` **antes** de entrar no atlas.
Sem linha, não entra. Nunca commitar pack inteiro: só o subconjunto
recortado/recolorido + atlas derivado + manifesto.

## Ninja Adventure — Asset Pack (variante B, Pedraverde)

- **Autor:** Pixel-Boy & AAA
- **Página primária:** https://pixel-boy.itch.io/ninja-adventure-asset-pack
- **Repo oficial linkado pela página:** https://github.com/pixel-boy/NinjaAdventure
- **Licença:** Creative Commons Zero (CC0-1.0) —
  https://creativecommons.org/publicdomain/zero/1.0/
- **Verificação:** 2026-12-18, na página primária do itch.io: os assets
  são liberados sob CC0, uso comercial permitido, atribuição não
  exigida (apreciada). A mesma página linka o repo GitHub de onde o
  subconjunto foi baixado. O zip do repo **não** traz arquivo de licença
  próprio; a declaração válida é a da página primária.
- **Download registrado:** zip da branch `main` do repo oficial,
  sha256 `56f1c4f330c88af050e1ac06cf9d11f53d59e87885178adefc5c91eefbbae4b5`
  (conferido por `tools/art/import.py`; divergência aborta o import).
- **O que foi usado:** subconjunto de 8 arquivos-fonte (tilesets de chão,
  vila abandonada, parede simples, animado, caixa, pote, grama e porco),
  recortado em 41 frames e recolorido deterministicamente para a paleta
  fechada Pedraverde + mestra. Hash de cada arquivo-fonte em
  `tools/art/sources.json`; hash de cada frame derivado no manifesto.
- **Mudanças feitas:** recorte, recolor por família de matiz para as
  rampas Aldenor, alpha binarizado, pad até múltiplo de 16 ancorado no
  pé. Personagens ninja/samurai e demais temas foram rejeitados
  (`assets/catalog/rejections.md`).
- **Restrições:** nenhuma (CC0). Este registro é evidência de
  procedência, não obrigação de atribuição.

## Assets originais da bancada (variante C híbrida)

- **Autor:** Aldenor — desenhados por código em
  `tools/art/originals.py` (Pillow, grade 16, luz do noroeste, paleta
  fechada Pedraverde + mestra).
- **Licença:** arte original do projeto; sem restrição de terceiros.
- **O que é:** casas, barraca, vegetação, props, terreno e água que,
  somados ao subconjunto B adaptado, formam o atlas
  `pedraverde-hybrid`. Iterações e rejeições em
  `assets/catalog/rejections.md`.

## Não usados (rejeitados na pesquisa de licenças)

Tiny Swords (sem redistribuição), LPC (share-alike), Serene Village
(CC BY 4.0 — reserva fase 2, com atribuição se entrar), Kenney CC0
(fallback não necessário: o download primário funcionou). Detalhe no
relatório da fase 5 (`art-pipeline-1/02-assets-licencas.md`).

## Signature (Art Pipeline 2.0, frentes D/E/F) — atlas `pedraverde-signature`

- **O que é:** Pedraverde reconstruída em `?art=signature`: construções
  individualizadas (forja do Borin, casas da Lia e do Eldrin, barraca da
  praça, memorial, mausoléu — frente D), terreno/vegetação (frente E) e
  props autorais (frente F; Kael/NPCs existentes preservados, sem
  redesenho). Manifesto principal: entradas `pedraverde/signature/*` em
  `assets/manifests/assets.json`; detalhe por frente nos manifestos
  parciais `assets/manifests/signature-{buildings,terrain,props}.json`.
- **Material licenciado:** componentes do subconjunto B Ninja Adventure
  CC0 acima (Pixel-Boy & AAA, mesma página primária e mesmo zip
  registrado), usados como material — recorte, recolor e remapeamento
  por luminância para rampas próprias de material (madeira, reboco,
  pedra quente, telhados das cores reais das casas; rampas `signature`
  em `assets/palettes/pedraverde.json`). A forma de cada construção,
  árvore e prop é autoral do projeto (pixel a pixel / composição),
  gerada por `tools/art/signature_{buildings,terrain,props}.py`.
- **Candidatos CC0 da frente C:** a frente D também usou como material
  recortes de arquivos do mesmo repo oficial (`tileset_interior_floor`,
  armas e partículas, inventariados em `docs/art/09-curadoria-assets.md`
  §7); o motivo ornamental foi rejeitado, só textura entrou. Os arquivos
  candidatos em si **não** fazem parte do repo nem do atlas — só os
  sprites derivados commitados.
- **Props da frente F:** arte original do projeto, sem restrição de
  terceiros. Geração por IA foi testada e rejeitada com evidência
  (manifesto parcial da frente F); nenhum asset de IA entrou.
- **Compatíveis B/C no atlas Signature:** `pedraverde/well-original`
  (poço; sem equivalente nas frentes D/E/F e o `well-round` B é rejeitado
  como donut top-down) e `pedraverde/crate-01` (caixa B junto à barraca),
  com a procedência já registrada acima.
- **Fora do atlas:** peças modulares `buildings/parts/*` (fonte de
  composição; só bigorna/fumaça entram, com pad 16×16) e
  `shadow-contact-*` da frente E (sombra de contato é a elipse do
  renderer, como em B/C).
- **Restrições:** nenhuma além das já registradas (CC0 no material,
  original na forma). Veredito PARTIAL até o playtest do Christyan;
  modo padrão continua baseline e A/B/C ficam preservados.

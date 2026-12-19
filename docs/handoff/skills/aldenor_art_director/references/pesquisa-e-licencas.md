# Pesquisa de asset, IA e licenças (asset-research)

Referência do `aldenor_art_director` (etapa 1 e integração) — não é
skill própria. Origem não é critério; qualidade tratada, inspecionada
e aprovada é. Grátis ≠ livre.

## Asset-research (referência)

3–6 imagens-mãe por superfície com "roubar isto / não copiar aquilo"
+ anti-referências; extrair princípio transferível (luz que guia,
hierarquia, ritmo), nunca asset, layout ou identidade. Ferramentas:
`image-search` (sistema) p/ referência visual, `wide-research` p/
técnica/benchmark. Registrar fonte e data do que virar regra.

## Asset externo licenciado

- Reconfirmar a licença na página primária no dia do download
  (termos mudam). CC0: uso comercial/modificação/redistribuição sem
  atribuição legal. CC BY: idem + crédito, link da licença e
  indicação de mudanças. Sem redistribuição (ex.: Tiny Swords
  atual) não entra nem "só um sprite" em repo público. Share-alike
  (CC BY-SA/GPL) contamina derivados — evitar sem decisão expressa.
- Nunca commitar o pack inteiro: subconjunto recortado + atlas
  próprio + manifesto. Zip-fonte, se guardado, fora do histórico
  (ex.: GitHub Release).
- Misturar pacotes exige recolor p/ paleta-mestra Aldenor por script
  determinístico e normalização de outline/luz/perspectiva/escala/
  cadência — sem isso a cena vira colagem e reconhece-se a origem.
- Seleção registrada (2026-12-18, reconfirmar antes de baixar):
  piloto CC0 de fonte única preferido; vila CC BY como fase 2 com
  atribuição desde o primeiro commit; Kenney CC0 como
  fallback/preenchimento. Detalhe na auditoria de assets do projeto.

## IA como arte final (autorizada, com gate)

IA pode gerar recurso final — tratado, normalizado, inspecionado e
aprovado visualmente. Pipeline mínimo:

1. Gerar grande e reduzir deliberadamente (nearest) p/ a grade alvo;
   nunca aceitar o tamanho que o modelo cuspiu.
2. Quantizar p/ paleta fechada Aldenor (Pillow); contar cores
   antes/depois e registrar.
3. Limpar borda/alpha (sem halo), silhueta, outline e luz p/ a
   direção canônica da cena.
4. Tile: emenda 3×3 + autotile. Sprite: leitura em 1× no celular.
   Animação: poses-chave frame a frame (ponto fraco da IA — preferir
   IA p/ tiles/props/retratos; personagem animado por código/pacote).
5. Zoom 8× (grade/paleta) **e** tamanho real 390×844 (leitura).
6. Manifesto: origem (ferramenta/modelo/data), entrada resumida,
   tratamento, aprovador. Sem registro, não entra.
7. Aprovação humana final; até lá, PARTIAL.

Rejeitar sem disfarçar: mixel/grade quebrada, paleta inchada, AA
suave, topologia falsa no zoom, semelhança com obra/personagem
existente, imitação de artista vivo identificável. Se tratar custar
mais que desenhar, descarta-se a geração.

## Governança de procedência (toda rota)

`LICENSES.md`/manifesto no repo por pacote/asset: autor, URL exata,
licença, data da leitura, versão/hash, o que foi usado e mudanças
(recolor/recorte). Item novo = linha nova **antes** de entrar no
atlas. Atlas em grade fixa com padding 2px + extrusão 1px, manifesto
JSON (nome, retângulo, pivô, frames, duração, paleta, origem/
licença), hash estável, lazy por bioma quando houver binário.

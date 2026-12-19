# 07 — Pipeline, rejeição interna, gate de IA final

## Pipeline obrigatório (nenhuma etapa é opcional por pressa)
0. **Brief/pilares** verificáveis (ART_DIRECTION) + critério visível
   ao jogador. 1. **Referência anotada:** 3–6 imagens-mãe por
   superfície, cada uma com "roubar isto / não copiar aquilo" +
   anti-referências; alvo aprovado antes de produzir em massa.
2. **Thumbnail/silhueta:** preto sólido no tamanho real identifica.
3. **Valor em cinza:** squint separa foco/meio/fundo.
4. **Cor como rampas** da paleta fechada do bioma.
5. **Bancada:** zoom 4–8× + tamanho real + folha de contato, mínimo
   2–3 passadas nomeando defeitos.
6. **Mockup/vertical slice** no estado real antes de produzir em massa.
7. **Integração:** captura 390×844 real + referência×resultado.
8. **Polish** só onde muda leitura; decoração que não muda, corta.
9. **QA visual binário** por olho separado de quem produziu.

## Checklist binário de QA (um "não" reprova)
- [ ] Silhueta identifica em preto sólido e em tamanho real no celular
- [ ] Cinza/squint: um foco, maior contraste no foco, planos separados
- [ ] Toda cor ∈ paleta do bioma ∪ mestra ∪ funcional/VFX (ou exceção registrada)
- [ ] Grade única 16, escala inteira, sem mixel/AA externo/órfão
- [ ] Uma projeção e uma luz, as declaradas para a superfície
- [ ] Contorno seletivo; saturação ≤5%, acento ≤3%; marfim só no foco
- [ ] Sombra de contato presente; sombra com hue-shift, sem preto puro
- [ ] Estados completos: surgimento/reação/fim; reduzir movimento coberto
- [ ] Captura 390×844 no estado real (HUD, horário, equipamento) olhada
- [ ] Bioma reconhecível sem HUD; herói equipado continua legível
- [ ] Origem registrada (código/editor/licença/IA) no manifesto
- [ ] Veredito declarado PARTIAL até playtest do Christyan

Defeitos nomeados que reprovam na bancada: banding, pillow shading,
mixel, pixel órfão, AA externo, topologia falsa, deriva de estilo/
escala, emenda de tile que não fecha, aura que apaga o ator, banner
mais saturado que o jogo, fundo azul/ardósia, branco/preto puros.

## Rejeição interna registrada
Rejeitar é o trabalho do pipeline, não do Christyan. Cada lote
registra o que foi rejeitado e por quê (ex.: conceitos escudo/alvo e
drafts chama/halo/rebites da logo; paleta índigo; motion/blur
"brega"). Peça sem rejeição registrada não passou pela bancada —
passou direto, e isso é defeito de processo.

## Gate de IA como arte final tratada
Autorizado pelo Christyan: IA pode gerar o **recurso final**, desde
que tratado, normalizado, inspecionado e aprovado. Origem não é
critério; qualidade é. Procedimento:
1. Gerar grande e **reduzir deliberadamente** (nearest) para a grade
   alvo — nunca aceitar o tamanho que o modelo cuspiu.
2. **Quantizar para a paleta fechada** do bioma; contar cores
   antes/depois e registrar.
3. Limpar borda/alpha (sem halo), corrigir silhueta, contorno e luz
   para a direção canônica; remover topologia falsa no zoom.
4. Tile prova emenda 3×3 e autotile; sprite prova leitura 1× no
   celular; animação prova poses-chave frame a frame.
5. Inspeção em zoom 8× (grade/paleta) **e** 390×844 (leitura).
6. Manifesto: ferramenta/modelo/data, entrada resumida, tratamento,
   aprovador. Sem registro, não entra.
7. Aprovação humana final no gate de olho/playtest; PARTIAL até lá.
Rejeição rápida: tratamento mais caro que desenhar por código/editor
→ descarta a geração. Nunca imitar artista vivo identificável nem
reproduzir personagem/obra protegida; semelhança indevida rejeita,
não se "disfarça". Asset licenciado segue a mesma disciplina:
licença registrada por item antes de entrar, recolor para a paleta
obrigatório, pack inteiro nunca commitado.

## Pares aprovado × evitar (golden / anti-exemplo)
| Aprovado | Evitar |
|---|---|
| Logo selo forjado r12 (ícone+cinza legível) | Escudo/alvo genérico; speckle; fuller dentado |
| Intenção abreviada cor+forma, nome/vida intactos | Círculo amarelo; botão pular animação |
| Morte SAO ~1s, ataque completo, drop com moldura | Corte seco; drop como texto |
| Arena profunda, 4 horários, cenário atrás do HP | Gramado chapado; vazio central; HUD duplicado |
| Login dramático, resolução perfeita, sem dragão | Blur brega; índigo/noite; dente cartoon; olho redondo |
| Barreira azul surge/reage/desintegra | Estado estático; partícula eterna |
| Quest interface anterior mantida | Varredura que apaga o que lia bem |
| Casa landmark com vida (lenha, janela acesa) | Árvore carimbo em grade; grama xadrez |

Golden screen aprovada é referência viva: tela nova se compara a ela
lado a lado; divergência intencional exige reaprovar a baseline, com
tolerância declarada — nunca afrouxar até passar.

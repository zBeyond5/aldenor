// @ts-check
// Expansão 05/06: Guia contextual — registro único de lições.
// Estado por jogador em expansao.jogador.ajuda (save individual;
// na dupla, fechar a dica de um não afeta o outro). Sem recompensa.
// [id, categoria, gatilho, domínio, novidade, título, texto, toque, teclado, futura?]
const GUIA_TUPLAS = [
  ["abertura_lia", "abertura", "inicio", "falar_lia", 1, "A terra seca",
   "Lia observa a horta: “Choveu a noite toda, mas a terra continua seca.” Algo drena Pedraverde — Eldrin, no centro da vila, pode explicar.",
   "Toque: joystick para andar até o ◆.", "Teclado: setas ou WASD para andar até o ◆."],
  ["andar", "exploracao", "primeiro_passo", "andar", 0, "Andar",
   "Ande pela vila seguindo o marcador ◆ dourado: ele aponta o objetivo atual, sem pressa e sem caminho obrigatório.",
   "Toque: arraste o joystick na direção.", "Teclado: setas ou WASD, segure para continuar."],
  ["interagir", "exploracao", "perto_npc", "interagir", 0, "Interagir",
   "Perto de uma pessoa ou objeto, o botão de ação acende. Falar não custa nada e nunca fecha caminho.",
   "Toque: botão A quando ele acender.", "Teclado: tecla E ou Enter junto ao alvo."],
  ["falar_eldrin", "missoes", "perto_eldrin", "falar_eldrin", 0, "Falar com Eldrin",
   "Este é Eldrin, o ancião. Ouça o pedido dele: aceitar registra a missão; recusar não bloqueia nada — volte quando quiser.",
   "Toque: botão A junto a Eldrin.", "Teclado: tecla E ou Enter junto a Eldrin."],
  ["marcador", "missoes", "missao_aceita", "seguir_marcador", 0, "Seguir o marcador",
   "O ◆ no minimapa e o traçado dourado no chão mostram o objetivo. São guia, não trilho: explore à vontade.",
   "Toque: joystick rumo ao ◆; MENU abre o Diário.", "Teclado: setas/WASD rumo ao ◆; M abre o MENU."],
  ["lamina_brotos", "abertura", "lamina_recuperada", "falar_lia_pos_lamina", 1, "Brotos na terra",
   "Com a Lâmina de volta, brotos verdes rompem a terra antes seca. Lia ri: “Olha só… a horta lembrou como se vive.”",
   "Toque: joystick até Lia para ouvir a reação.", "Teclado: setas/WASD até Lia para ouvir a reação."],
  // 06: exploração/missões/turnos/recursos/mochila/progressão/mundo/dupla/continuidade
  ["camera_zoom","exploracao","mapa_trocado","usar_zoom",0,"Câmera e zoom","A câmera acompanha você; o minimapa amplia para ler a região e o ◆ do objetivo.",null,null],
  ["passagem_mapa","exploracao","primeira_passagem","trocar_mapa",0,"Passagem de mapa","Saídas mudam de região sem custo. Voltar pelo mesmo caminho é sempre possível.",null,null],
  ["retorno_marcador","exploracao","marcador_alcancado","retornar_sem_seta",0,"Retornar sem seta","Chegou ao marcador: o caminho de volta aparece no minimapa mesmo sem traçado.",null,null],
  ["missao_pedido","missoes","primeiro_pedido","aceitar_missao",0,"Primeiro pedido","Aceitar registra no Diário; recusar não bloqueia — o NPC espera.",null,null],
  ["missao_rastrear","missoes","diario_aberto","alternar_objetivo",0,"Rastrear objetivo","No Diário, alterne o objetivo rastreado e ache o NPC pelo ◆ no minimapa.",null,null],
  ["missao_opcional","missoes","objetivo_opcional","entregar_missao",0,"Opcionais e entrega","Objetivos opcionais rendem extra, nunca travam a entrega principal.",null,null],
  ["combate_intencao","turnos","primeira_batalha","defender_golpe",1,"Leia a intenção","A intenção do inimigo aparece antes do seu turno. Defender corta o dano pela metade.","Toque: botão Defender.","Teclado: setas até Defender e Enter."],
  ["combate_alcance","turnos","alcance_mostrado","atacar_alcance",0,"Alcance antes do turno","O alcance da arma aparece antes de gastar o turno: fora dele, ataque não sai.",null,null],
  ["combate_distancia","turnos","distancia_mostrada","recuar_batalha",0,"Distância e engajamento","Distância 0 é corpo a corpo. Recuar sai do engajamento, mas o inimigo pode acompanhar.",null,null],
  ["combate_fuga","turnos","fuga_disponivel","fugir_batalha",0,"Fugir","Fugir encerra a luta sem recompensa nem punição extra (chefes podem impedir).",null,null],
  ["hp_perda","recursos","primeira_perda_hp","recuperar_hp",0,"Perdeu HP","Poção e descanso recuperam HP. Mira cura de graça em Pedraverde.",null,null],
  ["mp_baixo","recursos","mp_zero","usar_essencia",0,"MP baixo ou zero","Sem MP, ataque básico continua e devolve MP; essência restaura na hora.",null,null],
  ["pocao","recursos","pocao_disponivel","usar_pocao",0,"Poção","Em batalha há limite de consumíveis; fora dela, use quando precisar.",null,null],
  ["critico","recursos","primeiro_critico","ver_critico",0,"Crítico","Crítico é dano ampliado por sorte do golpe — vale para você e para o inimigo.",null,null],
  ["recompensa","mochila","primeira_recompensa","ver_recompensa",0,"Primeira recompensa","Ouro, XP e itens caem na hora; o cartão pós-batalha resume o ganho.",null,null],
  ["raridade_comparar","mochila","item_comparavel","comparar_item",0,"Raridade e comparação","Compare atributos antes de equipar: raridade maior nem sempre vence no seu uso.",null,null],
  ["equipar","mochila","item_equipavel","equipar_item",0,"Equipar","Equipar troca a peça do espaço; a antiga volta para a mochila, sem perda.",null,null],
  ["melhoria_borin","mochila","borin_melhoria","confirmar_melhoria",0,"Melhoria no Borin","Borin mostra o ganho real antes da confirmação — nada é gasto sem você aprovar.",null,null],
  ["loja_venda","mochila","loja_aberta","vender_item",0,"Loja e venda","Vender item único ou raro pede confirmação: confira antes de confirmar.",null,null],
  ["mochila_cheia","mochila","mochila_cheia","liberar_espaco",0,"Mochila cheia","Recompensa que não cabe fica pendente ou vira ouro — nunca some sem aviso.",null,null],
  ["ponto_global","progressao","primeiro_ponto","gastar_ponto",0,"Ponto de talento","Subir de nível rende ponto: gaste no MENU, sem pressa e sem escolha errada fatal.",null,null],
  ["cerimonia_classe","progressao","cerimonia_disponivel","escolher_classe",0,"Cerimônia e classe","Eldrin conduz a escolha de classe; dá para trocar uma vez antes de sair da vila.",null,null],
  ["arvore_previa","progressao","arvore_disponivel","prever_no",1,"Árvore: prévia em treino","Em Habilidades, veja antes/depois de cada especialização e passiva; prévia e treino não custam nada nem alteram o save.",null,null],
  ["talentos_reembolso","progressao","talento_disponivel","reembolsar_talento",0,"Pré-requisitos e reembolso","Passivas e ativas pedem pré-requisitos; reembolso devolve pontos para redistribuir.",null,null],
  ["previsao_sibila","mundo","previsao_disponivel","ver_previsao",1,"Previsão de Sibila","Sibila lê céu e trilha: agora, próxima condição e como avançar, sem espera real.",null,null],
  ["troca_clima","mundo","clima_mudou","ver_clima",1,"Troca de clima","Chuva muda trilha e encontros; o ícone e o texto dizem a condição atual.",null,null],
  ["criatura_rara","mundo","criatura_rara_vista","localizar_especie",0,"Criatura rara","Espécies raras têm habitat e condição: o Bestiário guarda as pistas conhecidas.",null,null],
  ["drop_bestiario","mundo","primeiro_drop","abrir_bestiario",0,"Drop e Bestiário","Drops alimentam o Bestiário: habitat, pista de combate e o que já caiu.",null,null],
  ["conquistas","mundo","primeira_conquista","ver_conquistas",0,"Conquistas","Conquistas registram marcos da jornada, sem recompensa de poder.",null,null],
  ["lua_sangrenta","mundo","lua_anunciada","ver_lua",0,"Lua Sangrenta","Na Lua, o campo fica carmesim e Pedraverde é refúgio. O aviso vem antes da noite.",null,null],
  ["dupla_lobby","dupla","lobby_aberto","criar_lobby",0,"Dupla: lobby","Crie ou entre numa dupla privada; os dois confirmam antes de começar.",null,null],
  ["dupla_codigo","dupla","codigo_gerado","compartilhar_codigo",0,"Código da dupla","O código convida seu parceiro; quem tem o código entra — compartilhe com cuidado.",null,null],
  ["dupla_planejamento","dupla","planejamento_dupla","travar_acao_dupla",0,"Planejar e travar","Cada um escolhe alvo e ação; travadas as duas, a resolução é simultânea e justa.",null,null],
  ["dupla_golpe","dupla","golpe_dupla_disponivel","usar_golpe_dupla",0,"Golpe em Dupla e proteção","Combinar alvo rende o Golpe em Dupla; proteger o parceiro reduz o dano dele.",null,null],
  ["dupla_resgate","dupla","parceiro_caido","resgatar_parceiro",0,"Resgate e fuga conjunta","Parceiro caído pode ser resgatado; fugir juntos encerra sem deixar ninguém.",null,null],
  ["dupla_reconexao","dupla","desconexao","reconectar_dupla",0,"Reconexão","Caiu a conexão? A sessão espera e o estado volta como estava, sem duplicar prêmio.",null,null],
  ["dupla_treino","dupla","treino_dupla_disponivel","treinar_dupla",1,"Treino de dupla","Simule ações da dupla localmente, sem gastar turno real nem tocar progresso.",null,null],
  ["autosave","continuidade","primeiro_autosave","ver_autosave",0,"Autosave","O jogo salva sozinho após mudanças importantes; retome pelo Continuar.",null,null],
  ["exportar_importar","continuidade","save_aberto","exportar_save",0,"Exportar e importar","O código leva a jornada a outro aparelho. Quem tem o código carrega a jornada.",null,null],
  ["backup_recuperacao","continuidade","backup_disponivel","restaurar_backup",0,"Backup e recuperação","Há cópia de segurança recuperável: aprender a restaurar não pede reiniciar.",null,null],
  ["pista_busca","mundo","busca_iniciada","seguir_busca",1,"Pistas e primeira busca","Fato, dúvida e destino ficam no rastreio e aqui no Guia. Maren e Brann são pistas independentes; a Espiral encurta, a cópia em carvão resolve em tempo seco.",null,null],
  ["ngplus","continuidade","pos_jogo","ver_ngplus",0,"Pós-jogo e NG+","Antes de confirmar o NG+, a tela mostra o que permanece e o que recomeça.",null,null],
];
export const GUIA_REVISAO = 1;
const GUIA_ESTADOS = [["veneno","Veneno"],["queimadura","Queimadura"],["enfraquecer","Fraqueza"],
  ["lentidao","Lentidão"],["atordoamento","Atordoamento"],["sangramento","Sangramento"],
  ["congelar_dormir","Congelar/Dormir"],["quebrar","Quebrar"]];
for (const [id, nome] of GUIA_ESTADOS)
  GUIA_TUPLAS.push(["estado_" + id, "recursos", "estado_" + id, "responder_estado_" + id, 0,
    nome, nome + ": abra o ícone para ver duração e efeito; defender, curar ou esperar são respostas seguras.",
    null, null]);
export const GUIA_LICOES = GUIA_TUPLAS.map(([id, categoria, gatilho, dominio, novidade, titulo, texto, toque, teclado, futura]) =>
  ({ id, categoria, gatilho, dominio, novidade: !!novidade, titulo, texto,
     toque: toque || "Toque: use os botões na tela.", teclado: teclado || "Teclado: setas/WASD e E/Enter.",
     futura: futura || null, revisao: GUIA_REVISAO }));
const guiaPorId = (/** @type {string} */ id) => GUIA_LICOES.find((l) => l.id === id) || null;
/** Normaliza o estado salvo (aditivo sobre {vistas:{}} do prompt 04). @param {any} ajuda */
export function guiaEstado(ajuda) {
  const a = ajuda && typeof ajuda === "object" ? ajuda : {};
  if (!a.licoes || typeof a.licoes !== "object") a.licoes = {};
  if (!["completo", "novidades", "desligado"].includes(a.perfil)) a.perfil = "completo";
  if (a.ativa !== null && !guiaPorId(a.ativa)) a.ativa = null;
  a.revisao = GUIA_REVISAO;
  return a;
}
/** @param {any} ajuda */
export function guiaAtiva(ajuda) {
  const a = guiaEstado(ajuda);
  return a.ativa ? guiaPorId(a.ativa) : null;
}
/** Dispara a próxima lição do gatilho (uma por vez). @param {any} ajuda @param {string} gatilho */
export function guiaDisparar(ajuda, gatilho) {
  const a = guiaEstado(ajuda);
  if (a.ativa) return guiaPorId(a.ativa);
  if (a.perfil === "desligado") return null;
  const l = GUIA_LICOES.find((x) => !x.futura && x.gatilho === gatilho &&
    !a.licoes[x.id] && (a.perfil === "completo" || x.novidade));
  if (!l) return null;
  a.licoes[l.id] = "vista";
  a.ativa = l.id;
  return l;
}
/** Domínio por ação observada: quem já fez não recebe dica redundante.
 *  @param {any} ajuda @param {string} acao */
export function guiaObservar(ajuda, acao) {
  const a = guiaEstado(ajuda);
  for (const l of GUIA_LICOES)
    if ((l.dominio === acao || (l.id === "combate_intencao" &&
        (acao === "vitoria_batalha" || acao === "fugir_batalha"))) &&
        a.licoes[l.id] !== "dispensada") {
      a.licoes[l.id] = "praticada";
      if (a.ativa === l.id) a.ativa = null;
    }
  return a;
}
/** Fecha a ativa; dispensar=true não reaparece sozinha. Sem recompensa.
 *  @param {any} ajuda @param {boolean} [dispensar] */
export function guiaFechar(ajuda, dispensar) {
  const a = guiaEstado(ajuda);
  if (a.ativa) {
    if (dispensar) a.licoes[a.ativa] = "dispensada";
    else if (!a.licoes[a.ativa] || a.licoes[a.ativa] === "dispensada")
      a.licoes[a.ativa] = "vista";
    a.ativa = null;
  }
  return a;
}
/** Rever manualmente pelo Guia (Ajuda), sem recompensa. @param {any} ajuda @param {string} id */
export function guiaRever(ajuda, id) {
  const a = guiaEstado(ajuda);
  const l = guiaPorId(id);
  if (!l) return null;
  a.ativa = id;
  if (!a.licoes[id] || a.licoes[id] === "dispensada") a.licoes[id] = "vista";
  return l;
}
/** Pular tudo: nada bloqueia missão. @param {any} ajuda */
export function guiaPularTudo(ajuda) {
  const a = guiaEstado(ajuda);
  for (const l of GUIA_LICOES)
    if (a.licoes[l.id] !== "praticada") a.licoes[l.id] = "dispensada";
  a.ativa = null;
  return a;
}
/** @param {any} ajuda @param {string} perfil */
export function guiaPerfil(ajuda, perfil) {
  const a = guiaEstado(ajuda);
  if (["completo", "novidades", "desligado"].includes(perfil)) {
    a.perfil = perfil;
    if (perfil === "desligado") a.ativa = null;
  }
  return a;
}

/** Texto do golpe anunciado pelo estado real (06). @param {any} intent */
export function guiaTextoCombate(intent) {
  if (intent && (intent.type === "heavy" || intent.type === "prepare")) {
    const bruto = Number.isFinite(intent.bruto) ? intent.bruto : null;
    return "Ele vai saltar. Defenda agora para reduzir o dano" +
      (bruto !== null ? " — defender evita " + Math.ceil(bruto / 2) +
        " dos " + bruto + " anunciados." : " pela metade.");
  }
  if (intent && intent.type === "defend")
    return "Ele se defende neste turno: é hora de curar, preparar ou trocar de alvo.";
  return "Leia a intenção anunciada acima do inimigo antes de escolher sua ação.";
}
/** Treino local da dupla com o mesmo resolvedor, em cópia: progresso,
 *  recompensas e relógio da sessão intocados. @param {any} estado
 *  @param {string} acao @param {Function} resolver @param {Function} rngFactory */
export function guiaTreinoDupla(estado, acao, resolver, rngFactory) {
  const copia = JSON.parse(JSON.stringify(estado));
  const hpAntes = copia.player.hp;
  const r = resolver(copia, { actorId: "kael", type: "battle.action",
    payload: { action: acao, target: 0 } }, rngFactory());
  return { ok: !!(r && r.ok), eventos: (r && r.events) || [],
    danoRecebido: Math.max(0, hpAntes - copia.player.hp) };
}
/** Prévia de progressão/árvore em treino: sem custo, save intocado.
 *  @param {any} arvore @param {string} no @param {number} custo */
export function guiaPreviaProgressao(arvore, no, custo) {
  const copia = JSON.parse(JSON.stringify(arvore || { pontos: 0, nos: {} }));
  if (!copia.nos) copia.nos = {};
  if (copia.pontos >= custo && !copia.nos[no]) {
    copia.pontos -= custo; copia.nos[no] = true;
  }
  return copia;
}

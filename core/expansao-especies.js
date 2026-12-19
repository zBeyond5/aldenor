// @ts-check
// Expansão 18-23: espécies por condição, motor genérico (piloto 08).
// Tupla: id,nome,hp,atk,def,xp,ouro,mapa,x,y,condicao,regiao,habitat,
// pista,drop,dropNome,uso,usoNome,ciclo[estado,tipo,bonus|null,label,aviso]
// Aviso dura até a decisão; básico/defesa sempre respondem.
/** @type {any[]} */
const T=[
["besouro_de_ambar","Besouro de Âmbar",34,8,4,26,20,"vila",6,10,"ceu_aberto","vila","Campos de Pedraverde, céu aberto","Asas abertas refletem golpe direto; defenda ou espere a abertura.","elitro_solar","Élitro Solar","acabamento_dourado_escudo","Acabamento Dourado do Escudo",[["refletindo","defend",null,"Asas abertas — vai refletir","Ele abre as asas de âmbar: golpe direto volta. Defenda ou espere a abertura."],["abertura","prepare",null,"Asas fechando — abertura","As asas fecham e o élitro expõe a junta. Ataque agora."],["investida","heavy",3,"Investida de âmbar","Ele baixa a cabeça e investe. Defenda agora."]]],
["gaviao_do_meio_dia","Gavião do Meio-Dia",28,9,2,28,18,"vila",21,9,"ceu_aberto","vila","Campos de Pedraverde, céu aberto","Circula, mergulha e pousa; arma curta acerta no pouso.","pena_meridiana","Pena Meridiana","rastro_de_esquiva","Rastro de Esquiva",[["circulando","prepare",null,"Circulando alto","Ele circula nas térmicas, fora do alcance curto. Prepare-se."],["mergulho","heavy",4,"Mergulho do meio-dia","Ele dobra as asas e mergulha. Defenda agora."],["pousado","prepare",null,"Pousado — janela curta","Ele pousa para recuperar o fôlego: armas curtas alcançam agora."]]],
["ra_de_vidro","Rã de Vidro",26,8,2,24,16,"vila",18,13,"chuva","vila","Margem do lago de Pedraverde, na chuva (ponto distinto do Caramujo)","Infla a garganta e fixa o alvo; proteja quem foi anunciado.","membrana_de_cristal","Membrana de Cristal","frasco_mira_cristal","Frasco de Mira de Cristal",[["inflando","prepare",null,"Garganta inflando","Ela infla a garganta de vidro e fixa o salto."],["salto","heavy",3,"Salto de vidro","Ela salta sobre o alvo anunciado. Defenda ou proteja."],["pouso","prepare",null,"Pouso molhado","Ela pousa e escorrega: janela para atacar."]]],
["cao_de_cerracao","Cão de Cerração",36,10,3,34,22,"costa_do_naufragio",12,10,"neblina","costa","Costa externa, na neblina abaixo do Farol","Pegadas na areia úmida anunciam o alvo ◆ antes do bote — sem depender de cor ou som.","presa_leitosa","Presa Leitosa","marcador_rastreio","Marcador de Rastreio",[["pegadas","prepare",null,"Pegadas na cerração","Pegadas frescas cercam a dupla."],["bote","heavy",4,"Bote da cerração","Ele salta da névoa sobre o alvo das pegadas. Defenda ou proteja."],["recuo","prepare",null,"Recuo na névoa","Ele recua farejando: janela para atacar."]]],
["mariposa_do_farol","Mariposa do Farol",30,9,2,32,20,"costa_do_naufragio",24,10,"neblina","costa","Costa externa, no feixe do Farol sob neblina","O reflexo tem asa simples; o corpo verdadeiro mostra sinal de asa dupla.","po_de_vigilia","Pó de Vigília","lanterna_cosmetica","Lanterna Cosmética",[["reflexo","prepare",null,"Reflexo de asa simples","Um reflexo dança no feixe; o verdadeiro tem asa dupla. Espere o sinal."],["verdadeiro","attack",1,"Asa dupla — é o corpo","O sinal de asa dupla aparece: este é o corpo verdadeiro. Ataque."],["giro","heavy",3,"Giro do feixe","Ela gira no feixe e desce. Defenda agora."]]],
["caranguejo_para_raios","Caranguejo Para-Raios",40,10,5,36,24,"costa_do_naufragio",7,9,"tempestade","costa","Litoral da Costa, na tempestade","Pinça levantada e carregada anuncia a descarga: defenda no turno indicado.","pinca_condutora","Pinça Condutora","efeito_eletrico_aparo","Efeito Elétrico de Aparo",[["carregando","prepare",null,"Pinça carregada","Ele levanta uma pinça carregada de arcos breves. Defenda no próximo turno."],["descarga","heavy",4,"Descarga da pinça","A pinça descarrega. Defenda agora."],["repouso","prepare",null,"Pinça baixa","Ele baixa a pinça e borbulha: janela para atacar."]]],
["raia_de_vendaval","Raia de Vendaval",34,9,3,34,22,"costa_do_naufragio",14,11,"tempestade","costa","Litoral da Costa, na tempestade","A rajada empurra no máximo uma faixa de distância, respeitando o limite.","barbatana_de_vento","Barbatana de Vento","ornamento_capa","Ornamento de Capa",[["circulando","prepare",null,"Planando no vento","Ela plana nas rajadas e mede a distância."],["rajada","heavy",2,"Rajada de vendaval","Ela prepara a rajada que altera a distância em uma faixa. Antecipe o alcance ou defenda."],["pouso","prepare",null,"Pouso na areia","Ela pousa na areia molhada: janela para atacar."]]],
["lobo_de_geada","Lobo de Geada",38,10,3,36,20,"vila",11,4,"neve","passo","Passo norte de Pedraverde, na neve","Ele marca a presa antes de dois botes; defender quebra a sequência.","dente_de_geada","Dente de Geada","efeito_halito_gelado","Efeito de Hálito Gelado",[["marcando","prepare",null,"Marcando a presa","Ele marca a presa na neve e anuncia dois botes. Defenda para quebrar a sequência."],["primeiro_bote","heavy",3,"Primeiro bote","Primeiro bote de geada. Defenda para quebrar o segundo."],["segundo_bote","heavy",4,"Segundo bote","Segundo bote sobre a presa marcada. Defenda agora."],["recuo","prepare",null,"Recuo na neve","Ele recua farejando o vento: janela para atacar."]]],
["ibex_de_cristal","Íbex de Cristal",42,9,4,38,24,"vila",19,4,"neve","passo","Passo norte de Pedraverde, na neve","Baixa a cabeça para investir; bloquear abre um turno vulnerável.","corno_prismatico","Corno Prismático","moldura_retrato","Moldura de Retrato",[["baixando","prepare",null,"Cabeça baixa","Ele baixa a cabeça de cristal para investir. Prepare o bloqueio."],["investida","heavy",4,"Investida de cristal","Ele investe com os cornos. Bloqueie defendendo para abrir vulnerabilidade."],["pos_investida","prepare",null,"Atordoado do impacto","Ele sacode a cabeça após o impacto."]]],
["salamandra_de_fuligem","Salamandra de Fuligem",40,10,4,38,24,"minas_de_brasa",24,8,"cinzas","minas","Pátio exterior das Minas, sob cinzas","Acumula calor, expele brasas e expõe o ventre claro.","escama_de_carvao","Escama de Carvão","acabamento_armadura","Acabamento de Armadura",[["acumulando","prepare",null,"Acumulando calor","Ela acumula calor sob a fuligem e o dorso brilha."],["brasas","heavy",4,"Expelir brasas","Ela expelirá brasas. Defenda agora."],["ventre","prepare",null,"Ventre exposto","Após as brasas, o ventre claro fica exposto: ataque agora."]]],
["corvo_da_forja","Corvo da Forja",32,9,3,36,22,"minas_de_brasa",20,15,"cinzas","minas","Pátio exterior das Minas, sob cinzas","Sinaliza a ação básica que vai imitar; defender interrompe a cópia. Nunca copia inventário, resgate ou recompensa.","pena_de_escoria","Pena de Escória","faisca_finalizacao","Faísca de Finalização",[["sinalizando","prepare",null,"Sinalizando a cópia","Ele inclina a cabeça e sinaliza a ação que vai imitar."],["imitando","attack",2,"Imitando sua ação","Ele prepara a imitação."],["investida","heavy",3,"Investida comum","Sem cópia, ele investe com o bico. Defenda agora."]]],
];
export const ESPECIES_EXPANSAO=T.map(t=>({id:t[0],nome:t[1],hp:t[2],atk:t[3],def:t[4],xp:t[5],gold:t[6],map:t[7],x:t[8],y:t[9],condicao:t[10],regiao:t[11],habitat:t[12],pista:t[13],drop:t[14],dropNome:t[15],uso:t[16],usoNome:t[17],ciclo:t[18],chefe:false}));
/** @param {string} id @returns {any} */
export function especieDe(id){return ESPECIES_EXPANSAO.find(e=>e.id===id)||(typeof TROFEUS_ANTIGOS!=="undefined"?TROFEUS_ANTIGOS.find(e=>e.id===id):null)||null;}
/** Condição regional derivada da mesma janela do relógio (07).
 * Vila mantém céu/chuva; demais regiões giram de forma previsível.
 * @param {any} clima @param {string} regiao */
export function climaRegional(clima,regiao){
 const j=(clima&&Number.isInteger(clima.janela))?clima.janela:0;
 if(regiao==="costa")return j%4===1?"neblina":j%4===3?"tempestade":"ceu_aberto";
 if(regiao==="passo")return j%3===2?"neve":"ceu_aberto";
 if(regiao==="minas")return j%3===1?"cinzas":"ceu_aberto";
 return clima&&clima.atual?clima.atual:"ceu_aberto";
}
/** @param {string} id @param {any} clima */
export function especiePresente(id,clima){const e=especieDe(id);return !!e&&climaRegional(clima,e.regiao)===e.condicao;}
/** Intenção anunciada até a decisão. ctx: {alvo,ultimaAcao}
 * @param {string} id @param {number} passo @param {any} [ctx] */
export function especieIntent(id,passo,ctx){
 const e=/** @type {any} */(especieDe(id));if(!e||!e.ciclo)return{estado:null,tipo:null,bruto:null,label:null,aviso:null,alvo:null,distancia:0};
 const c=e.ciclo[((passo%e.ciclo.length)+e.ciclo.length)%e.ciclo.length];
 let aviso=c[4],alvo=ctx&&ctx.alvo?ctx.alvo:null;
 if(id==="ra_de_vidro"&&c[0]==="inflando")aviso+=" Alvo anunciado: "+(alvo||"você")+" (não muda).";
 if(id==="cao_de_cerracao")aviso+=" Pegadas apontam o alvo: "+(alvo||"você")+" ◆.";
 if(id==="corvo_da_forja"&&c[0]==="imitando"){const a=ctx&&ctx.ultimaAcao;
  aviso=a&&["attack","defend"].includes(a)?" Ele vai imitar seu último "+(a==="attack"?"ataque básico":"defesa")+". Defenda para interromper a cópia.":" Sem ação básica para copiar, ele sinaliza investida comum.";}
 return{estado:c[0],tipo:c[1],bruto:c[2]===null?null:(/** @type {any} */(e)).atk+c[2],label:c[3],aviso,alvo,
  distancia:c[0]==="circulando"?2:0};
}
/** @param {string} id @param {number} base @param {string} estado */
export function especieDanoRecebido(id,base,estado,ctx){
 if(estado==="pos_investida"&&ctx&&ctx.vulneravel)return Math.ceil(base*1.5);
 if(["refletindo","circulando","reflexo","protegido"].includes(estado))return Math.max(1,Math.floor(base/4));
 if(["pousado","vulneravel","ventre","verdadeiro"].includes(estado))return Math.ceil(base*1.5);
 return base;
}
/** Reflexo só de golpe direto, nunca de magia nem em cadeia.
 * @param {string} id @param {string} estado @param {string} tipo */
export function especieReflete(id,estado,tipo){
 return id==="besouro_de_ambar"&&estado==="refletindo"&&["attack","phys"].includes(tipo);
}
const colDe=(/** @type {any} */ col,/** @type {string} */ id)=>{
 if(!col[id]||typeof col[id]!=="object")col[id]={vitorias:0,semMaterial:0,encontros:{},pendente:null};
 if(!col[id].encontros)col[id].encontros={};return col[id];};
/** Mesma política do piloto: troféu no 1º triunfo, 20% + garantia
 * na 5ª sem material, idempotente por encontro, pendente se cheia.
 * @param {any} col @param {string} id @param {string} enc @param {number} rng @param {boolean} cheia */
export function especieRecompensa(col,id,enc,rng,cheia){
 const e=especieDe(id),c=colDe(col,id);
 if(c.encontros[enc])return{...c.encontros[enc],repetida:true};
 c.vitorias++;let item=null,trofeu=false;
 if(c.vitorias===1){item=e.drop;trofeu=true;}
 else if(!e.chefe&&(rng<0.20||c.semMaterial>=4))item=e.drop;
 if(item)c.semMaterial=0;else c.semMaterial++;
 const r={item:cheia?null:item,trofeu,pendente:cheia?item:null,repetida:false};
 if(r.pendente)c.pendente=r.pendente;c.encontros[enc]=r;return r;
}
/** @param {any} col @param {string} id */
export function especieResgatarPendente(col,id){const c=colDe(col,id),i=c.pendente||null;c.pendente=null;return i;}
/** Uso efetivo cosmético do drop; nunca altera cura/dano.
 * @param {any} bag @param {any} col @param {string} id */
export function especieUsarDrop(bag,col,id){
 const e=especieDe(id);
 if(!e||!bag||!(bag[e.drop]>0))return{ok:false,erro:"Traga "+(e?e.dropNome:"o material")+" para usar."};
 bag[e.drop]--;if(!bag[e.drop])delete bag[e.drop];
 bag[e.uso]=(bag[e.uso]||0)+1;
 col.cosmeticos=col.cosmeticos||{};col.cosmeticos[e.uso]=true;
 return{ok:true,uso:e.uso,usoNome:e.usoNome,curaInalterada:true};
}
/** Defesa quebra a sequência do Lobo: passos extras a pular.
 * @param {string} id @param {string} estado */
export function especieDefesaQuebra(id,estado){
 if(id!=="lobo_de_geada")return 0;
 return estado==="marcando"?2:estado==="primeiro_bote"?1:0;
}
/** Rajada move no máximo uma faixa, sem passar do limite 2.
 * @param {number} d */
export function rajadaDistancia(d){return Math.min(2,Math.max(0,d)+1);}
/** Pistas independentes Maren/Brann; conexão só com as duas.
 * @param {any} pistas @param {string} id */
export function pistaRegistrar(pistas,id){
 pistas[id]=true;
 if(pistas.maren_nevasca&&pistas.brann_selo_data)pistas.ordem_data_conectada=true;
 return pistas;
}
/** @param {boolean} laminaVoltou @param {boolean} chovendo */
export function liaChuvaFala(laminaVoltou,chovendo){
 if(!chovendo)return null;
 return laminaVoltou?"Lia: “A chuva lava a praça e a Lâmina voltou — Pedraverde respira. A Rã de Vidro canta perto do lago.”"
  :"Lia: “Chuva sem a Lâmina de volta pesa na vila. Se ouvir a Rã de Vidro no lago, proteja quem ela anunciar.”";
}
// Expansão 24: troféus autorais das lacunas antigas (sem drop exclusivo).
// [espécie, drop, nome, uso, usoNome, chefe?]
/** @type {any[]} */
const TROFEUS_T=[
["slime","nucleo_de_slime","Núcleo de Slime","brilho_gelatinoso","Brilho Gelatinoso",0],
["goblin","dente_de_goblin","Dente de Goblin","amuleto_saqueador","Amuleto do Saqueador",0],
["skeleton","falange_antiga","Falange Antiga","marcador_cripta","Marcador da Cripta",0],
["wolf","pelo_cinzento","Pelo Cinzento","forro_capa","Forro de Capa",0],
["bat","membrana_morcego","Membrana de Morcego","vela_surda","Vela Surda",0],
["spider","fio_de_teia","Fio de Teia","linha_remendo","Linha de Remendo",0],
["golem","lasca_de_golem","Lasca de Golem","peso_papel_pedra","Peso de Pedra",0],
["king","coroa_rei_esqueleto","Coroa do Rei Esqueleto","selo_cripta","Selo da Cripta",1],
["dragon","escama_malachar","Escama de Malachar","trofeu_fortaleza","Troféu da Fortaleza",1],
["batedor_alado","pena_batedor_alado","Pena do Batedor Alado","pluma_marcador","Pluma Marcadora",0],
["saqueador_da_costa","moeda_saqueador","Moeda do Saqueador","ficha_tomas","Ficha de Tomas",0],
["conjurador_da_costa","sal_conjurado","Sal Conjurado","sal_lanterna","Sal de Lanterna",0],
["brutamontes_da_mina","punho_de_escoria","Punho de Escória","peso_forja","Peso de Forja",0],
["guardiao_da_mina","chave_guardiao","Chave do Guardião","selo_mina","Selo da Mina",1],
];
export const TROFEUS_ANTIGOS=TROFEUS_T.map(t=>({id:t[0],nome:t[0],drop:t[1],dropNome:t[2],uso:t[3],usoNome:t[4],chefe:!!t[5],
 habitat:"Drop exclusivo da espécie (troféu do 1º triunfo)",pista:"Uso cosmético na mochila."}));
/** Drops exclusivos já existentes (tabelas antigas/Lua/piloto), por espécie. */
export const DROPS_EXISTENTES={
 harpia_da_costa:"pena_do_batedor",brigao_do_naufragio:"insignia_do_saqueador",
 arqueiro_renegado:"amuleto_da_costa",caranguejo_blindado:"sal_mineral",
 afogado:"fibra_costeira",sentinela_do_farol:"tonico_salino",enguia_de_vidro:"fibra_costeira",
 harpia_rainha:"colete_da_costa",golem_de_cinza:"minerio_das_minas",
 salamandra_de_brasa:"escama_ignea",cultista_da_forja:"lasca_de_cristal",
 morcego_de_fumaca:"asa_de_fumaca",capataz_possuido:"luvas_da_mina",
 mineira_afogada:"sal_mineral",verme_de_brasa:"escama_ignea",forjador_cego:"luvas_da_mina",
 enxame_olhos:"anel_dos_mil_olhares",vigia_carmesim:"garra_do_vigia",
 tecela_carmesim:"presas_da_tecela",golem_sangue:"coracao_do_golem",
 caramujo_de_bronze:"espiral_de_bronze"};
/** Tabela espécie → drop → fonte → uso; órfãos/compartilhados.
 * Compartilhado = mesmo drop exclusivo p/ 2 espécies novas/troféus
 * (materiais regionais antigos compartilhados são economia, não exclusivo).
 * @param {string[]} especies */
export function dropsCobertura(especies){
 const linhas=[],orfaos=[],vistos={},compartilhados=[];
 for(const id of especies){
  const esp=ESPECIES_EXPANSAO.find(e=>e.id===id);
  const tro=TROFEUS_ANTIGOS.find(e=>e.id===id);
  const drop=esp?esp.drop:tro?tro.drop:DROPS_EXISTENTES[id]||null;
  const fonte=esp?"expansão 18-23 (condição)":tro?"troféu expansão 24":
   id==="caramujo_de_bronze"?"piloto 08":
   ["enxame_olhos","vigia_carmesim","tecela_carmesim","golem_sangue"].includes(id)?"Lua Sangrenta":"tabela Costa/Minas";
  const uso=esp?esp.usoNome:tro?tro.usoNome:"equipamento/material da tabela antiga";
  if(!drop)orfaos.push(id);
  else if((esp||tro)&&vistos[drop])compartilhados.push(drop);
  else if(esp||tro)vistos[drop]=id;
  linhas.push({especie:id,drop,fonte,uso,teste:"expansao-24-drops"});
 }
 return{linhas,orfaos,compartilhados};
}
/** Único troféu não vende por acidente. @param {any} bag @param {string} id */
export function trofeuPodeVender(bag,id){
 const ehTrofeu=TROFEUS_ANTIGOS.some(t=>t.drop===id)||
  ESPECIES_EXPANSAO.some(e=>e.drop===id)||id==="espiral_de_bronze";
 return !ehTrofeu||(bag&&bag[id]>1);
}
// Expansão 25: convergência das pistas e primeira busca (Cap. III).
// Fato/dúvida/destino no rastreio existente; Diário intacto. Sem
// conceder a terceira pedra nem absolver Malachar. Tubo é interação
// persistida (sem drop aleatório), idempotente, dono=campanha.
export const BUSCA_TUBO_POS={map:"vila",x:13,y:5};
/** @param {any} pistas @param {any} ctx */
export function buscaEstado(pistas,ctx){
 const p=pistas||{};
 if(!ctx||!ctx.cap2Concluido)return{etapa:"oculta",fato:null,duvida:null,destino:null,label:null,alvo:null};
 if(p.busca_concluida)return{etapa:"concluida",
  fato:"Metade da ordem recuperada: retirar moradores do desfiladeiro antes da primeira neve; assinatura de Malachar no verso.",
  duvida:"Ele procurava a pedra para impedir uma catástrofe ou para chegar antes dos moradores?",
  destino:"Rota do terceiro Fragmento aberta — destino ainda não decidido.",
  label:"Primeira busca concluída: metade da ordem recuperada",alvo:{map:"vila",x:12,y:18}};
 if(p.busca_tracado)return{etapa:"tracado",
  fato:"Traçado da estrada abandonada recomposto"+(p.busca_via_espiral?" (Espiral encurtou a busca)":"")+".",
  duvida:"Quem carregava a ordem pela estrada abandonada?",
  destino:"Tubo do mensageiro na estrada da floresta, ao norte de Pedraverde.",
  label:"Siga o traçado até o tubo do mensageiro",alvo:{...BUSCA_TUBO_POS}};
 if(p.busca_iniciada)return{etapa:"iniciada",
  fato:p.ordem_data_conectada?"Nevasca de Maren e selo de Brann têm a mesma data, de antes do roubo."
   :"Sibila marcou a estrada abandonada; Maren e Brann guardam pistas independentes.",
  duvida:"Por que neve na costa e selo na forja na mesma data?",
  destino:"Revele o traçado com chuva, cópia em carvão (seco) ou a Espiral — fale com Sibila.",
  label:"Primeira busca: revele o traçado com Sibila",alvo:{map:"vila",x:12,y:18}};
 return{etapa:"disponivel",fato:"Eldrin leu uma ordem de busca anos atrás.",
  duvida:"A ordem ainda existe?",destino:"Fale com Sibila, a cartógrafa.",
  label:"Fale com Sibila sobre a ordem de busca",alvo:{map:"vila",x:12,y:18}};
}
/** @param {any} pistas @param {any} ctx */
export function buscaIniciar(pistas,ctx){
 if(!ctx||!ctx.cap2Concluido)return{ok:false,texto:"Sibila: “Ainda não é hora dessa estrada. Termine o que Eldrin pediu.”"};
 if(pistas.busca_iniciada)return{ok:true,repetida:true,texto:"Sibila: “A estrada abandonada já está no seu mapa.”"};
 pistas.busca_iniciada=true;pistas.estrada_abandonada=true;
 const resumo=ctx.veterano&&!(pistas.maren_nevasca&&pistas.brann_selo_data);
 if(resumo)pistas.sibila_resumo=true;
 return{ok:true,resumo:!!resumo,texto:resumo
  ?"Sibila: “Resumo do que você perdeu: Maren achou neve na costa antes do roubo e Brann, um selo da mesma data na forja. As pistas originais seguem lá para conferir. Marco a estrada abandonada no mapa.”"
  :"Sibila marca no mapa uma estrada abandonada: “Sob chuva o traçado aparece. Em tempo seco, faço uma cópia em carvão. A Espiral encurta a busca.”"};
}
/** @param {any} pistas @param {any} ctx */
export function buscaRevelarTracado(pistas,ctx){
 if(!pistas.busca_iniciada)return{ok:false,erro:"Fale com Sibila primeiro."};
 if(pistas.busca_tracado)return{ok:true,repetida:true,via:pistas.busca_via||null,encurtada:!!pistas.busca_via_espiral,alvo:{...BUSCA_TUBO_POS}};
 const via=ctx&&ctx.temEspiral?"espiral":ctx&&ctx.chovendo?"chuva":ctx&&ctx.copiaCarvao?"carvao":null;
 if(!via)return{ok:false,erro:"Sem chuva, peça a cópia em carvão a Sibila — ou traga a Espiral."};
 pistas.busca_tracado=true;pistas.busca_via=via;
 if(via==="espiral")pistas.busca_via_espiral=true;
 if(via==="carvao")pistas.busca_copia_carvao=true;
 return{ok:true,via,encurtada:via==="espiral",alvo:{...BUSCA_TUBO_POS},
  texto:via==="chuva"?"A chuva recompõe o traçado na estrada abandonada."
   :via==="carvao"?"A cópia em carvão resolve em tempo seco: o traçado aponta a estrada da floresta."
   :"A Espiral ressoa com o bronze da trilha e encurta a busca até o tubo."};
}
/** @param {any} pistas */
export function buscaColetarTubo(pistas){
 if(pistas.busca_concluida)return{ok:true,repetida:true,
  texto:"O tubo está vazio: você já guarda metade da ordem.",duvida:buscaEstado(pistas,{cap2Concluido:true}).duvida};
 if(!pistas.busca_tracado)return{ok:false,erro:"Sem traçado, o tubo segue escondido na estrada."};
 pistas.busca_tubo_coletado=true;pistas.busca_concluida=true;
 pistas.rota_terceiro_fragmento_aberta=true;
 return{ok:true,repetida:false,
  texto:"No tubo do mensageiro, metade da ordem: retirar moradores do desfiladeiro antes da primeira neve. No verso, a assinatura de Malachar.",
  duvida:"Ele procurava a pedra para impedir uma catástrofe ou para chegar antes dos moradores? Isso não absolve o dragão."};
}

// Playtest 2026-12-19 (Christyan): especie nova nao e entidade fisica
// bloqueante; nasce em area de spawn ao andar, como o matagal (f) de
// Pedraverde. Correcao do mesmo dia: area de spawn e BOLSAO pequeno,
// na proporcao do matagal (44 de 600 tiles, ~7%) — nunca o mapa
// inteiro — e o elemento que a demarca condiz com a estrutura do
// mapa (nada de mato dentro da torre do Farol: la e ninho de penas,
// poeira e teia nos cantos). Dois bolsoes por mapa, fora de
// acampamento/portal/boss, taxa por passo e pool comum da regiao;
// especie da expansao presente no clima entra com 40% dos encontros
// da area dela. Sem estado novo: save/coop intactos (sorteio no
// passo do cliente, batalha pelos caminhos existentes).
const COSTA_COMUNS=["brigao_do_naufragio","harpia_da_costa","arqueiro_renegado","caranguejo_blindado","afogado","enguia_de_vidro"];
const MINAS_COMUNS=["golem_de_cinza","salamandra_de_brasa","cultista_da_forja","morcego_de_fumaca"];
export const AREAS_SPAWN=[
 {map:"vila",nome:"matagal de Pedraverde",tiles:"f",taxa:0.16,zonas:[[0,0,29,19]],
  comuns:["slime","goblin","wolf","skeleton"],tier:1},
 {map:"cripta",nome:"alcovas laterais da Cripta",tiles:"c",taxa:0.15,
  zonas:[[2,8,6,12],[23,8,27,12]],
  comuns:["bat","spider","golem"],tier:1},
 {map:"costa_do_naufragio",nome:"praia dos destrocos e ruinas de pedra",tiles:"sdpr",taxa:0.12,
  zonas:[[12,9,19,11],[22,2,26,5]],comuns:COSTA_COMUNS,tier:2},
 {map:"interior_do_farol",nome:"cantos de ninho do Farol Partido",tiles:"r",taxa:0.10,
  zonas:[[22,2,27,6],[2,13,6,16]],comuns:["harpia_da_costa","afogado","enguia_de_vidro"],tier:2,
  especies:["mariposa_do_farol"]},
 {map:"minas_de_brasa",nome:"galeria da fumaca e patio das forjas",tiles:"mu",taxa:0.12,
  zonas:[[17,7,22,11],[17,13,22,16]],comuns:MINAS_COMUNS,tier:2},
 {map:"coracao_da_mina",nome:"sala central e sala leste do Coracao",tiles:"mu",taxa:0.12,
  zonas:[[13,7,17,11],[24,13,27,15]],comuns:MINAS_COMUNS,tier:2,
  especies:["salamandra_de_fuligem","corvo_da_forja"]},
 {map:"galeria_inundada",nome:"bolsoes de agua rasa da Galeria",tiles:"a",taxa:0.12,
  zonas:[[9,6,13,9],[22,11,26,14]],comuns:["mineira_afogada","morcego_de_fumaca","cultista_da_forja"],tier:2,
  especies:["corvo_da_forja"]},
];
/** @param {string} map @param {number} x @param {number} y @param {string} tile */
export function spawnAreaDe(map,x,y,tile){
 const a=AREAS_SPAWN.find(a=>a.map===map);
 if(!a||!a.tiles.includes(tile))return null;
 return a.zonas.some(z=>x>=z[0]&&y>=z[1]&&x<=z[2]&&y<=z[3])?a:null;
}
/** Especies da expansao elegiveis na area sob o clima atual.
 * @param {any} area @param {any} clima */
export function spawnEspecies(area,clima){
 const ids=area.especies||ESPECIES_EXPANSAO.filter(e=>e.map===area.map).map(e=>e.id);
 return ids.filter(id=>especiePresente(id,clima));
}
/** Sorteio puro do passo: rTaxa decide encontro, rPick quem.
 * @param {string} map @param {number} x @param {number} y @param {string} tile
 * @param {any} clima @param {number} rTaxa @param {number} rPick */
export function spawnSorteio(map,x,y,tile,clima,rTaxa,rPick){
 const a=spawnAreaDe(map,x,y,tile);
 if(!a||rTaxa>=a.taxa)return null;
 const esp=spawnEspecies(a,clima);
 if(esp.length&&rPick<0.4)
  return{key:esp[Math.min(esp.length-1,Math.floor(rPick/0.4*esp.length))],tier:1,area:a.nome};
 const p=esp.length?(rPick-0.4)/0.6:rPick;
 return{key:a.comuns[Math.min(a.comuns.length-1,Math.floor(p*a.comuns.length))],tier:a.tier,area:a.nome};
}

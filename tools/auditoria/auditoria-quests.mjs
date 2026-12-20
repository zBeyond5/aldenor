// Auditoria de quests (2026-12-18, playtest Christyan): trava os
// defeitos que tornam quest impossível — cogumelos insuficientes ou
// coleta prévia sem contar, ponto de incumbência de classe roubado
// pelo ninho adjacente, marcador apontando o ninho em vez do ponto.
// Uso: node tools/auditoria/auditoria-quests.mjs  (exit 1 se algo regredir)
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../../..' + f, import.meta.url), 'utf8');
const s00 = read('src/game/mundo/00-mapas-e-sprites.js');
const s02 = read('src/game/combate/02-missoes-classes-e-combate.js');
const s05 = read('src/game/mundo/05-grafo-e-dialogos.js');
const s16 = read('src/game/mundo/16-dialogos-da-costa-e-de-eldrin.js');

const campaign = read('src/coop/servidor/campaign.js');
const s19 = read('src/game/ui/19-loja-objetivos-e-minimapa.js');
let fails = 0;
const check = (ok, label) => {
  console.log((ok ? 'OK   ' : 'FALHA') + ' ' + label);
  if (!ok) fails++;
};
// Cogumelos: pontos no mundo >= alvo + folga, coleta prévia conta.
const mush = [...s00.match(/MUSHROOMS = \[(.*?)\];/s)[1]
  .matchAll(/x:\s*(\d+),\s*y:\s*(\d+)/g)].length;
const target = +s02.match(/id: "shrooms"[^}]*target: (\d+)/)[1];
check(mush === 3 && target === 3, `cogumelos: 3 pontos, alvo ${target}`);
check(/MUSHROOM_RESPAWN = 150/.test(read('src/game/sistemas/06-estado-e-equipamentos.js')) && /mushroomAvailable/.test(read('src/game/mundo/15-movimento-e-interacao.js')), 'respawn de meio ciclo ligado');
check(/Ainda não é hora de colher/.test(read('src/game/mundo/15-movimento-e-interacao.js')), 'não-coletável antes da quest (solo)');
check(/Ainda não é hora de colher/.test(campaign), 'não-coletável antes da quest (coop)');
check(/accept_shrooms[\s\S]{0,300}qprog\.shrooms = Math\.max/.test(s05),
  'aceitar Cogumelos da lua conta coleta prévia (solo)');
check(/takenAt === true/.test(campaign) && />= 150/.test(campaign),
  'coop: respawn + legado true renascido');
// Incumbência de classe: prioridade do ponto sobre o ninho + marcador.
check(/classPoint && tryPoint\(false, classPoint\)/.test(s16),
  'interactCosta prioriza ponto de classe pendente sobre o ninho');
check(/CLASS_POINT\[S\.player\.class\]/.test(s19) &&
  /costa_objetivo_classe/.test(s19),
  'marcador aponta o ponto da incumbência enquanto pendente');
for (const pid of ['ponte', 'poleiro', 'gelo', 'cofre', 'abrigo'])
  check(new RegExp(pid + ':\\s*\\{ x:').test(s00), 'ponto de classe existe: ' + pid);
// Toda quest secundária tem giver NPC e diálogo de oferta/entrega.
for (const q of ['slimes', 'goblins', 'shrooms']) {
  check(s05.includes('accept_' + q) && s05.includes('complete_' + q),
    'quest ' + q + ' tem aceitar e entregar no diálogo');
}
// Vizinhos: item pedido existe no catálogo da bolsa.
const jornada = read('src/shared/regras/vila-jornada.js');
for (const m of jornada.matchAll(/item: "(\w+)"/g))
  check(s02.includes('id: "' + m[1] + '"'), 'item de Vizinhos no catálogo: ' + m[1]);
// Golem: contador vai ao Core e volta (lendário 1ª vitória, Tecelã).
const s18 = read('src/game/combate/18-turnos-e-desfechos.js');
check(/luaGolemVitorias: S\.luaGolemVitorias/.test(s18) &&
  /S\.luaGolemVitorias = state\.luaGolemVitorias/.test(s18),
  'luaGolemVitorias persiste solo (ida e volta do Core)');
// Tracking: alvo real da etapa, NPC só na entrega.

check(/mushroomAvailable\(mi\)/.test(s19) && /renascendo na floresta/.test(s19),
  'tracking cogumelos: coletável restante/renascendo, não a Mira');
check(/bau_casco/.test(s19) && /porta_farol/.test(s19) && /almoxarifado/.test(s19),
  'tracking Destroços/Luz/Baú aponta o alvo, não o NPC');
check(/Alvo em outra região: saída a/.test(s19), 'tracking outro mapa indica saída');
console.log(fails ? `FALHA: ${fails} invariantes de quest quebradas`
  : 'OK: invariantes de quest íntegras');
process.exit(fails ? 1 : 0);

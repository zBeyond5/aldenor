const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');
const s25=fs.readFileSync('src/game/coop/25-multiplayer-flag.js','utf8');
test('r23: lista coop sem id cru e com motivos de desabilitação',()=>{
 // nenhum rótulo concatena id cru da bolsa/pendente
 assert.doesNotMatch(s25,/"Vender " \+ id/);
 assert.doesNotMatch(s25,/"Usar " \+ id/);
 assert.doesNotMatch(s25,/item guardado: " \+ mine\.pendingLoot/);
 for(const frag of ['bagName(id)','itemStatsLabel(it)','faltam " + fmtNum(o.price - mine.gold)',
   'fragmentos" : null','"peça da Lua"','"HP cheio"','aria-disabled'])
  assert.ok(s25.includes(frag),'falta '+frag);
});
test('r23: helpers renderizam nome, stats e botão desabilitado',()=>{
 const seg=s25.slice(s25.indexOf('function cmdBtnHtml'),
   s25.indexOf('function runCampaignCommand'));
 const coop={cmdRegistry:[]};
 const esc=x=>String(x);
 const catalogItem=id=>({tonico_salino:{name:'Tônico Salino'}})[id]||null;
 const RARITIES=[{name:'Comum'},{name:'Incomum'},{name:'Raro'},{name:'Épico'},{name:'Lendário'},{name:'Mítico'}];
 const fn=new Function('coop','esc','catalogItem','RARITIES',
   seg+';return {cmdBtnHtml,bagName,itemStatsLabel};');
 const {cmdBtnHtml,bagName,itemStatsLabel}=fn(coop,esc,catalogItem,RARITIES);
 assert.equal(bagName('tonico_salino'),'Tônico Salino');
 assert.equal(itemStatsLabel({rarity:4,level:3,atk:5,def:2,hp:4,mp:1}),
   'Lendário · Nv 3 · ATK +5 DEF +2 HP +4 MP +1');
 const dis=cmdBtnHtml('Comprar Espada — 60 de ouro','shop.buy',{},'sem ouro');
 assert.match(dis,/disabled/); assert.match(dis,/sem ouro/);
 const ok=cmdBtnHtml('Comprar Poção','shop.buy',{});
 assert.doesNotMatch(ok,/disabled/);
});

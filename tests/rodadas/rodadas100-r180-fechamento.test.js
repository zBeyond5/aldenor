const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
// r180 agrupado leva104-0: gate permanente de export do bundle
// AldenorCore — todo AldenorCore.X usado no solo existe no return
// do build.js (crash mareBaixaOf da r170 não repete).
test('r180 gate export AldenorCore + gates B2',()=>{
 const build=fs.readFileSync('build.js','utf8');
 const ret=build.match(/return \{([\s\S]*?)\};\\n\}\)\(\);/)[1];
 const exported=new Set([...ret.matchAll(/(\w+):/g)].map(m=>m[1]));
 const used=new Set();
 for(const f of fs.readdirSync('src/game',{recursive:true}).filter(f=>f.endsWith('.js')))
  for(const m of fs.readFileSync(path.join('src/game',f),'utf8').matchAll(/AldenorCore\.(\w+)/g))
   used.add(m[1]);
 const missing=[...used].filter(u=>!exported.has(u));
 assert.deepEqual(missing,[],'sem export: '+missing);
 assert.ok(exported.has('mareBaixaOf')&&exported.has('tremorOf'));
});
test('r180/leva112 nome de lugar cobre todos os mapas/subáreas',()=>{
 const src09=fs.readFileSync('src/game/mundo/09-canvas-e-camera.js','utf8');
 for(const nome of ['Pedraverde','Cripta Sombria','Costa do Naufrágio',
  'Interior do Farol Partido','Minas de Brasa','Coração da Mina','Galeria Inundada'])
  assert.ok(src09.includes('"'+nome+'"'),nome);
 assert.match(src09,/byMap\[GALERIA_MAP_ID\] = "Galeria Inundada"/);
 assert.match(src09,/byMap\[FAROL_MAP_ID\] = "Interior do Farol Partido"/);
 const m19=fs.readFileSync('src/game/ui/19-loja-objetivos-e-minimapa.js','utf8');
 assert.match(m19,/placeNameOf\(S\.mapId, S\.px, S\.py\)\.toUpperCase\(\)/);
 assert.doesNotMatch(m19,/REGION_NAMES/);
 assert.match(fs.readFileSync('src/game/sistemas/22-salvamento.js','utf8'),
  /return placeNameOf\(mapId, px, py\)/);
 assert.match(fs.readFileSync('src/game/ui/21-menu.js','utf8'),
  /locLabel\(lastValidSnapshot\.mapId/);
});
test('r180/leva113 roundtrip solo rumor+bênção fechar→reabrir',()=>{
 const {saveCodec}=require('../support/save-codec');
 const codec=saveCodec();
 codec.S.rumor={map:'galeria_inundada',x:15,y:3,label:'tocha da Galeria Inundada'};
 codec.S.bencaoForja=true;
 const code=codec.encodeSaveV4();
 const decoded=codec.decodeSave(code);
 assert.equal(decoded.ok,true,decoded.error);
 assert.deepEqual(structuredClone(decoded.payload.rumor),codec.S.rumor);
 assert.equal(decoded.payload.bencaoForja,true);
 // legado sem os campos: aceito, defaults na aplicação
 delete codec.S.rumor; delete codec.S.bencaoForja;
 const legacy=codec.decodeSave(codec.encodeSaveV4());
 assert.equal(legacy.ok,true,legacy.error);
 assert.equal(legacy.payload.rumor,undefined);
});

const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
test('r164 missão luz solo+coop payBoth anti-spoiler',()=>{
 const d=fs.readFileSync('src/game/mundo/16-dialogos-da-costa-e-de-eldrin.js','utf8');
 assert.match(d,/A LUZ QUE NÃO APAGA/); assert.match(d,/grantCatalogItem\("anel_da_mare"\)/);
 assert.match(d,/grantXpGold\(30, 45\)/);
 const j=fs.readFileSync('src/game/ui/21-menu.js','utf8');
 assert.match(j,/a_luz_que_nao_apaga === "active" \|\| S\.quests\.a_luz_que_nao_apaga === "done"/);
 const c=fs.readFileSync('src/coop/servidor/campaign.js','utf8');
 assert.match(c,/payBoth\(state, events, "a_luz_que_nao_apaga"/);
 assert.match(c,/a_luz_que_nao_apaga: "none"/);
});

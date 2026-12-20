import {test} from "node:test"; import assert from "node:assert/strict";
import {readFileSync} from "node:fs"; import * as room from "../../src/coop/servidor/room.js";
test("r153 id valido antes de persistir",()=>{
 assert.equal(room.isValidCampaignId("abc-123"),true);
 for(const bad of ["","a/b","a.b","x".repeat(65),"a b",null]) assert.equal(room.isValidCampaignId(bad),false,String(bad));
 const w=readFileSync("src/coop/servidor/worker.js","utf8"),n=readFileSync("src/coop/servidor/node-server.js","utf8");
 assert.ok(w.indexOf("isValidCampaignId(campaignId)")<w.indexOf("idFromName(campaignId)"));
 assert.match(n,/isValidCampaignId\(parts\[1\]\)/);});
test("r153 teto criacao borda, diag teto/rate, WS teto+hello",()=>{
 const w=readFileSync("src/coop/servidor/worker.js","utf8");
 assert.match(w,/edgeCreateLimited/); assert.match(w,/diagHits\.length > 600/);
 assert.match(w,/getWebSockets\(\)\.length >= 8/); assert.match(w,/helloBy: Date\.now\(\) \+ 10000/);
 assert.match(w,/hello não recebido a tempo/);});

// r180 agrupado leva117: subáreas (Farol/Galeria) existem para a
// bússola — objectiveTarget, GUIDE_EXITS/TERMINALS, terreno e POIs
// do minimapa têm ramo explícito para cada mapa; nenhuma subárea
// cai na lógica da Vila nem desenha a Cripta por cima.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", "..", "src/game", JSON.parse(fs.readFileSync(path.join(__dirname,"..","..","src/manifest.json"),"utf8")).game.find(e=>e.endsWith("/"+f))||f), "utf8");
const obj = read("19-loja-objetivos-e-minimapa.js");
const guide = read("13-renderizacao-das-cenas.js");

test("leva117 objectiveTarget tem ramo para Farol e Galeria", () => {
  assert.match(obj, /S\.mapId === GALERIA_MAP_ID[\s\S]{0,400}Mineira Afogada/);
  assert.match(obj, /S\.mapId === FAROL_MAP_ID[\s\S]{0,400}Sentinela do Farol/);
  assert.match(obj, /Saída da Galeria ao sul/);
  assert.match(obj, /Saída do Farol ao sul/);
});

test("leva117 GUIDE_EXITS/TERMINALS cobrem as subáreas nos dois sentidos", () => {
  for (const re of [
    /GUIDE_EXITS\[COSTA_MAP_ID\]\[FAROL_MAP_ID\] = \{ x: 27, y: 13 \}/,
    /GUIDE_EXITS\[FAROL_MAP_ID\]\[COSTA_MAP_ID\] = \{ x: 15, y: 18 \}/,
    /GUIDE_EXITS\[MINAS_MAP_ID\]\[GALERIA_MAP_ID\] = \{ x: 7, y: 15 \}/,
    /GUIDE_EXITS\[GALERIA_MAP_ID\]\[MINAS_MAP_ID\] = \{ x: 15, y: 17 \}/,
    /GUIDE_TERMINALS\[FAROL_MAP_ID\] = \{ "15,18": 1 \}/,
    /GUIDE_TERMINALS\[GALERIA_MAP_ID\] = \{ "15,17": 1 \}/,
  ]) assert.match(guide, re);
});

test("leva117 minimapa: terreno e POIs próprios, Cripta só na Cripta", () => {
  assert.match(obj, /mapId === GALERIA_MAP_ID\) \{\s*\n\s*g\.fillStyle = t === "C" \? "#1E2A30"/);
  assert.match(obj, /mapId === FAROL_MAP_ID\) \{\s*\n\s*g\.fillStyle = t === "C" \? "#2C2822"/);
  const draw = obj.slice(obj.indexOf("function drawMinimap"));
  const gal = draw.indexOf("S.mapId === GALERIA_MAP_ID");
  const far = draw.indexOf("S.mapId === FAROL_MAP_ID");
  const king = draw.indexOf("KING_POS");
  assert.ok(gal > -1 && far > -1 && king > far, "ramos das subáreas antes do else da Cripta");
});

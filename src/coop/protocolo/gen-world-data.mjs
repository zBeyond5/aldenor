// Gera src/coop/protocolo/world-data.js: dados canônicos (mapas + catálogos
// solo) extraídos deterministicamente de src/game/* no build, para o
// Worker Cloudflare importar SEM filesystem. O servidor Node continua
// extraindo em runtime; o teste da Missão 05 prova identidade entre
// os dois caminhos (deep-equal após canonicalização JSON).
//
// Uso:
//   node src/coop/protocolo/gen-world-data.mjs           # (re)gera o arquivo
//   node src/coop/protocolo/gen-world-data.mjs --check   # falha se divergir do gerado
// Saída determinística: chaves ordenadas, sem timestamp — mesmo solo,
// mesmo arquivo, byte a byte. Digest SHA-256 do payload canônico vai
// embutido e é exposto no endpoint público /health (sem segredo).
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseWorldData } from "../servidor/room.js";
import { parseSoloData } from "../servidor/campaign.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const GAME_DIR = join(HERE, "..", "..", "game");
export const WORLD_DATA_PATH = join(HERE, "world-data.js");

// Mesma lista do node-server.js (fonte única de extração).
export const SOLO_SOURCES = {
  maps: "mundo/00-mapas-e-sprites.js", enemies: "arte/01-animacoes-e-icones.js",
  missions: "combate/02-missoes-classes-e-combate.js",
  ceremony: "sistemas/03-progressao-e-cerimonia.js", costa: "mundo/04-costa-e-minas.js",
  dialog: "mundo/05-grafo-e-dialogos.js", state: "sistemas/06-estado-e-equipamentos.js",
  costaDialog: "mundo/16-dialogos-da-costa-e-de-eldrin.js",
  shop: "ui/19-loja-objetivos-e-minimapa.js", menu: "ui/21-menu.js",
  actions: "ui/23-acoes-e-controles.js",
};

/** Canonicaliza: round-trip JSON (dropa undefined) + chaves ordenadas. */
export function canonicalData(value) {
  const clean = JSON.parse(JSON.stringify(value));
  const sort = (v) => {
    if (Array.isArray(v)) return v.map(sort);
    if (v && typeof v === "object")
      return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sort(v[k])]));
    return v;
  };
  return sort(clean);
}

export function extractCanonicalData(readSource = (f) => readFileSync(join(GAME_DIR, f), "utf8")) {
  const world = parseWorldData(readSource(SOLO_SOURCES.maps));
  const solo = parseSoloData(Object.fromEntries(
    Object.entries(SOLO_SOURCES).map(([k, f]) => [k, readSource(f)])));
  return { world: canonicalData(world), solo: canonicalData(solo) };
}

export function renderWorldDataModule({ world, solo }) {
  const payload = JSON.stringify({ world, solo });
  const digest = createHash("sha256").update(payload).digest("hex");
  const sources = [...new Set(Object.values(SOLO_SOURCES))].sort();
  return [
    "// GERADO por src/coop/protocolo/gen-world-data.mjs — não editar à mão.",
    "// Dados canônicos extraídos de src/game/* (mapas + catálogos solo)",
    "// para o Worker importar sem filesystem. Regenerar:",
    "//   node src/coop/protocolo/gen-world-data.mjs",
    "// Conferir identidade com a extração do Node:",
    "//   node src/coop/protocolo/gen-world-data.mjs --check",
    "export const WORLD_DATA_SOURCES = " + JSON.stringify(sources) + ";",
    "export const WORLD_DATA_DIGEST = " + JSON.stringify(digest) + ";",
    "export const WORLD_DATA = " + JSON.stringify(world) + ";",
    "export const SOLO_DATA = " + JSON.stringify(solo) + ";",
    "",
  ].join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rendered = renderWorldDataModule(extractCanonicalData());
  if (process.argv.includes("--check")) {
    let current = null;
    try { current = readFileSync(WORLD_DATA_PATH, "utf8"); } catch { /* ausente */ }
    if (current !== rendered) {
      console.error("world-data.js divergente do solo; rode: node src/coop/protocolo/gen-world-data.mjs");
      process.exit(1);
    }
    console.log("world-data.js idêntico à extração do solo (" +
      rendered.length + " bytes)");
  } else {
    mkdirSync(dirname(WORLD_DATA_PATH), { recursive: true });
    writeFileSync(WORLD_DATA_PATH, rendered);
    console.log("gerado " + WORLD_DATA_PATH + " (" + rendered.length + " bytes)");
  }
}

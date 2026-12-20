// Expansão 24: gera docs/expansao/DROPS-24.md (espécie→drop→fonte→uso→teste)
import { readFileSync, writeFileSync } from "node:fs";
import { dropsCobertura } from "../../src/shared/expansao/expansao-especies.js";
const inv = JSON.parse(readFileSync(new URL("../../docs/expansao/INVENTARIO.json", import.meta.url), "utf8"));
const especies = inv.categorias.especies.map((e) => e.id);
const cob = dropsCobertura(especies);
const md = "# Drops e economia — expansão 24 (gerado)\n\n" +
  "Gerado por `node tools/expansao/drops.mjs`. Variantes puramente numéricas agrupadas na espécie base. " +
  "Tabelas antigas, raridade da Lua e ouro mantidos; entrega pelo mecanismo do piloto (troféu 1º triunfo, 20% + garantia na 5ª, pendente recuperável; chefe irrepetível não repete prêmio narrativo).\n\n" +
  "| espécie | drop | fonte | uso | teste |\n|---|---|---|---|---|\n" +
  cob.linhas.map((l) => `| ${l.especie} | ${l.drop} | ${l.fonte} | ${l.uso} | ${l.teste} |`).join("\n") +
  `\n\nÓrfãos: ${cob.orfaos.length} · Exclusivos compartilhados: ${cob.compartilhados.length} · Espécies: ${cob.linhas.length}\n`;
writeFileSync(new URL("../../docs/expansao/DROPS-24.md", import.meta.url), md);
console.log("gerado docs/expansao/DROPS-24.md", cob.linhas.length, "linhas, orfaos", cob.orfaos.length);
if (cob.orfaos.length || cob.compartilhados.length) process.exit(1);

// Expansão · prompt 03: validação de conteúdo no fluxo de build.
// Valida (1) o catálogo antigo adaptado da extração canônica e
// (2) o piloto isolado de teste (Sibila/chuva/Caramujo/Espiral),
// que NÃO entra no jogo. Nunca edita arquivo gerado; só lê fontes.
// Uso: node tools/expansao/validar-conteudo.mjs [catalogo.json]
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { validateContentCatalog, adaptLegacyCatalog } from "../../src/shared/expansao/expansao-conteudo.js";
import { extractCanonicalData } from "../../src/coop/protocolo/gen-world-data.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

function conferir(rotulo, catalogo) {
  const res = validateContentCatalog(catalogo);
  if (!res.ok) {
    console.error(`conteúdo inválido (${rotulo}):`);
    for (const e of res.errors) console.error(`  ${e.id} · ${e.campo}: ${e.mensagem}`);
    process.exit(1);
  }
  return res;
}

if (process.argv[2]) {
  conferir(process.argv[2], JSON.parse(readFileSync(process.argv[2], "utf8")));
  console.log("conteúdo válido: " + process.argv[2]);
} else {
  const { solo } = extractCanonicalData();
  conferir("catálogo antigo adaptado", adaptLegacyCatalog(solo));
  const piloto = JSON.parse(readFileSync(
    join(ROOT, "tests/fixtures/expansao/piloto-conteudo.json"), "utf8"));
  conferir("piloto isolado", piloto);
  console.log("conteúdo válido: catálogo antigo adaptado + piloto isolado (fora do jogo)");
}

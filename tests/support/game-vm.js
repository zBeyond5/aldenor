const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { createContext, runInContext } = require('node:vm');

function gameVM(globals = {}) {
  const context = createContext(globals);

  function load(file, from, until) {
    const filename = join(__dirname, '..', '..', 'src', file);
    const source = readFileSync(filename, 'utf8');
    const start = from ? source.indexOf(from) : 0;
    const end = until ? source.indexOf(until, start + 1) : source.length;
    assert.ok(start >= 0 && end > start, `Trecho de ${file} não encontrado: ${from} … ${until}`);
    // Mantém a numeração de linhas do fonte nas pilhas de erro.
    const lineOffset = source.slice(0, start).split('\n').length - 1;
    runInContext(source.slice(start, end), context, { filename, lineOffset, timeout: 1000 });
  }

  function evaluate(source) {
    return runInContext(source, context, { timeout: 1000 });
  }

  return { context, load, evaluate };
}

module.exports = { gameVM };

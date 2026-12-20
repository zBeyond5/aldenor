import { createRequire, isBuiltin } from 'node:module';
import { join, posix, relative } from 'node:path';

const builtins = new Set(['assert', 'assert/strict', 'test', 'crypto', 'path', 'url', 'util']);
const opaque = new Set(['require', 'module', 'import', 'importScripts', 'eval', 'Function',
  'AsyncFunction', 'GeneratorFunction', 'constructor', 'process', 'global', 'globalThis', 'createRequire']);

export function moduleReader(root, files, canRead) {
  // Usa o parser de TypeScript já instalado pelo projeto. Sem ele, FAST usa a suíte completa.
  const require = createRequire(import.meta.url);
  const ts = require('typescript');
  return (source, file) => {
    const browser = file.startsWith('src/game/');
    const syntax = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, false, ts.ScriptKind.JS);
    if (syntax.parseDiagnostics.length) throw new Error(`Sintaxe ambígua em ${file}`);
    const dependencies = new Set();
    const unknown = () => { throw new Error(`Carregamento opaco ou dinâmico em ${file}`); };
    const record = (specifier, cjs = false) => {
      if (!specifier || !ts.isStringLiteralLike(specifier)) unknown();
      const name = specifier.text;
      if (isBuiltin(name) && builtins.has(name.replace(/^node:/, ''))) return;
      if (!/^\.\.?\//.test(name) || /[\\%?#\u0000-\u001f]/.test(name)) {
        throw new Error(`Módulo externo, absoluto ou alias em ${file}: ${name}`);
      }
      const target = posix.normalize(posix.join(posix.dirname(file), name));
      let resolved = target;
      if (cjs) {
        try {
          resolved = relative(root, createRequire(join(root, file)).resolve(name)).split(posix.sep).join('/');
        } catch {
          resolved = '';
        }
        // Aceita arquivo exato ou a extensão .js do CommonJS. Diretórios e links exigem revisão.
        if (![target, `${target}.js`].includes(resolved)) resolved = '';
      }
      if (!files.has(resolved) || !canRead(resolved)) {
        throw new Error(`Import sem resolução conhecida em ${file}: ${name}`);
      }
      dependencies.add(resolved);
    };

    function visit(node) {
      if (ts.isImportDeclaration(node) || (ts.isExportDeclaration(node) && node.moduleSpecifier)) {
        record(node.moduleSpecifier);
        if (node.importClause) visit(node.importClause);
        if (node.exportClause) visit(node.exportClause);
        return;
      }
      if (ts.isCallExpression(node)) {
        const loader = node.expression;
        const cjs = ts.isIdentifier(loader) && loader.text === 'require';
        if (cjs || loader.kind === ts.SyntaxKind.ImportKeyword) {
          if (node.questionDotToken || node.arguments.length !== 1) unknown();
          record(node.arguments[0], cjs);
          return;
        }
        const knownBrowserCall = browser && ts.isElementAccessExpression(loader) &&
          ts.isIdentifier(loader.expression) && ['TIER2_SPRITES', 'dpadStops'].includes(loader.expression.text);
        if ((ts.isElementAccessExpression(loader) && !knownBrowserCall) ||
          (ts.isPropertyAccessExpression(loader) && loader.name.text === 'constructor')) unknown();
      }
      if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression) &&
          node.expression.text === 'module' && node.name.text === 'exports') return;
      if ((ts.isIdentifier(node) || ts.isStringLiteralLike(node)) && opaque.has(node.text) &&
        !(browser && node.text === 'global')) unknown();
      ts.forEachChild(node, visit);
    }
    visit(syntax);
    return dependencies;
  };
}

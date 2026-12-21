// Assemble les modules ES du site (assets/js/*.js) en un seul script classique pour l'aperçu Claude
// (un seul fichier, ouvrable sans serveur). Le site hébergé, lui, charge directement les modules.
// node bundle.js <dossier-js> <module-d-entrée> <sortie.js>
// Vérifie au passage : imports qui n'existent pas, noms déclarés deux fois dans des modules différents.
'use strict';
const fs = require('fs');
const path = require('path');
// acorn : analyseur JavaScript (npm install acorn),
// cherché dans les modules installés puis dans l'environnement de Claude
const acorn = (() => {
  try { return require('acorn'); } catch (e) { return require('/opt/node-tools/node_modules/acorn'); }
})();

const [dir, entry, out] = process.argv.slice(2);
const modules = new Map();

function load(file) {
  if (modules.has(file)) return modules.get(file);
  const code = fs.readFileSync(path.join(dir, file), 'utf8');
  const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' });
  const mod = { file, code, ast, deps: [], declared: new Set(), exported: new Set(), cuts: [] };
  modules.set(file, mod);
  const names = (pattern, set) => {
    if (!pattern) return;
    if (pattern.type === 'Identifier') set.add(pattern.name);
    else if (pattern.type === 'ObjectPattern') pattern.properties.forEach((p) => names(p.value || p.argument, set));
    else if (pattern.type === 'ArrayPattern') pattern.elements.forEach((e) => names(e, set));
    else if (pattern.type === 'RestElement') names(pattern.argument, set);
    else if (pattern.type === 'AssignmentPattern') names(pattern.left, set);
  };
  const declare = (node) => {
    if (!node) return;
    if (node.type === 'FunctionDeclaration' || node.type === 'ClassDeclaration') mod.declared.add(node.id.name);
    else if (node.type === 'VariableDeclaration') node.declarations.forEach((d) => names(d.id, mod.declared));
  };
  for (const node of ast.body) {
    if (node.type === 'ImportDeclaration') {
      const dep = path.normalize(node.source.value.replace(/\?.*$/, '')).replace(/^\.\//, '');
      mod.deps.push({ file: dep, names: node.specifiers.map((s) => {
        if (s.type !== 'ImportSpecifier' || s.imported.name !== s.local.name) throw new Error(`${file} : seuls les ` +
          `imports nommés sans alias sont pris en charge`);
        return s.local.name;
      }) });
      mod.cuts.push([node.start, node.end, '']);
    } else if (node.type === 'ExportNamedDeclaration') {
      if (node.source) throw new Error(`${file} : export … from non pris en charge`);
      if (node.declaration) {
        declare(node.declaration);
        const before = new Set(mod.exported);
        if (node.declaration.type === 'VariableDeclaration') node.declaration.declarations.forEach((d) => names(d.id,
          mod.exported));
        else mod.exported.add(node.declaration.id.name);
        mod.cuts.push([node.start, node.declaration.start, '']); // retire « export »
        void before;
      } else {
        node.specifiers.forEach((s) => mod.exported.add(s.local.name));
        mod.cuts.push([node.start, node.end, '']);
      }
    } else if (node.type === 'ExportDefaultDeclaration' || node.type === 'ExportAllDeclaration') {
      throw new Error(`${file} : export par défaut non pris en charge`);
    } else declare(node);
  }
  return mod;
}

// ordre d'évaluation des modules ES : dépendances d'abord (parcours en profondeur)
const order = [];
const seen = new Set();
function visit(file) {
  if (seen.has(file)) return;
  seen.add(file);
  const mod = load(file);
  mod.deps.forEach((d) => visit(d.file));
  order.push(mod);
}
visit(entry);

const errors = [];
const owner = new Map();
for (const mod of order) {
  for (const name of mod.declared) {
    if (owner.has(name)) errors.push(`« ${name} » est déclaré dans ${owner.get(name)} et dans ${mod.file}`);
    else owner.set(name, mod.file);
  }
  for (const dep of mod.deps) {
    const target = modules.get(dep.file);
    for (const name of dep.names) if (!target.exported.has(name)) errors.push(`${mod.file} importe « ${name} » ` +
      `que ${dep.file} n'exporte pas`);
  }
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

const strip = (mod) => {
  let code = mod.code;
  for (const [a, b, rep] of mod.cuts.sort((x, y) => y[0] - x[0])) code = code.slice(0, a) + rep + code.slice(b);
  return code.replace(/^\s*\n/gm, (m, i) => (i === 0 ? '' : m)).trim();
};
const body = order.map((mod) => `/* ===== ${mod.file} ===== */\n${strip(mod)}`).join('\n\n');
fs.writeFileSync(out, `(function () {\n'use strict';\n${body}\n})();\n`);
console.log('modules', order.map((m) => m.file).join(' → '));

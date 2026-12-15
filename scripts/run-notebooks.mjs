// Run every notebook's code cells in Node, in order, and report the cells that
// throw. The notebooks pin their imports (`pkg@1.2.3`); the same versions are
// installed from package.json, and a mismatch between the two is an error.
//
//   node scripts/run-notebooks.mjs            # all notebooks
//   node scripts/run-notebooks.mjs 04 07      # those whose name contains 04 or 07
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parse } from 'acorn';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const installed = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).devDependencies;
const outDir = join(root, '.check');
mkdirSync(outDir, { recursive: true });

function cells(source) {
  return source.split(/^\/\/ %% \[(\w+)\].*$/m).slice(1)
    .reduce((acc, part, i, all) => (i % 2 ? acc : [...acc, { type: part, text: all[i + 1].trim() }]), [])
    .filter((c) => c.type === 'javascript' || c.type === 'js');
}

const PRELUDE = `
import { JSDOM } from 'jsdom';
const __dom = new JSDOM('<!doctype html><body></body>');
for (const k of ['window', 'document', 'Node', 'Element', 'HTMLElement', 'SVGElement']) globalThis[k] ??= __dom.window[k];
// jsdom has no canvas; charts that measure or draw on one get a context that accepts everything.
const __ctx = new Proxy(function () {}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 0 }) : __ctx), set: () => true, apply: () => __ctx });
__dom.window.HTMLCanvasElement.prototype.getContext = () => __ctx;
// The notebooks load the course's own files from jsDelivr, which serves the
// published repository; here they come from the working copy, so a check
// runs against the files as they are now. That also hid a file that wasn't
// online at all, so each address served here is checked on jsDelivr at the end.
const __local = 'https://cdn.jsdelivr.net/gh/tangent-to/course@';
const __fetch = globalThis.fetch;
const __served = new Set();
globalThis.fetch = async (url, ...rest) => {
  const href = String(url);
  if (!href.startsWith(__local)) return __fetch(url, ...rest);
  __served.add(href);
  const { readFile } = await import('node:fs/promises');
  const path = href.slice(__local.length).split('/').slice(1).join('/');
  return new Response(await readFile(new URL('../' + path, import.meta.url)));
};
globalThis.width = 640;
globalThis.display = (v) => (process.env.SHOW ? __show(v) : v);
const __bind = (name, v) => ((globalThis[name] = v), v);
globalThis.ui = {
  select: (name, o = {}) => __bind(name, o.value ?? o.options?.[0]),
  slider: (name, o = {}) => __bind(name, Number(o.value ?? o.min ?? 0)),
  number: (name, o = {}) => __bind(name, Number(o.value ?? 0)),
  checkbox: (name, o = {}) => __bind(name, Boolean(o.value)),
  text: (name, o = {}) => __bind(name, String(o.value ?? '')),
};
const __failed = [];
let __cell = 0;
const __show = (v) => {
  let text;
  if (typeof v === 'string') text = v;
  else if (v && typeof v === 'object' && 'nodeType' in v) text = '[figure or control]';
  else { try { text = JSON.stringify(v, (k, x) => (typeof x === 'number' && !Number.isInteger(x) ? Number(x.toPrecision(5)) : x)); } catch { text = String(v); } }
  console.log('  = cell ' + __cell + ': ' + String(text).slice(0, Number(process.env.SHOW) > 1 ? Number(process.env.SHOW) : 700).split('\\n').join('\\n      '));
  return v;
};
`;

// One module scope for the whole notebook, as in note: a cell's top-level
// bindings must outlive the try block that isolates it, so they become `var`.
function hoist(code) {
  const ast = parse(code, { ecmaVersion: 'latest', sourceType: 'module', allowAwaitOutsideFunction: true });
  const edits = [];
  for (const node of ast.body) {
    if (node.type === 'VariableDeclaration') edits.push([node.start, node.start + node.kind.length, 'var']);
    else if (node.type === 'FunctionDeclaration' || node.type === 'ClassDeclaration') edits.push([node.start, node.start, `var ${node.id.name} = `]);
  }
  // With SHOW=1, print what the cell displays: the value of its last expression.
  const last = ast.body.at(-1);
  if (process.env.SHOW && last?.type === 'ExpressionStatement') {
    edits.push([last.expression.end, last.expression.end, '))'], [last.expression.start, last.expression.start, '__show(await (']);
  }
  return edits.sort((x, y) => y[0] - x[0] || y[1] - x[1]).reduce((out, [a, b, text]) => out.slice(0, a) + text + out.slice(b), code);
}

function build(name, source) {
  const imports = [];
  const problems = [];
  const body = cells(source).map((cell, i) => {
    const stripped = cell.text
      .replace(/^import .*$/gm, (line) => {
        imports.push(line.replace(/(from\s+['"])((?:@[^/'"]+\/)?[^@/'"]+)@([^'"/]+)/, (_, pre, pkg, version) => {
          if (installed[pkg] !== version) problems.push(`${pkg}: notebook pins ${version}, package.json has ${installed[pkg]}`);
          return pre + pkg;
        }));
        return '';
      });
    const label = JSON.stringify(`cell ${i + 1}: ${cell.text.split('\n')[0].slice(0, 70)}`);
    let code;
    try {
      code = hoist(stripped);
    } catch (e) {
      return `__failed.push([${label}, new Error(${JSON.stringify('does not parse: ' + e.message)})]);`;
    }
    return `__cell = ${i + 1};\ntry {\n${code}\n} catch (e) { __failed.push([${label}, e]); }`;
  });
  const tail = `
for (const url of __served) {
  try {
    const response = await __fetch(url, { method: 'HEAD' });
    if (!response.ok) console.log('  OFFLINE ' + response.status + ' ' + url + ' (read here from the working copy; readers get an error)');
  } catch {} // no network: nothing to say
}
for (const [label, e] of __failed) console.log('  FAIL ' + label + '\\n       ' + String(e?.message ?? e).split('\\n')[0]);
console.log('  ' + (${body.length} - __failed.length) + '/${body.length} code cells ran');
process.exit(__failed.length ? 1 : 0);
`;
  const file = join(outDir, name.replace(/\.js$/, '.mjs'));
  writeFileSync(file, [...new Set(imports)].join('\n') + PRELUDE + body.join('\n') + tail);
  return { file, problems };
}

const wanted = process.argv.slice(2);
let bad = 0;
for (const name of readdirSync(join(root, 'notebooks')).filter((f) => f.endsWith('.js')).sort()) {
  if (wanted.length && !wanted.some((w) => name.includes(w))) continue;
  console.log(name);
  const { file, problems } = build(name, readFileSync(join(root, 'notebooks', name), 'utf8'));
  for (const p of problems) console.log('  PIN  ' + p);
  const run = spawnSync(process.execPath, [file], { cwd: root, encoding: 'utf8', timeout: 600_000 });
  // Cells print what they like; keep only this script's own lines.
  const lines = (run.stdout || '').split('\n').filter((l) => /^  (FAIL|OFFLINE|     |\d+\/|= cell)/.test(l));
  console.log(lines.join('\n') || `  did not finish: ${(run.stderr || run.error?.message || '').trim().split('\n').slice(0, 4).join('\n  ')}`);
  if (run.status !== 0 || problems.length) bad += 1;
}
process.exit(bad ? 1 : 0);

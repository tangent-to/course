// One-off: turn the compiled Observable exports in legacy/observable/ into
// tangent/note `.js` notebooks. Kept for provenance; the notebooks are the source.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PINS = {
  ds: `import ds from '@tangent.to/ds@0.18.0';`,
  aq: `import * as aq from 'arquero@8.0.3';`,
  Plot: `import * as Plot from '@observablehq/plot@0.6.19';`,
  d3: `import * as d3 from 'd3@7.9.0';`,
  _: `import _ from 'lodash-es@4.18.1';`,
};
const TARGETS = {
  1: ['07-ordination', 'Ordination'],
  2: ['04-statistics', 'Statistics'],
  3: ['08-outliers-imputation', 'Outliers and imputation'],
  4: ['06-clustering', 'Clustering'],
  5: ['09-machine-learning', 'Machine learning'],
  6: ['10-gam', 'Generalized additive models'],
  7: ['02-tables-and-apis', 'Tables and the three APIs'],
};

function markdown(raw) {
  return raw
    .replace(/\$\{tex\.block\s*`([\s\S]*?)`\}/g, (_, t) => `\n$$\n${t.trim()}\n$$\n`)
    .replace(/\$\{tex\s*`([\s\S]*?)`\}/g, (_, t) => `$${t.trim()}$`)
    .replace(/\{tex\\`([\s\S]*?)\\`\}/g, (_, t) => `$${t.trim()}$`) // a broken interpolation in ch. 2
    .replace(/\\`/g, '`')
    .replace(/^# \d+\. /m, '# ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function convert(file) {
  const src = readFileSync(file, 'utf8');
  const [body, define] = src.split(/\nexport default function define\(runtime\) \{/);
  const used = new Set([...define.matchAll(/main\.define\("cell[^"]*", \[([^\]]*)\]/g)]
    .flatMap((m) => m[1].split(',').map((s) => s.replace(/"/g, '').trim())));
  const cells = [];
  for (const chunk of body.split(/\n(?=const _\w+ = )/)) {
    let m;
    if ((m = chunk.match(/^const _\w+ = \(md(?:,tex)?\) => \{\nreturn \(\nmd`([\s\S]*)`\n\)\n\};?\s*$/))) {
      cells.push({ type: 'md', text: markdown(m[1]) });
    } else if ((m = chunk.match(/^const _\w+ = function viewof\$(\w+)\([^)]*\)\{return\(\n([\s\S]*)\n\)\};?\s*$/))) {
      const name = m[1];
      const text = m[2]
        .replace(/^Inputs\.select\(([^,]+), \{/, `ui.select("${name}", {\n  options: $1,`)
        .replace(/^Inputs\.range\(\[([^,]+), ([^\]]+)\], \{/, `ui.slider("${name}", {\n  min: $1,\n  max: $2,`);
      cells.push({ type: 'js', text });
    } else if ((m = chunk.match(/^const _\w+ = function\([^)]*\)\{return\(\n([\s\S]*)\n\)\};?\s*$/))) {
      cells.push({ type: 'js', text: m[1].replace(/^Inputs\.table\((\w+)\)$/, '$1') });
    } else if ((m = chunk.match(/^const _\w+ = function (\w+)\([^)]*\)\{return\(\n([\s\S]*)\n\)\};?\s*$/))) {
      cells.push({ type: 'js', text: `const ${m[1]} = ${m[2]};` });
    } else if ((m = chunk.match(/^const _\w+ = function ?(\w*)\([^)]*\)\n\{\n([\s\S]*)\n\}\n?;?\s*$/))) {
      // An Observable block cell: its value is what the block returns.
      const call = `(() => {\n${m[2]}\n})()`;
      cells.push({ type: 'js', text: m[1] ? `const ${m[1]} = ${call};` : call });
    } else if ((m = chunk.match(/^const _\w+ = (?:async )?\([^)]*\) => \{\n([\s\S]*)\n?\};?\s*$/))) {
      const text = m[1].replace(/\n?return \{[^}]*\};\s*$/, '').replace(/^return \(\n([\s\S]*)\n\)\s*$/, '$1').replace(/^Inputs\.table\((\w+)\)$/m, '$1').trim();
      if (/__variable/.test(text)) continue; // Observable's own plumbing for `Inputs`
      // Library loading is replaced by the pinned setup cell.
      const own = text.replace(/^const \w+ = await (?:import|require)\([^)]*\);?\n?/gm, '').trim();
      if (!own) continue; // empty cells
      cells.push({ type: 'js', text: own });
    } else if (chunk.trim()) {
      throw new Error(`${file}: unrecognized cell\n${chunk.slice(0, 200)}`);
    }
  }
  // Observable resolves cells by dependency, so helpers sat in an appendix at
  // the end. Here they move up beside the imports, and the heading goes.
  const isAppendix = (c) => c.type === 'md' && /^#+ Ap+r?endix$/i.test(c.text);
  const at = cells.findIndex(isAppendix);
  const kept = at < 0 ? cells : cells.slice(0, at);
  const helpers = at < 0 ? [] : cells.slice(at + 1);
  const code = cells.filter((c) => c.type === 'js').map((c) => c.text).join('\n');
  const needs = (k) => used.has(k) || new RegExp(`(^|[^\\w.$])${k === '_' ? '_' : k}\\.`, 'm').test(code);
  const imports = Object.keys(PINS).filter(needs).map((k) => PINS[k]).join('\n');
  kept.splice(1, 0, { type: 'js', text: imports }, ...helpers);
  return kept;
}

function serialize(title, id, cells) {
  const out = ['// ---', `// title: ${title}`, `// id: ${id}`, '// ---', ''];
  cells.forEach((c, i) => {
    if (c.type === 'md') {
      out.push('// %% [markdown]');
      for (const line of c.text.split('\n')) out.push(line === '' ? '//' : `// ${line}`);
    } else {
      out.push('// %% [javascript]', c.text);
    }
    if (i < cells.length - 1) out.push('');
  });
  return out.join('\n') + '\n';
}

const dir = join(root, 'legacy/observable');
for (const f of readdirSync(dir).filter((f) => /^\d-.*\.js$/.test(f)).sort()) {
  const [slug, title] = TARGETS[f[0]];
  const cells = convert(join(dir, f));
  writeFileSync(join(root, 'notebooks', `${slug}.js`), serialize(title, `course-${slug}`, cells));
  console.log(f, '->', `notebooks/${slug}.js`, `${cells.length} cells`);
}

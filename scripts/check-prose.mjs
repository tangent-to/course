// Check the prose of the notebooks against the mechanical rules of the
// Vercel writing guidelines (https://github.com/vercel-labs/writing-guidelines)
// that apply to a course. Judgment rules (voice, AI tells) still need a reader.
//
//   node scripts/check-prose.mjs            # all notebooks
//   node scripts/check-prose.mjs 04 07      # those whose name contains 04 or 07
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const WORDS = [
  [/\b(easy|easily|simple|simply|quick|quickly)\b/i, 'banned word'],
  [/\b(very|just|really)\b/i, 'filler word'],
  [/\b(significantly|many|often|typically|generally|usually|mostly|most)\b/i, 'weasel word: give the figure or the claim'],
];
const RULES = [
  [/—|–| - /, 'dash used as punctuation'],
  [/\.\.\./, 'three dots: use …'],
  [/\?\s*$|\?\s/, 'question in prose (rhetorical?)'],
  [/\b(Now that|With (this|that) (in place|done|complete)|As we (saw|have seen)|Having)\b/, 'summary-style transition'],
];
const strip = (s) => s.replace(/\bhow many\b/gi, 'howmany').replace(/`[^`]*`/g, '`…`').replace(/\$[^$]+\$/g, '$…$').replace(/\]\([^)]*\)/g, ']');
const sentences = (s) => s.split(/(?<=[.!?](?:\*\*)?)\s+(?=[A-Z“`*])/).filter((x) => /\w/.test(x));

let total = 0;
const wanted = process.argv.slice(2);
for (const name of readdirSync(join(root, 'notebooks')).filter((f) => f.endsWith('.js')).sort()) {
  if (wanted.length && !wanted.some((w) => name.includes(w))) continue;
  const lines = readFileSync(join(root, 'notebooks', name), 'utf8').split('\n');
  const found = [];
  let inMarkdown = false;
  let inMath = false;
  let folded = false;
  let code = 0;
  lines.forEach((raw, i) => {
    if (/^\/\/ %% \[/.test(raw)) {
      if (!inMarkdown && !folded && code > 25) found.push([i - code, `code cell of ${code} lines: split it or fold it`]);
      inMarkdown = /\[(markdown|md)\]/.test(raw);
      folded = /#collapse-cell/.test(raw);
      code = 0;
      return;
    }
    if (!inMarkdown) {
      if (raw.trim()) code += 1;
      if (raw.length > 80) found.push([i + 1, `code line of ${raw.length} columns`]);
      return;
    }
    const text = raw.replace(/^\/\/ ?/, '');
    if (text.trim() === '$$') { inMath = !inMath; return; }
    if (inMath || !text.trim() || /^\|/.test(text)) return; // formulas and tables are checked by eye
    const plain = strip(text);
    const heading = /^#+ (.*)$/.exec(text);
    if (heading) {
      const words = heading[1].replace(/`[^`]*`/g, '').replace(/[’']s\b/g, '').split(/\s+/).slice(1);
      if (words.some((w) => /^[A-Z][a-z]/.test(w) && !/^(JavaScript|PyTorch|Python|Bayesian|Observable|Conway|Tukey|Mahalanobis|Arquero|GLM|GAM|I)$/.test(w))) found.push([i + 1, 'heading not in sentence case']);
      if (heading[1].trim().split(/\s+/).length === 1 && heading[0].startsWith('##')) found.push([i + 1, 'one-word heading: say what the section holds']);
      return;
    }
    for (const [re, why] of [...RULES, ...WORDS]) {
      const m = re.exec(plain);
      if (m) found.push([i + 1, `${why}: “${m[0].trim()}”`]);
    }
    if (/"[^"]*"|(^|\s)'[^']*'/.test(plain)) found.push([i + 1, 'straight quotes in prose']);
    const bold = plain.match(/\*\*[^*]+\*\*/g) ?? [];
    if (bold.length > 1 && !/^([-*]|\d+\.) /.test(text)) found.push([i + 1, `${bold.length} bold spans in one paragraph`]);
    if (!/^([-*>]|\d+\.) /.test(text)) {
      const ss = sentences(plain);
      if (ss.length > 4) found.push([i + 1, `paragraph of ${ss.length} sentences`]);
      const long = ss.filter((x) => x.split(/\s+/).length > 30);
      if (long.length) found.push([i + 1, `${long.length} sentence(s) over 30 words`]);
    }
  });
  total += found.length;
  console.log(`${name}: ${found.length ? found.length + ' finding(s)' : '✓ pass'}`);
  if (process.env.QUIET !== '1') for (const [line, why] of found) console.log(`  notebooks/${name}:${line} - ${why}`);
}
process.exit(total ? 1 : 0);

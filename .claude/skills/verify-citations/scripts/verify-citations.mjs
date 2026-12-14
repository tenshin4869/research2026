#!/usr/bin/env node
// Verify that references exist, using public APIs (Crossref, arXiv, OpenAlex). No LLM judgement.
//   node verify-citations.mjs check <refs.bib|refs.md> [--json]
//   node verify-citations.mjs search "<query>" [--n 20] [--from 2020]
import { readFileSync } from 'node:fs';

const UA = { 'User-Agent': 'ai-harness-verify-citations/0.1' };
const norm = (s) => String(s || '').toLowerCase().replace(/[{}\$]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
function similarity(a, b) {
  const A = new Set(norm(a).split(' ')), B = new Set(norm(b).split(' '));
  if (!A.size || !B.size) return 0;
  let inter = 0; for (const w of A) if (B.has(w)) inter++;
  return inter / Math.max(A.size, B.size);
}
async function getJSON(url) { const r = await fetch(url, { headers: UA }); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.json(); }
async function getText(url) { const r = await fetch(url, { headers: UA }); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.text(); }

function parseRefs(text) {
  const refs = [];
  if (/@\w+\s*\{/.test(text)) {
    for (const m of text.matchAll(/@(\w+)\s*\{\s*([^,]+),([\s\S]*?)\n\}/g)) {
      const body = m[3];
      const f = (k) => { const x = body.match(new RegExp(`\b${k}\s*=\s*[{"]([\s\S]*?)[}"]\s*,?\s*\n`, 'i')); return x ? x[1].replace(/\s+/g, ' ').trim() : ''; };
      const arx = f('eprint') || ((f('journal') + ' ' + f('url')).match(/(\d{4}\.\d{4,5})/) || [])[1] || '';
      refs.push({ key: m[2].trim(), title: f('title'), doi: f('doi'), arxiv: arx, year: f('year') });
    }
  } else {
    text.split(/\r?\n/).forEach((line, i) => {
      const doi = (line.match(/10\.\d{4,9}\/[^\s)\]>,;]+/) || [])[0];
      const arxiv = (line.match(/arxiv[:./\s]*(?:abs\/)?(\d{4}\.\d{4,5})/i) || [])[1];
      const title = (line.match(/["“](.+?)["”]/) || [])[1] || '';
      if (doi || arxiv || title) refs.push({ key: `L${i + 1}`, title, doi, arxiv, year: '' });
    });
  }
  return refs;
}

async function verify(ref) {
  try {
    if (ref.doi) {
      const j = await getJSON(`https://api.crossref.org/works/${encodeURIComponent(ref.doi)}`);
      const t = (j.message.title || [])[0] || '';
      const sim = ref.title ? similarity(ref.title, t) : 1;
      return { ...ref, exists: true, source: 'crossref', found: t, titleMatch: sim >= 0.6, sim };
    }
    if (ref.arxiv) {
      const x = await getText(`http://export.arxiv.org/api/query?id_list=${ref.arxiv}`);
      const t = ((x.split('<entry>')[1] || '').match(/<title>([\s\S]*?)<\/title>/) || [])[1]?.replace(/\s+/g, ' ').trim() || '';
      const sim = ref.title ? similarity(ref.title, t) : 1;
      return { ...ref, exists: !!t, source: 'arxiv', found: t, titleMatch: !!t && sim >= 0.6, sim };
    }
    if (ref.title) {
      const j = await getJSON(`https://api.openalex.org/works?search=${encodeURIComponent(ref.title)}&per-page=3`);
      const best = (j.results || []).map((w) => ({ w, sim: similarity(ref.title, w.title) })).sort((a, b) => b.sim - a.sim)[0];
      return { ...ref, exists: !!best && best.sim >= 0.8, source: 'openalex', found: best ? `${best.w.title} (${best.w.publication_year}) ${best.w.doi || ''}` : '', titleMatch: !!best && best.sim >= 0.8, sim: best ? best.sim : 0 };
    }
    return { ...ref, exists: false, source: '-', found: '', titleMatch: false, sim: 0 };
  } catch (e) { return { ...ref, exists: false, source: 'error', found: String(e.message || e), titleMatch: false, sim: 0 }; }
}

const [cmd, arg, ...rest] = process.argv.slice(2);
const flag = (k, d) => { const i = rest.indexOf(`--${k}`); return i >= 0 ? (rest[i + 1] ?? true) : d; };

if (cmd === 'check' && arg) {
  const refs = parseRefs(readFileSync(arg, 'utf8'));
  const out = [];
  for (const r of refs) { out.push(await verify(r)); await new Promise((s) => setTimeout(s, 150)); }
  if (flag('json', false)) console.log(JSON.stringify(out, null, 2));
  else {
    console.log('| key | 実在 | タイトル一致 | 照合先 | 見つかった書誌 |\n|---|---|---|---|---|');
    for (const r of out) console.log(`| ${r.key} | ${r.exists ? 'OK' : 'NG'} | ${r.titleMatch ? 'OK' : 'NG'} (${r.sim.toFixed(2)}) | ${r.source} | ${String(r.found).replace(/\|/g, '/').slice(0, 120)} |`);
  }
  const bad = out.filter((r) => !r.exists || !r.titleMatch);
  console.error(`verify-citations: ${out.length - bad.length}/${out.length} OK`);
  process.exit(bad.length ? 1 : 0);
} else if (cmd === 'search' && arg) {
  const n = flag('n', 20), from = flag('from', null);
  const filter = from ? `&filter=from_publication_date:${from}-01-01` : '';
  const j = await getJSON(`https://api.openalex.org/works?search=${encodeURIComponent(arg)}&per-page=${n}${filter}`);
  for (const w of j.results || []) console.log(`- ${w.publication_year} | ${w.title} | cited ${w.cited_by_count} | ${w.doi || w.id}`);
} else {
  console.error('usage: check <refs.bib|refs.md> [--json] | search "<query>" [--n 20] [--from 2020]');
  process.exit(2);
}

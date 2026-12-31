// ETL: stare karty Markdown -> src/content/{works,persons} z frontmatterem.
// Uruchomienie: node scripts/etl.mjs  (źródło: grecja/, rzym/, karty-filozofow/, dodatek-karty/, filozofowie.md, chronologia.md, zrodla/*.csv)
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const yq = (v) => JSON.stringify(String(v ?? ''));
const slugify = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/ą/g, 'a').replace(/ć/g, 'c').replace(/ę/g, 'e').replace(/ł/g, 'l').replace(/ń/g, 'n').replace(/ó/g, 'o').replace(/ś/g, 's').replace(/ź|ż/g, 'z')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// --- chronologia: slug -> rok przybliżony ---
const yearBySlug = {};
for (const line of read('chronologia.md').split('\n')) {
  const m = line.match(/^\| ([^|]+) \| \[[^\]]+\]\((?:[^)]*\/)?([a-z0-9-]+)\.md\)/);
  if (!m) continue;
  const num = m[1].match(/(\d+)/);
  if (num) yearBySlug[m[2]] = m[1].includes('p.n.e.') ? -Number(num[1]) : Number(num[1]);
}
function romanToInt(r) {
  const map = { I: 1, V: 5, X: 10, L: 50 }; let total = 0;
  for (let i = r.length - 1; i >= 0; i--) {
    const v = map[r[i]] || 0;
    total += (i < r.length - 1 && v < map[r[i + 1]]) ? -v : v;
  }
  return total;
}
function yearFromLabel(label) {
  const s = String(label);
  const num = s.match(/(\d{1,4})/);
  if (num) return /p\.n\.e/.test(s) ? -Number(num[1]) : Number(num[1]);
  const cen = s.match(/\b([IVXL]+)\s*(?:[-–—]\s*([IVXL]+)\s*)?w\.?\s*(p\.n\.e\.?|n\.e\.?)/i);
  if (cen) {
    const c = romanToInt(cen[1].toUpperCase());
    const mid = (c - 1) * 100 + 50;
    return /p\.n\.e/i.test(cen[3]) ? -mid : mid;
  }
  return null;
}

// --- CSV: editions + polish editions ---
function parseCsv(text) {
  const lines = text.trim().split('\n'); const head = lines[0].split(',');
  return lines.slice(1).filter(Boolean).map((l) => {
    const cells = []; let cur = '', q = false;
    for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { cells.push(cur); cur = ''; } else cur += ch; }
    cells.push(cur); const o = {}; head.forEach((h, i) => o[h] = cells[i] ?? ''); return o;
  });
}
const editionsBySlug = {};
if (existsSync(join(ROOT, 'zrodla/zrodla.csv')))
  for (const r of parseCsv(read('zrodla/zrodla.csv')))
    if (r.strona_wydania) editionsBySlug[r.dzielo && r.slug ? r.slug : r.dzielo] = r;
// zrodla.csv z wcześniejszego kroku nie ma sluga — mapowanie po tytule polskim budujemy niżej z kart.
const polishBySlug = {};
if (existsSync(join(ROOT, 'zrodla/polskie-wydania.csv')))
  for (const r of parseCsv(read('zrodla/polskie-wydania.csv')))
    if (r.przykladowe_wydanie_bn) polishBySlug[r.slug] = r;

// --- filozofowie -> persons ---
const philText = read('filozofowie.md');
const persons = [];
let culture = null;
const alias = {}; // znormalizowane nazwisko -> slug osoby
function regAlias(name, slug) { alias[slugify(name)] = slug; }
for (const line of philText.split('\n')) {
  if (line === '## Grecja') culture = 'grecja';
  else if (line === '## Rzym') culture = 'rzym';
}
let cur = null;
for (const chunk of philText.split(/^### /m).slice(1)) {
  const nl = chunk.indexOf('\n'); const name = chunk.slice(0, nl).trim();
  const body = chunk.slice(nl);
  const get = (k) => (body.match(new RegExp(`- \\*\\*${k}:\\*\\* ([^\\n]+)`)) || [])[1]?.trim().replace(/\[[^\]]+\]\([^)]+\)/g, (m) => m.slice(1, m.indexOf(']'))) ?? '';
  const bio = (body.match(/\*\*Bio:\*\* ([\s\S]+)$/m) || [])[1]?.trim() ?? '';
  const secStart = philText.lastIndexOf('## Grecja', philText.indexOf(`### ${name}`));
  const secRzym = philText.lastIndexOf('## Rzym', philText.indexOf(`### ${name}`));
  const cult = secRzym > secStart ? 'rzym' : 'grecja';
  const slug = slugify(name);
  const certainty = /tradyc|anegdot|przypisuje|legenda|niepewn|kwestion/i.test(bio) ? 'tradycja' : 'zrodlowa';
  persons.push({ slug, name, years: get('Lata życia'), culture: cult, school: get('Szkoła / nurt'), bioCertainty: certainty, mainWorks: get('Główne dzieła'), bio });
  regAlias(name, slug);
  const parts = name.split(' ');
  regAlias(parts[parts.length - 1], slug); // samo nazwisko / ostatni człon
}
const MANUAL_ALIAS = {
  'marek-tulliusz-cyceron': 'marek-tulliusz-cyceron', 'lucjusz-anneusz-seneka': 'lucjusz-anneusz-seneka-mlodszy',
  'tytus-lukrecjusz-karus': 'lukrecjusz-karus', 'lucjusz-apulejusz-z-madauros': 'apulejusz-z-madauros',
  'gajusz-musonius-rufus': 'gajusz-musonius-rufus', 'aureliusz-augustyn-z-hippony': 'augustyn-z-hippony',
  'marek-aureliusz-antoninus': 'marek-aureliusz-antoninus', 'epiktet-z-hierapolis': 'epiktet-z-hierapolis',
};
function authorSlug(authorName) {
  const base = slugify(authorName.replace(/\(.*?\)/g, '').trim());
  if (MANUAL_ALIAS[base]) return MANUAL_ALIAS[base];
  if (alias[base]) return alias[base];
  const last = base.split('-').pop();
  // dopasowanie po nazwisku tylko gdy jest jednoznaczne
  const hits = persons.filter(p => slugify(p.name).endsWith(last));
  return hits.length === 1 ? hits[0].slug : null;
}

// --- karty dzieł ---
function parseCard(text) {
  const meta = {}; const sections = {}; let curSec = null;
  for (const line of text.split('\n')) {
    const mh = line.match(/^- \*\*(.+?):\*\* (.*)$/);
    if (mh && !curSec) { meta[mh[1]] = mh[2].trim(); continue; }
    const sh = line.match(/^## (.+)$/);
    if (sh) { curSec = sh[1].trim(); sections[curSec] = []; continue; }
    if (curSec) sections[curSec].push(line);
  }
  for (const k in sections) sections[k] = sections[k].join('\n').trim();
  return { meta, sections };
}
const editionByTitle = {}; const editionByTitleAuthor = {};
const baseAuthor = (s) => String(s || '').replace(/\(.*?\)/g, '').trim().toLowerCase();
if (existsSync(join(ROOT, 'zrodla/zrodla.csv')))
  for (const r of parseCsv(read('zrodla/zrodla.csv'))) {
    editionByTitle[r.dzielo] = r;
    editionByTitleAuthor[`${r.dzielo}|${baseAuthor(r.autor)}`] = r;
  }

const SOURCES = [
  { dir: 'grecja', type: 'kanon', skip: ['dodatek.md'] },
  { dir: 'rzym', type: 'kanon', skip: ['dodatek.md'] },
  { dir: 'karty-filozofow', type: 'filozof', skip: [] },
  { dir: 'dodatek-karty', type: 'dodatek', skip: [] },
];
const works = []; const report = { bnMissing: [], localPdf: [], disclaimerCards: 0, noYear: [], unmatchedAuthors: [] };
mkdirSync(join(ROOT, 'src/content/works'), { recursive: true });
mkdirSync(join(ROOT, 'src/content/persons'), { recursive: true });

for (const src of SOURCES) {
  for (const file of readdirSync(join(ROOT, src.dir)).filter(f => f.endsWith('.md') && !src.skip.includes(f))) {
    const slug = basename(file, '.md');
    const { meta, sections } = parseCard(read(`${src.dir}/${file}`));
    const authorName = (meta['Autor'] || '').replace(/\s*\(.*\)\s*$/, '').trim();
    const aSlug = authorSlug(authorName);
    if (!aSlug && authorName) report.unmatchedAuthors.push(`${slug}: ${authorName}`);
    const yearApprox = yearBySlug[slug] ?? yearFromLabel(meta['Data powstania'] || '');
    if (yearApprox == null) report.noYear.push(slug);
    const datingCertainty = /spor/i.test(meta['Zachowanie tekstu'] || '') ? 'sporowa' : 'przybliżona';
    const h1early = read(`${src.dir}/${file}`).match(/^# (.+)$/m);
    const titleKey = h1early ? h1early[1].trim() : '';
    const er = src.type === 'kanon'
      ? (editionByTitleAuthor[`${titleKey}|${baseAuthor(authorName)}`] ?? editionByTitle[titleKey])
      : undefined;
    const editions = er && er.strona_wydania ? [{
      archiveId: (er.strona_wydania.match(/details\/([^/]+)/) || [])[1] || '',
      title: er.wydanie_archive_org || '', year: Number(er.rok_wydania) || null,
      detailsUrl: er.strona_wydania, pdfUrl: er.pdf_url, pdfMb: Number(er.pdf_mb) || null,
      basis: 'domena publiczna (wydanie do 1929)',
    }] : [];
    const bn = polishBySlug[slug];
    const polishEditions = bn ? [{ title: bn.przykladowe_wydanie_bn, publisher: bn.wydawca, year: Number(bn.rok) || null, bnRecord: bn.bn_record || '' }] : [];
    if (src.type === 'kanon' && !bn) report.bnMissing.push(slug);
    let downloaded = null;
    const dz = sections['Z pobranego wydania'] || '';
    if (dz) {
      report.localPdf.push(slug);
      const m = dz.match(/\*\*(.+?)\*\* \((\d{4})\), (\d+) stron/);
      const op = dz.match(/\*\*Otwarcie dzieła \(parafraza\):\*\* (.+)/);
      downloaded = { title: m?.[1] ?? '', year: m ? Number(m[2]) : null, pages: m ? Number(m[3]) : null, openingNote: op?.[1]?.trim() ?? '' };
    }
    if (/bez weryfikacji wydaniowej/.test(sections['Wydania i przekłady'] || '')) report.disclaimerCards++;
    const w = {
      slug, title: meta['Tytuł'] || sections['Treść']?.split('\n')[0] || slug,
      originalTitle: meta['Tytuł oryginalny'] || '', culture: meta['Kultura'] === 'Rzym' ? 'rzym' : 'grecja',
      genre: meta['Gatunek'] || '', yearLabel: meta['Data powstania'] || '', yearApprox,
      datingCertainty, preservation: meta['Zachowanie tekstu'] || '', type: src.type,
      authorName, authorSlug: aSlug, editions, polishEditions, downloaded,
    };
    // tytuł z nagłówka H1, gdy meta go nie ma
    const h1 = read(`${src.dir}/${file}`).match(/^# (.+)$/m);
    if (h1) w.title = h1[1].trim();
    works.push(w);
    const fm = [
      `title: ${yq(w.title)}`, `originalTitle: ${yq(w.originalTitle)}`, `culture: ${yq(w.culture)}`,
      `genre: ${yq(w.genre)}`, `yearLabel: ${yq(w.yearLabel)}`, `yearApprox: ${w.yearApprox ?? 'null'}`,
      `datingCertainty: ${yq(w.datingCertainty)}`, `preservation: ${yq(w.preservation)}`, `type: ${yq(w.type)}`,
      `authorName: ${yq(w.authorName)}`, `authorSlug: ${w.authorSlug ? yq(w.authorSlug) : 'null'}`,
      `editions: ${JSON.stringify(w.editions)}`, `polishEditions: ${JSON.stringify(w.polishEditions)}`,
      `downloaded: ${w.downloaded ? JSON.stringify(w.downloaded) : 'null'}`,
    ];
    const bodyParts = [];
    for (const h of ['Treść', 'Kontekst historyczny', 'Dlaczego ważne'])
      if (sections[h]) bodyParts.push(`## ${h}\n\n${sections[h]}`);
    writeFileSync(join(ROOT, `src/content/works/${slug}.md`), `---\n${fm.join('\n')}\n---\n\n${bodyParts.join('\n\n')}\n`);
  }
}
for (const p of persons) {
  const fm = [`name: ${yq(p.name)}`, `years: ${yq(p.years)}`, `culture: ${yq(p.culture)}`, `school: ${yq(p.school)}`, `bioCertainty: ${yq(p.bioCertainty)}`, `mainWorks: ${yq(p.mainWorks)}`];
  writeFileSync(join(ROOT, `src/content/persons/${p.slug}.md`), `---\n${fm.join('\n')}\n---\n\n${p.bio}\n`);
}
const relCount = works.filter(w => w.authorSlug).length;
const rep = `# Raport ETL (${new Date().toISOString().slice(0, 10)})\n\n` +
  `- Dzieł wyekstrahowanych: ${works.length} (kanon: ${works.filter(w => w.type === 'kanon').length}, filozof: ${works.filter(w => w.type === 'filozof').length}, dodatek: ${works.filter(w => w.type === 'dodatek').length})\n` +
  `- Osób (filozofów): ${persons.length}\n- Powiązanych dzieł z osobą: ${relCount}\n` +
  `- Kart kanonu bez polskiego wydania BN: ${report.bnMissing.length} (${report.bnMissing.join(', ')})\n` +
  `- Kart z sekcją pobranego wydania (lokalne PDF-y poza repo): ${report.localPdf.length} (${report.localPdf.join(', ')})\n` +
  `- Kart ze starym disclaimerem „bez weryfikacji wydaniowej”: ${report.disclaimerCards} (w nowej treści disclaimer usunięty; brak BN pokazują szablony)\n` +
  `- Dzieł bez roku przybliżonego: ${report.noYear.length} (${report.noYear.join(', ')})\n` +
  `- Autorów dzieł spoza rejestru osób: ${report.unmatchedAuthors.length}\n`;
mkdirSync(join(ROOT, 'docs'), { recursive: true });
writeFileSync(join(ROOT, 'docs/raport-etl.md'), rep);
console.log(rep);

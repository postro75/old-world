// Buduje data/oldworld.sqlite z src/content (frontmatter) wg db/schema.sql.
// Uruchomienie: node scripts/build-db.mjs   (wymaga Node >= 22.5, node:sqlite)
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync } from 'node:fs';
import { join, basename } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
mkdirSync(join(ROOT, 'data'), { recursive: true });
const dbPath = join(ROOT, 'data/oldworld.sqlite');
rmSync(dbPath, { force: true });

function parseFrontmatter(path) {
  const text = readFileSync(path, 'utf8');
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  if (!m) throw new Error(`Brak frontmatteru: ${path}`);
  const data = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([A-Za-z]+): (.+)$/);
    if (kv) data[kv[1]] = JSON.parse(kv[2]);
  }
  return data;
}

const db = new DatabaseSync(dbPath);
db.exec(readFileSync(join(ROOT, 'db/schema.sql'), 'utf8'));

const persons = readdirSync(join(ROOT, 'src/content/persons')).filter(f => f.endsWith('.md'));
const works = readdirSync(join(ROOT, 'src/content/works')).filter(f => f.endsWith('.md'));

const insP = db.prepare('INSERT INTO persons VALUES (?,?,?,?,?,?,?)');
for (const f of persons) {
  const d = parseFrontmatter(join(ROOT, 'src/content/persons', f));
  insP.run(basename(f, '.md'), d.name, d.years, d.culture, d.school, d.bioCertainty, d.mainWorks);
}
const insW = db.prepare('INSERT INTO works VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)');
const insE = db.prepare('INSERT INTO editions(work_slug,archive_id,title,year,details_url,pdf_url,pdf_mb,basis) VALUES (?,?,?,?,?,?,?,?)');
const insPL = db.prepare('INSERT INTO polish_editions(work_slug,title,publisher,year,bn_record) VALUES (?,?,?,?,?)');
for (const f of works) {
  const slug = basename(f, '.md');
  const d = parseFrontmatter(join(ROOT, 'src/content/works', f));
  insW.run(slug, d.title, d.originalTitle, d.culture, d.genre, d.yearLabel, d.yearApprox, d.datingCertainty,
    d.preservation, d.type, d.authorName, d.authorSlug, d.downloaded?.openingNote ?? null);
  for (const e of d.editions) insE.run(slug, e.archiveId, e.title, e.year, e.detailsUrl, e.pdfUrl, e.pdfMb, e.basis);
  for (const p of d.polishEditions) insPL.run(slug, p.title, p.publisher, p.year, p.bnRecord);
}
const counts = {};
for (const t of ['persons', 'works', 'editions', 'polish_editions'])
  counts[t] = db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n;
db.close();
writeFileSync(join(ROOT, 'data/oldworld.counts.json'), JSON.stringify(counts, null, 2));
console.log('SQLite zbudowana:', counts, '->', dbPath);

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const readmePath = 'README.md';
const readme = readFileSync(readmePath, 'utf8');
const startMarker = '<!-- readme-stats:start -->';
const endMarker = '<!-- readme-stats:end -->';
const start = readme.indexOf(startMarker);
const end = readme.indexOf(endMarker);
if (start < 0 || end < start || readme.indexOf(startMarker, start + 1) !== -1 ||
    readme.indexOf(endMarker, end + 1) !== -1) {
  throw new Error('Expected one statistics block in README.md');
}

const { name } = JSON.parse(readFileSync('package.json', 'utf8')) as { name: string };
const packagePath = encodeURIComponent(name);
const day = 86_400_000;
const dateOnly = (time: number) => new Date(time).toISOString().slice(0, 10);

interface Downloads {
  package: string;
  start: string;
  end: string;
  downloads: number;
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`${url} returned HTTP ${String(response.status)}`);
  return await response.json() as T;
}

const metadata = await getJson<{ time: { created: string } }>(`https://registry.npmjs.org/${packagePath}`);
const published = Date.parse(dateOnly(Date.parse(metadata.time.created)));
const npmApi = `https://api.npmjs.org/downloads/point`;
const recent = await getJson<Downloads>(`${npmApi}/last-month/${packagePath}`);
const lastDay = Date.parse(recent.end);
if (!Number.isFinite(lastDay) || lastDay < published) {
  throw new Error('npm returned an invalid reporting period');
}

function checkCount(result: Downloads) {
  if (result.package !== name || !Number.isSafeInteger(result.downloads) || result.downloads < 0) {
    throw new Error('npm returned an invalid download count');
  }
  return result.downloads;
}

let total = 0;
for (let from = published; from <= lastDay; from += 365 * day) {
  const first = dateOnly(from);
  const last = dateOnly(Math.min(from + 364 * day, lastDay));
  const result = await getJson<Downloads>(`${npmApi}/${first}:${last}/${packagePath}`);
  if (result.start !== first || result.end !== last) {
    throw new Error(`npm returned an incomplete reporting period for ${first} to ${last}`);
  }
  total += checkCount(result);
}

const counts = JSON.parse(execFileSync('cloc', ['--json', 'src'], { encoding: 'utf8' })) as Record<string, { code: number }>;
const linesOfCode = counts.SUM?.code;
const languages = Object.entries(counts)
  .filter(([language, count]) => language !== 'SUM' && count.code > 0)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([language]) => language);
if (linesOfCode === undefined || !Number.isSafeInteger(linesOfCode) || languages.length === 0) {
  throw new Error('cloc returned no source statistics');
}

const format = new Intl.NumberFormat('en-US');
const stats = [
  '',
  '| Metric | Count |',
  '| --- | ---: |',
  `| [npm downloads since first publication](https://www.npmjs.com/package/${name}) | ${format.format(total)} |`,
  `| npm downloads in the last 30 days | ${format.format(checkCount(recent))} |`,
  `| Lines of code in \`src/\` | ${format.format(linesOfCode)} |`,
  `| Languages in \`src/\` | ${format.format(languages.length)} (${languages.join(', ')}) |`,
  '',
  'npm figures include all published versions. Code counts exclude blank lines and comments.',
  '',
].join('\n');
const updated = readme.slice(0, start + startMarker.length) + '\n' + stats + readme.slice(end);
if (updated !== readme) writeFileSync(readmePath, updated);

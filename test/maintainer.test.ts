// The reporting profiles. --profile ci, the default, keeps the reports of 0.2.1: test/golden.test.ts compares them
// byte for byte with and without it. --profile maintainer writes the Markdown report of src/maintainer.ts from the
// same audit, with the same exit code, and refuses the formats that it does not write.

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import * as api from '../src/index.ts';
import { HELP, main } from '../src/main.ts';
import { maintainerReport } from '../src/maintainer.ts';
import { auditInputsWithDetails } from '../src/report.ts';
import { EXAMPLE, example } from './example.ts';
import { zip } from './zip.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const ORACLE = 'test/data/oracle-extension';
const DARK = `${ORACLE}/themes/dark.json`;
const FIXTURES = 'test/data/golden/fixtures';
const EXCEPTIONS = `${FIXTURES}/exceptions.json`;
const PRECISION = `${FIXTURES}/precision.json`;
const MAINTAINER = ['--profile', 'maintainer'];

async function run(args: readonly string[], cwd = ROOT) {
  let out = '';
  let err = '';
  const code = await main(args, { out: (text) => { out += text; }, err: (text) => { err += text; } }, cwd);
  return { code, out, err };
}

/** Inputs and options of every kind: modes, configurations, exit codes 0, 1 and 2, several inputs, fatal errors. */
const CASES: readonly (readonly string[])[] = [
  [DARK], [DARK, '--strict'], [ORACLE], [ORACLE, '--strict'],
  ['--config', EXCEPTIONS, ORACLE], ['--config', EXCEPTIONS, ORACLE, '--strict'], [`--config=${PRECISION}`, ORACLE],
  [`${FIXTURES}/variety`, '--strict'], [`${FIXTURES}/extension`],
  [`${ORACLE}/themes/hc-dark.json`, 'test/data/365/themes/365-01-hc-dark-theme.json'],
  ['missing'], ['--config', 'missing.json', ORACLE], ['--config', `${FIXTURES}/invalid-config.json`, ORACLE],
];

test('the ci profile is the default: given before or after the inputs, in either form, it changes nothing', async () => {
  for (const args of [...CASES, [ORACLE, '--json'], [ORACLE, '--format', 'markdown', '--strict'], ['--json', '--config', EXCEPTIONS, ORACLE]]) {
    const implicit = await run(args);
    for (const explicit of [['--profile', 'ci', ...args], [...args, '--profile=ci'], ['--profile=ci', ...args, '--profile', 'ci']]) {
      assert.deepEqual(await run(explicit), implicit, explicit.join(' '));
    }
  }
});

test('the maintainer profile writes Markdown by default, and accepts --format markdown', async () => {
  const report = await run([DARK, ...MAINTAINER]);
  assert.equal(report.code, 1);
  assert.equal(report.err, '');
  assert.ok(report.out.startsWith('# Accessibility review: Oracle Dark\n'));
  for (const args of [[DARK, '--profile=maintainer'], [...MAINTAINER, '--format', 'markdown', DARK], [DARK, '--format=markdown', '--profile', 'maintainer'], [...MAINTAINER, DARK, ...MAINTAINER]]) {
    assert.deepEqual(await run(args), report, args.join(' '));
  }
  assert.notEqual(report.out, (await run([DARK, '--format', 'markdown'])).out);
});

test('the maintainer profile refuses the other formats, and says how to get the standard JSON report', async () => {
  const cases: [string[], string][] = [
    [[...MAINTAINER, '--json'], 'json'], [['--json', ...MAINTAINER], 'json'], [[...MAINTAINER, '--format', 'json'], 'json'],
    [['--format=json', '--profile=maintainer'], 'json'], [[...MAINTAINER, '--format', 'text'], 'text'], [['--format=text', ...MAINTAINER], 'text'],
  ];
  for (const [args, format] of cases) {
    const message = `The maintainer profile writes Markdown only, not ${format}. Use the ci profile, the default, for the text report or for the standard JSON report: --format json (or --json) without --profile maintainer`;
    assert.deepEqual(await run([...args, DARK]), { code: 2, out: '', err: `${message}\n\n${HELP}` }, args.join(' '));
  }
});

test('an unknown, missing or contradictory profile is a usage error, with exit code 2', async () => {
  const cases: [string[], string][] = [
    [['--profile', 'expert', DARK], 'Unknown profile: expert (ci or maintainer)'],
    [['--profile=CI', DARK], 'Unknown profile: CI (ci or maintainer)'],
    [['--profile=', DARK], '--profile needs ci or maintainer'],
    [[DARK, '--profile'], '--profile needs ci or maintainer'],
    [['--profile', '--strict', DARK], '--profile needs ci or maintainer'],
    [['--profile', 'ci', '--profile=maintainer', DARK], 'Conflicting profiles: ci and maintainer'],
    [[...MAINTAINER, '--json', '--format', 'markdown', DARK], 'Conflicting report formats: json and markdown'],
    [[...MAINTAINER, '--colors', DARK], 'Unknown option: --colors'],
  ];
  for (const [args, message] of cases) assert.deepEqual(await run(args), { code: 2, out: '', err: `${message}\n\n${HELP}` }, args.join(' '));
  assert.deepEqual(await run(['--profile', 'expert', '--help']), { code: 0, out: HELP, err: '' });
  assert.deepEqual(await run(MAINTAINER), { code: 2, out: '', err: HELP });
  assert.match(HELP, /\n {2}--profile <ci\|maintainer>\n {17}Choose the report profile \(ci by default\)/);
});

test('both profiles give the same exit code, and the same errors, for every input, mode and configuration', async () => {
  for (const args of CASES) {
    const ci = await run(args);
    const maintainer = await run([...args, ...MAINTAINER]);
    assert.equal(maintainer.code, ci.code, args.join(' '));
    if (ci.out === '') assert.deepEqual(maintainer, ci, args.join(' '));
    else assert.equal(maintainer.err, ci.err, args.join(' '));
  }
});

test('the maintainer report is deterministic', async () => {
  for (const args of [[ORACLE, ...MAINTAINER], ['--config', EXCEPTIONS, ORACLE, '--strict', ...MAINTAINER]]) {
    assert.equal((await run(args)).out, (await run(args)).out);
  }
});

/** The lines of a part of the report, from its heading to the next one of the same level or above. */
function part(markdown: string, heading: string): string {
  const level = /^#+/.exec(heading)?.[0].length ?? 0;
  const lines = markdown.split('\n');
  const start = lines.indexOf(heading);
  assert.ok(start >= 0, `no ${heading}`);
  const end = lines.findIndex((line, i) => i > start && (/^#+(?= )/.exec(line)?.[0].length ?? 9) <= level);
  return lines.slice(start + 1, end < 0 ? undefined : end).join('\n');
}

const SECTIONS = ['At a glance', 'What already works well', 'Contrast opportunities', 'Color distinction observations', 'Additional observations'];
const COMMON = ['Understanding the findings', 'Methodology and limitations', 'Technical audit result', 'Reproducing this review'];

test('one theme has one level of parts, in the order of reading, with the technical result near the end', async () => {
  const { out } = await run([DARK, ...MAINTAINER]);
  assert.deepEqual(out.split('\n').filter((line) => /^##? /.test(line)), ['# Accessibility review: Oracle Dark', ...[...SECTIONS, ...COMMON].map((title) => `## ${title}`)]);
  assert.match(out, /\nIt is not a certification|It is not a certification, it does not judge the design, and it asks for no change\.\n/);
  // The status of the engine is in the technical part only, and is the one of the ci profile
  assert.equal(out.split('FAIL').length, 2);
  const technical = part(out, '## Technical audit result');
  const { report } = await auditInputsWithDetails([DARK], { version: 'test', cwd: ROOT });
  assert.match(technical, /\n- \*\*Status:\*\* FAIL, exit code 1, the same for every profile\.\n- \*\*Themes:\*\* 1, 1 with failures, 0 that cannot be read\.\n/);
  assert.ok(technical.includes(`\n- **Failures:** ${String(report.summary.failures)}: ${String(report.themes[0]?.summary?.failed)} failed checks, ${String(report.themes[0]?.summary?.confused)} pair–vision results under the minimum.`));
});

test('several themes have a table with their own numbers and links, then each its parts, and the method once', async () => {
  const { out } = await run([ORACLE, `${ORACLE}/themes/dark.json`, ...MAINTAINER]);
  const titles = ['Oracle Light (light)', 'Oracle Dark (dark)', 'Oracle High Contrast Dark (high contrast dark)', 'Oracle High Contrast Light (high contrast light)', 'Oracle Dark (dark)'];
  assert.deepEqual(out.split('\n').filter((line) => line.startsWith('## ')), [...titles.map((title, i) => `## ${String(i + 1)}. ${title}`), ...COMMON.map((title) => `## ${title}`)]);
  for (const title of SECTIONS) assert.equal(out.split(`\n### ${title}\n`).length - 1, 5, title);
  for (const i of [1, 2, 3, 4, 5]) assert.ok(out.includes(`](#theme-${String(i)})`) && out.split(`<a id="theme-${String(i)}"></a>`).length === 2, String(i));
  for (const id of ['understanding', 'methodology', 'technical', 'reproducing']) assert.ok(out.includes(`](#${id})`) && out.split(`<a id="${id}"></a>`).length === 2, id);
  // Two themes with one name keep their own files and numbers
  const rows = out.split('\n').filter((line) => /^\| \d \|/.test(line));
  assert.match(rows[1] ?? '', /^\| 2 \| \[Oracle Dark\]\(#theme-2\) \| dark \| `themes\/dark\.json` \| 16 of 248 \| 21 of 37 \|$/);
  assert.match(rows[4] ?? '', /^\| 5 \| \[Oracle Dark\]\(#theme-5\) \| dark \| `dark\.json` \| 16 of 248 \| 21 of 37 \|$/);
  const strict = await run([ORACLE, '--strict', ...MAINTAINER]);
  assert.ok(strict.out.includes('| dark | `themes/dark.json` | 3 of 15 | 0 of 0 |'), 'nothing measured is not zero below');
});

test('the identification gives the extension, the configuration and what was audited, without the folders of the computer', async () => {
  const folder = (await run([ORACLE, ...MAINTAINER])).out;
  assert.ok(folder.startsWith('# Accessibility review: `vscode-theme-audit.vscode-theme-audit-oracle 0.0.0`\n'));
  assert.match(folder, /\n- \*\*Audited:\*\* the extension folder `oracle-extension`\.\n- \*\*With:\*\* vscode-theme-audit `[^`]+` and the colors of VS Code `1\.147\.0`, in general mode, without configuration\.\n/);
  assert.match((await run([DARK, '--strict', '--config', PRECISION, ...MAINTAINER])).out, /, in strict mode, with the configuration `precision\.json`\.\n/);
  assert.match((await run([`${FIXTURES}/extension`, ...MAINTAINER])).out, /, in general mode, with the configuration `\.vscode-theme-audit\.json` of the extension\.\n/);
  const temp = mkdtempSync(join(tmpdir(), 'vscode-theme-audit-maintainer-'));
  try {
    const manifest = { name: 'n', publisher: 'p', version: '1.0.0', contributes: { themes: ['ok', 'missing', 'loop', 'syntax'].map((name) => ({ label: name, uiTheme: 'vs-dark', path: `./themes/${name}.json` })) } };
    const vsix = zip({
      'extension/package.json': JSON.stringify(manifest), 'extension/themes/ok.json': '{ "colors": { "editor.background": "#1E1E2E", "button.background": "blue" } }',
      'extension/themes/missing.json': '{ "include": "./none.json" }', 'extension/themes/loop.json': '{ "include": "./loop.json" }', 'extension/themes/syntax.json': '{',
    });
    writeFileSync(join(temp, 'a theme.vsix'), vsix);
    mkdirSync(join(temp, 'work'));
    // From another folder, the paths of the report start with ../ : this one gives the names that a maintainer knows
    const { out, code } = await run([join(temp, 'a theme.vsix'), ...MAINTAINER], join(temp, 'work'));
    assert.equal(code, 2);
    for (const hidden of [temp, tmpdir(), 'vscode-theme-audit-', '../', homedir()]) assert.ok(!out.replaceAll('https://github.com/mickaellherminez/vscode-theme-audit', '').replaceAll('npx vscode-theme-audit@', '').includes(hidden), hidden);
    assert.ok(out.includes('| `themes/ok.json` |'));
    assert.match(out, /\n {2}- missing: themes&#47;none&#46;json&#58; cannot be read &#40;ENOENT/);
    assert.match(out, /\n {2}- loop: includes itself &#40;themes&#47;loop&#46;json/);
    const sha256 = createHash('sha256').update(vsix).digest('hex');
    assert.ok(out.includes(`\n- \`a theme.vsix\`: SHA-256 \`${sha256}\`, of the whole \`.vsix\` file.\n`));
    assert.ok(out.includes(" 'path/to/a theme.vsix' --profile maintainer > review.md\n"));
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test('the commands to get the review again are accepted, and give it', async () => {
  for (const args of [[ORACLE], [DARK, '--strict'], [ORACLE, '--config', EXCEPTIONS, '--strict'], [`${FIXTURES}/extension`]]) {
    const first = (await run([...args, ...MAINTAINER])).out;
    const commands = part(first, '## Reproducing this review').split('\n').filter((line) => line.startsWith('npx '));
    assert.equal(commands.length, 2);
    for (const [i, command] of commands.entries()) {
      const words = command.split(/ {2}# /)[0]?.split(' > ')[0]?.split(' ').slice(2) ?? [];
      // Each name is in the folder where the test put it
      const real = words.map((word) => (word.startsWith('path/to/') ? args.find((arg) => arg.endsWith(word.slice('path/to/'.length))) ?? '?' : word));
      const again = await run(real);
      assert.equal(again.err, '', command);
      if (i === 0) assert.equal(again.out, first);
      else assert.equal(again.out, (await run([...args, '--json'])).out);
    }
  }
  const { report, details } = await auditInputsWithDetails([DARK], { version: 'test', cwd: ROOT });
  details.inputs = [{ kind: 'open-vsx', name: 'open-vsx:someone.theme@1.2.3', sha256: 'abc' }, { kind: 'vsix', name: "it's `quoted`.vsix", sha256: 'def' }];
  const unsafe = part(maintainerReport(report, details), '## Reproducing this review');
  assert.ok(!unsafe.includes('```'), 'a name that cannot be written in a command gives no command');
  details.inputs = details.inputs.slice(0, 1);
  const openVsx = part(maintainerReport(report, details), '## Reproducing this review');
  assert.match(openVsx, /\nnpx vscode-theme-audit@test open-vsx:someone\.theme@1\.2\.3 --profile maintainer > review\.md\n/);
  assert.ok(!openVsx.includes('path/to'));
});

test('a theme that cannot be read says so, and nothing else about its colors', async () => {
  const { out, code } = await run([`${FIXTURES}/extension`, ...MAINTAINER]);
  assert.equal(code, 2);
  assert.match(out, /\n\| 2 \| \[Golden Broken\]\(#theme-2\) \| light \| `themes\/broken\.json` \| cannot be read \| cannot be read \|\n/);
  assert.match(part(out, '## 2. Golden Broken (light)'), /^\nThis theme could not be read, so nothing is known about its colors: VS Code cannot parse this JSON&#58; [^\n]+\.\n/);
  assert.match(out, /\n- \*\*Status:\*\* ERROR, exit code 2, the same for every profile\.\n/);
});

test('the variety between themes is a part of its own in strict mode, with each comparison', async () => {
  const { out } = await run([`${FIXTURES}/variety`, '--strict', ...MAINTAINER]);
  const variety = part(out, '## Variety between the themes');
  assert.match(variety, /\n\*\*variety, dark: 2 themes compared\.\*\*\n/);
  assert.match(variety, /\n\| `editor\.background` \| 8 \| 13\.9 \| `365-01-dark-theme\.json` and `365-07-dark-theme\.json` \|\n/);
  assert.match(variety, /Every comparison is at or above its minimum\./);
  assert.ok(!(await run([`${FIXTURES}/variety`, ...MAINTAINER])).out.includes('Variety between the themes'));
  // Two copies of one theme have no variety: each failure of the report is there
  const { report, details } = await auditInputsWithDetails([`${FIXTURES}/variety`], { version: 'test', cwd: ROOT, strict: true });
  const [first] = report.variety;
  assert.ok(first);
  first.failures = ['one | failure', 'another <b>one</b>'];
  assert.match(part(maintainerReport(report, details), '## Variety between the themes'), /\n- one &#124; failure\n- another &#60;b&#62;one&#60;&#47;b&#62;$/m);
});

test('a large report is complete: it is never truncated', async () => {
  const { out } = await run(['test/data/365', ...MAINTAINER]);
  assert.equal(out.split('\n').filter((line) => /^## \d+\. /.test(line)).length, 48);
  assert.ok(Buffer.byteLength(out) > 60_000, 'larger than the limit of the ci profile');
  assert.ok(out.endsWith('differ between versions of Node.js and systems.\n'));
  assert.doesNotMatch(out, /truncated|undefined|\[object|NaN/);
});

test('the text of themes, warnings, errors and configurations stays inert in Markdown', async () => {
  const { report, details } = await auditInputsWithDetails([`${FIXTURES}/extension`], { version: 'test', cwd: ROOT });
  const [readable, broken] = report.themes;
  const [known, unread] = details.themes;
  const [input] = details.inputs;
  assert.ok(readable && broken && input && known && unread);
  const hostile = '@team <img src=x> [link](https://example.com) `code` | cell\n# title';
  input.name = hostile;
  known.extension = { publisher: hostile, name: hostile, version: hostile };
  readable.label = hostile;
  readable.config = hostile;
  readable.warnings.push(hostile);
  readable.file = hostile;
  for (const check of readable.checks ?? []) if (check.ignored !== undefined) check.ignored = hostile;
  broken.label = 'www.example.com';
  unread.error = hostile;
  const markdown = maintainerReport(report, details);
  for (const raw of ['@team', '<img', '[link]', '`code`', '| cell', '\n# title', '[www.', ' www.']) assert.ok(!markdown.includes(raw), raw);
  assert.ok(markdown.includes('&#64;​team'));
  // Names with common punctuation stay readable in the source of the report
  readable.label = 'One Dark: Pro (C/C++) 2.0';
  assert.ok(maintainerReport(report, details).includes('\n## 1. One Dark: Pro (C/C++) 2.0 (dark)\n'));
  // An address would be a link in an issue
  readable.label = 'See https://example.com';
  assert.ok(!maintainerReport(report, details).includes('https://example.com'));
});

test('the example of the documentation is the review that the command gives', async () => {
  assert.equal(readFileSync(EXAMPLE, 'utf8'), await example(), 'run node scripts/example.ts');
});

test('the maintainer report is not part of the API, and the JSON report does not change', async () => {
  for (const name of ['maintainerReport', 'contrastOpportunities', 'describe']) assert.ok(!(name in api), name);
  const json = await run([ORACLE, '--json']);
  assert.equal((await run([ORACLE, '--json', '--profile', 'ci'])).out, json.out);
});

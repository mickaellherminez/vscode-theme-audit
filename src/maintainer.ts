// The report of the maintainer profile (`--profile maintainer`): an accessibility review in GitHub Markdown, for the
// maintainers of a theme. It has the results of the same audit as the other reports, in an order made for reading: what
// was reviewed, what reaches the minimums, what is below them and where it comes from, then the method, the technical
// result and how to get the same review. It judges no design, suggests no color, and is never truncated. Internal:
// src/index.ts does not export it, and the JSON report does not change.

import { MIN_DELTA_E_2000, TERMINAL_MINIMUM_CONTRAST } from './audit.ts';
import { DEFAULT_THRESHOLDS } from './config.ts';
import type { ExtensionIdentity, InputDetails, ReportDetails, ThemeDetails } from './details.ts';
import { additionalObservations, atAGlance, belowOfMeasured, contrastOpportunities, distinctionObservations, legend, whatWorks } from './observations.ts';
import type { ObservedTheme } from './observations.ts';
import { failureParts, markdownText as text } from './presentation.ts';
import { code, count, list, prose } from './provenance.ts';
import { exitCode } from './report.ts';
import type { Report, ThemeReport, VarietyReport } from './report.ts';

const TYPES: Record<string, string> = { vs: 'light', 'vs-dark': 'dark', 'hc-black': 'high contrast dark', 'hc-light': 'high contrast light' };
const themeType = (uiTheme: string) => TYPES[uiTheme] ?? text(uiTheme);
const DOCUMENTATION = 'https://github.com/mickaellherminez/vscode-theme-audit/blob/main/docs/checks.md#where-the-minimums-come-from';

/** The last name of a path. */
const base = (path: string) => path.split('/').at(-1) ?? path;

/**
 * The paths of the report, as a maintainer knows them: inside what was audited, without the folders of the computer that
 * ran the audit.
 */
class Paths {
  /** The file of each theme, at its place: two inputs can give one file different names. */
  readonly themes: string[] = [];
  private readonly names = new Map<string, string>();

  constructor(report: Report, details: ReportDetails) {
    for (const [i, theme] of report.themes.entries()) {
      const known = details.themes[i];
      const input = details.inputs[known?.input ?? 0];
      this.themes.push(this.inside(theme.file, input));
      for (const path of [theme.file, ...(known?.files ?? []), ...(theme.config === undefined || theme.config === details.config ? [] : [theme.config])]) this.names.set(path, this.inside(path, input));
    }
    for (const variety of report.variety) this.names.set(variety.folder, base(variety.folder));
    for (const input of details.inputs) if (input.kind !== 'open-vsx') this.names.set(input.name, base(input.name));
    if (details.config !== undefined) this.names.set(details.config, base(details.config));
  }

  private inside(path: string, input: InputDetails | undefined): string {
    if (input && input.kind !== 'theme file' && path.startsWith(`${input.name}/`)) return path.slice(input.name.length + 1).replace(input.kind === 'extension folder' ? /^$/ : /^extension\//, '');
    return input?.kind === 'theme file' || path.startsWith('../') || /^(?:\/|[A-Za-z]:)/.test(path) ? base(path) : path;
  }

  name(path: string): string {
    return this.names.get(path) ?? path;
  }

  /** A message of the report, with the same names. */
  in(message: string): string {
    let result = message;
    for (const [path, name] of [...this.names].sort(([a], [b]) => b.length - a.length)) if (path !== name) result = result.replaceAll(path, name);
    return result;
  }
}

// ----- What was reviewed

/** `publisher.name 1.2.3`, with the parts that the package.json gives. */
function extensionName({ publisher, name, version }: ExtensionIdentity): string {
  return code([[publisher, name].filter((part) => part !== undefined).join('.'), version].filter((part) => part !== undefined && part !== '').join(' '));
}

const INPUTS: Record<InputDetails['kind'], string> = {
  'theme file': 'the theme file', 'extension folder': 'the extension folder', vsix: 'the packaged extension', 'open-vsx': 'the extension of Open VSX',
};

function* identification(report: Report, details: ReportDetails, paths: Paths, observed: readonly (ObservedTheme | undefined)[]): Generator<string> {
  const extensions = [...new Set(details.themes.map(({ extension }) => (extension ? extensionName(extension) : '')))];
  const [only, ...others] = report.themes;
  const single = only !== undefined && others.length === 0;
  const subject = single ? prose(only.label) : extensions.length === 1 && extensions[0] !== undefined && extensions[0] !== '' ? extensions[0] : count(report.themes.length, 'theme');
  yield `# Accessibility review: ${subject}`;
  yield '';
  yield `This review measures the colors of ${single ? 'this theme' : 'these themes'}, compares them with the minimums that the audit uses, and says where they come from, to help ${single ? 'its' : 'their'} maintainers look at them. It is not a certification, it does not judge the design, and it asks for no change.`;
  yield '';
  if (single) yield `- **Theme:** ${prose(only.label)}, ${themeType(only.uiTheme)}, in ${code(paths.themes[0] ?? '')}.`;
  yield `- **${extensions.length > 1 ? 'Extensions' : 'Extension'}:** ${list(extensions.map((name) => (name === '' ? 'none declares the theme' : name)))}.`;
  yield `- **Audited:** ${list(details.inputs.map(({ kind, name }) => `${INPUTS[kind]} ${code(paths.name(name))}`))}.`;
  yield `- **With:** vscode-theme-audit ${code(report.tool.version)} and the colors of VS Code ${code(report.vscode.version)}, in ${report.strict ? 'strict' : 'general'} mode, ${configuration(report, details, paths)}.`;
  if (single) return;
  yield '';
  yield '| | Theme | Type | File | Contrast ratios below, of those measured | Pairs below, of those measured |';
  yield '| ---: | --- | --- | --- | ---: | ---: |';
  for (const [i, theme] of report.themes.entries()) {
    const known = observed[i];
    const { ratios, pairs } = known ? belowOfMeasured(known) : { ratios: 'cannot be read', pairs: 'cannot be read' };
    yield `| ${String(i + 1)} | [${prose(theme.label)}](#theme-${String(i + 1)}) | ${themeType(theme.uiTheme)} | ${code(paths.themes[i] ?? '')} | ${ratios} | ${pairs} |`;
  }
  yield '';
  yield `Each theme has its own part. After them: ${[...(report.variety.length > 0 ? ['[variety between the themes](#variety)'] : []), '[understanding the findings](#understanding)', '[methodology and limitations](#methodology)', '[technical audit result](#technical)', '[reproducing this review](#reproducing)'].join(', ')}.`;
}

function configuration(report: Report, details: ReportDetails, paths: Paths): string {
  const used = [...new Set(report.themes.flatMap(({ config }) => (config === undefined ? [] : [config])))];
  if (used.length === 0) return 'without configuration';
  return `with the configuration ${list(used.map((config) => code(paths.name(config))))}${details.config === undefined ? ' of the extension' : ''}`;
}

// ----- Each theme

function observedTheme(theme: ThemeReport, known: ThemeDetails | undefined, report: Report): ObservedTheme | undefined {
  if (!known?.audit) return undefined;
  return { theme, audit: known.audit, files: known.files, strict: report.strict, minimum: theme.thresholds?.deltaE2000 ?? report.minimumDeltaE2000, reference: report.minimumDeltaE2000 };
}

function* themePart(theme: ThemeReport, i: number, observed: ObservedTheme | undefined, error: string, single: boolean): Generator<string> {
  const heading = (title: string) => `${single ? '##' : '###'} ${title}`;
  if (!single) {
    yield '';
    yield `<a id="theme-${String(i + 1)}"></a>`;
    yield '';
    yield `## ${String(i + 1)}. ${prose(theme.label)} (${themeType(theme.uiTheme)})`;
  }
  if (!observed) {
    yield '';
    yield `This theme could not be read, so nothing is known about its colors: ${text(error)}.`;
    return;
  }
  const sections: [string, Iterable<string>][] = [
    ['At a glance', atAGlance(observed)],
    ['What already works well', whatWorks(observed)],
    ['Contrast opportunities', contrastOpportunities(observed, (title) => `#${heading(title)}`)],
    ['Color distinction observations', distinctionObservations(observed)],
    ['Additional observations', additionalObservations(observed)],
  ];
  for (const [title, lines] of sections) {
    yield '';
    yield heading(title);
    yield '';
    yield* lines;
  }
}

function* varietyPart(variety: readonly VarietyReport[], paths: Paths): Generator<string> {
  yield 'Strict mode compares the themes of one type in an extension, since each of them must look different from the others. It is a rule of 365 Day & Night, with CIE76 differences, and counts in no theme.';
  for (const { folder, uiTheme, themes, measures, failures, maxPerFamily } of variety) {
    yield '';
    yield `**${prose(paths.name(folder))}, ${themeType(uiTheme)}: ${count(themes.length, 'theme')} compared.**`;
    yield '';
    yield '| Compared | Minimum | Smallest difference | Between |';
    yield '| --- | ---: | ---: | --- |';
    for (const { measure, threshold, pairs } of measures) {
      const [closest] = pairs;
      yield `| ${code(measure)} | ${threshold === null ? 'information' : String(threshold)} | ${closest ? closest.deltaE.toFixed(1) : '—'} | ${closest ? closest.themes.map((name) => code(base(name))).join(' and ') : '—'} |`;
    }
    yield '';
    yield `At most ${String(maxPerFamily)} themes of a type may share a hue family.`;
    yield '';
    if (failures.length === 0) yield 'Every comparison is at or above its minimum.';
    else yield* failures.map((failure) => `- ${text(paths.in(failure))}`);
  }
}

// ----- How to read it

function* understanding(report: Report, observed: readonly ObservedTheme[]): Generator<string> {
  yield '- **A measure** is a calculation on two colors: a contrast ratio of WCAG 2, from 1:1 to 21:1, or a color difference. It is the same for every reader of this review.';
  yield `- **A reference of WCAG** is the success criterion whose value the audit uses: ${String(DEFAULT_THRESHOLDS.text)}:1 for text (1.4.3, level AA), ${String(DEFAULT_THRESHOLDS.nonText)}:1 for indicators, borders, icons and lines (1.4.11, level AA), ${String(DEFAULT_THRESHOLDS.enhancedText)}:1 for enhanced contrast (1.4.6, level AAA). The audit did not study whether each criterion applies to each place of VS Code: a measure below one of them is not a proof that the theme does not conform to WCAG.`;
  yield `- **A choice or a rule of this project** is not a requirement of WCAG. Asking for ${String(DEFAULT_THRESHOLDS.enhancedText)}:1 for the text of high contrast themes is a choice; the minimums of selections and the CIEDE2000 difference of ${String(report.minimumDeltaE2000)} are rules. For some of them, [no written reason was found](${DOCUMENTATION}).`;
  yield '- **A rule of strict mode** comes from 365 Day & Night, the themes that this audit was first written for. It asks for more than the general mode, and for things that only these themes need.';
  yield '- **A configured value** replaces a minimum of the audit in this review. The measure does not change, and the minimum of the audit is given next to it.';
  yield '- **Information** never counts in the technical result.';
  yield* legend(observed);
}

function* methodology(report: Report): Generator<string> {
  yield `- **Colors:** resolved from the files of the theme, as VS Code ${code(report.vscode.version)} (commit ${code(report.vscode.commit.slice(0, 10))}) reads them, with its defaults and those of the extension. Another version can have other defaults.${report.strict ? ' In strict mode, a default counts only where a check says so.' : ''}`;
  yield '- **Transparency:** a transparent color is composed on the one under it, at its default place. A highlighted line, a selection or a moved view can put another color under it.';
  yield `- **Syntax:** each category is the color of one representative TextMate scope, and the semantic rules are measured ${report.strict ? 'too' : 'when the theme enables them'}. Real code has more scopes, and grammars differ.`;
  yield `- **Terminal:** ${report.strict ? 'in strict mode, its text is measured as the theme sets it.' : `its text is measured after the minimum contrast of VS Code (${String(TERMINAL_MINIMUM_CONTRAST)} by default), except the selected text.`}`;
  yield '- **Color vision:** the simulations are models of dichromacy, the complete forms of color blindness. They disagree with each other, and the closest result counts. The partial forms, which are more frequent, are not evaluated.';
  yield `- **Minimums of this project:** the CIEDE2000 difference of ${String(MIN_DELTA_E_2000)} was chosen from the measures of one family of themes, not from a study of perception. [Where the minimums come from](${DOCUMENTATION}).`;
  yield '- **Not covered:** tests with people, the rendering of a window, fonts and antialiasing, the settings of a user, other extensions, and what the extension changes when it runs.';
}

// ----- The result of the engine, and how to get it again

function* technical(report: Report, details: ReportDetails, paths: Paths): Generator<string> {
  const exit = exitCode(report);
  const { themes, themesWithFailures, failures, unreadable } = report.summary;
  const parts = failureParts(report);
  yield `The result that the same audit gives to a program, such as a CI. It counts every result below its applied minimum${report.strict ? ', and what strict mode asks for' : ''}. It is not a verdict on the theme.`;
  yield '';
  yield `- **Status:** ${['PASS', 'FAIL', 'ERROR'][exit] ?? 'ERROR'}, exit code ${String(exit)}, the same for every profile.`;
  yield `- **Themes:** ${String(themes)}, ${String(themesWithFailures)} with failures, ${String(unreadable)} that cannot be read.`;
  yield `- **Failures:** ${String(failures)}${parts.length > 0 ? `: ${parts.join(', ')}` : ''}.`;
  const unread = report.themes.flatMap((theme, i) => (theme.error === undefined ? [] : [`${prose(theme.label)}: ${text(details.themes[i]?.error ?? theme.error)}`]));
  if (unread.length > 0) yield* ['- **Cannot be read:**', ...unread.map((line) => `  - ${line}`)];
  const warnings = [...report.warnings.map((warning) => text(paths.in(warning))), ...report.themes.flatMap((theme) => theme.warnings.map((warning) => `${prose(theme.label)}: ${text(paths.in(warning))}`))];
  if (warnings.length > 0) yield* ['- **Warnings:**', ...warnings.map((line) => `  - ${line}`)];
}

/** A word of a POSIX command; undefined for a name that cannot be written safely in a block of code. */
function shellWord(word: string): string | undefined {
  if (/^[\w@%+=:,./-]+$/.test(word)) return word;
  return /^[^'`\p{C}]+$/u.test(word) ? `'${word}'` : undefined;
}

function* reproducing(report: Report, details: ReportDetails, paths: Paths): Generator<string> {
  const local = details.inputs.some(({ kind }) => kind !== 'open-vsx');
  const words = [
    ...details.inputs.map(({ kind, name }) => (kind === 'open-vsx' ? name : `path/to/${paths.name(name)}`)),
    ...(report.strict ? ['--strict'] : []), ...(details.config === undefined ? [] : ['--config', `path/to/${paths.name(details.config)}`]),
  ].map(shellWord);
  if (words.every((word) => word !== undefined)) {
    const command = `npx vscode-theme-audit@${report.tool.version} ${words.join(' ')}`;
    yield '```sh';
    yield `${command} --profile maintainer > review.md`;
    yield `${command} --json > audit.json  # every measure, for a program`;
    yield '```';
    yield '';
  } else {
    yield `Run vscode-theme-audit ${code(report.tool.version)} on the same files, with \`--profile maintainer\`${report.strict ? ', `--strict`' : ''}${details.config === undefined ? '' : ', the same `--config`'}; \`--json\` instead of \`--profile maintainer\` gives every measure.`;
    yield '';
  }
  if (local) yield '- Replace `path/to` with the folder where the files are. The same files are needed: a name or a version does not prove that they are.';
  for (const { kind, name, sha256 } of details.inputs) {
    if (kind === 'vsix') yield `- ${code(paths.name(name))}: SHA-256 \`${sha256 ?? ''}\`, of the whole \`.vsix\` file.`;
    else if (kind === 'open-vsx') yield `- ${code(name)}: SHA-256 \`${sha256 ?? ''}\`, of the whole \`.vsix\` file that Open VSX gives for this version.`;
    else yield `- ${code(paths.name(name))}: no fingerprint. One for a ${kind === 'theme file' ? 'file would not cover the ones that it includes, nor the extension' : 'folder depends on the files that it has'}.`;
  }
  if (report.themes.some(({ config }) => config !== undefined) && details.config === undefined) yield '- The configuration is the one of the extension, in its `.vscode-theme-audit.json`: the command finds it.';
  yield '- The last digits of the measures in the JSON report can differ between versions of Node.js and systems.';
}

function* lines(report: Report, details: ReportDetails): Generator<string> {
  const paths = new Paths(report, details);
  const single = report.themes.length === 1;
  const observed = report.themes.map((theme, i) => observedTheme(theme, details.themes[i], report));
  yield* identification(report, details, paths, observed);
  for (const [i, theme] of report.themes.entries()) yield* themePart(theme, i, observed[i], details.themes[i]?.error ?? theme.error ?? '', single);
  const sections: [string, string, Iterable<string>][] = [
    ...(report.variety.length > 0 ? [['variety', 'Variety between the themes', varietyPart(report.variety, paths)] as [string, string, Iterable<string>]] : []),
    ['understanding', 'Understanding the findings', understanding(report, observed.filter((theme) => theme !== undefined))],
    ['methodology', 'Methodology and limitations', methodology(report)],
    ['technical', 'Technical audit result', technical(report, details, paths)],
    ['reproducing', 'Reproducing this review', reproducing(report, details, paths)],
  ];
  for (const [id, title, section] of sections) {
    yield '';
    if (!single) yield* [`<a id="${id}"></a>`, ''];
    yield `## ${title}`;
    yield '';
    yield* section;
  }
}

/** The report of the maintainer profile, in GitHub Markdown. */
export function maintainerReport(report: Report, details: ReportDetails): string {
  return `${[...lines(report, details)].join('\n')}\n`;
}

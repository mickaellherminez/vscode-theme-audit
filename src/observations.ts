// The part of the maintainer report about one theme: what its colors measure, what already reaches the minimums, what is
// below them and where its colors come from. Everything comes from the report and its details (src/details.ts): each
// result keeps its own keys, a common source is given only when the details prove it, and no color is suggested.
// Internal, like src/maintainer.ts.

import { DISTINCT_PAIRS, distinctionArea } from './audit.ts';
import type { Check, Distinction } from './audit.ts';
import type { Area, AuditDetails, CheckDetails, DistinctionDetails, Minimum, TracedColor } from './details.ts';
import { formatMeasure, pairCounts, wouldFail } from './presentation.ts';
import { asked, code, count, describe, keyOrigin, list, meanings, minimums, owner, prose, reference, root, shown } from './provenance.ts';
import type { Root } from './provenance.ts';
import type { ThemeReport } from './report.ts';
import { VIEWS } from './simulation.ts';
import type { View } from './simulation.ts';

const AREAS: Record<Area, string> = {
  editor: 'Editor', syntax: 'Syntax', terminal: 'Terminal', debug: 'Debug', workbench: 'Interface', git: 'Git', testing: 'Tests', chat: 'Chat', notebook: 'Notebooks',
};
const VIEW_NAMES: Record<View, string> = { normal: 'Normal vision', protan: 'Protanopia, simulated', deutan: 'Deuteranopia, simulated', tritan: 'Tritanopia, simulated' };
const VIEW_LIST = Object.keys(VIEWS) as View[];

/** A theme of the report, with what the audit knows about it. */
export interface ObservedTheme {
  theme: ThemeReport;
  audit: AuditDetails;
  /** The files of the theme, for the sources of its colors. */
  files: readonly string[];
  strict: boolean;
  /** The CIEDE2000 minimum applied, and the one of the audit. */
  minimum: number;
  reference: number;
}

/** A check with its details, found at the same index. */
interface Observed {
  check: Check;
  details: CheckDetails;
}

type Measured = Observed & { details: CheckDetails & { colors: [TracedColor, TracedColor] } };

const observedChecks = ({ theme, audit }: ObservedTheme): Observed[] => (theme.checks ?? []).flatMap((check, i) => {
  const details = audit.checks[i];
  return details ? [{ check, details }] : [];
});
const measuredAs = (observed: readonly Observed[], measure: 'contrast' | 'difference') => observed.filter((entry): entry is Measured => entry.details.measure === measure);
const isBelow = ({ check }: Observed) => check.status === 'fail' && check.value !== null && check.ignored === undefined;
const isIgnored = ({ check }: Observed, strict: boolean) => check.ignored !== undefined && wouldFail(check, strict);

/** At or above the minimum, below it, ignored, and without a color: four groups that add up. */
function contrastCounts(measured: readonly Observed[], strict: boolean) {
  const ignored = measured.filter((entry) => isIgnored(entry, strict)).length;
  const reached = measured.filter(({ check }) => check.status === 'pass').length;
  const below = measured.filter(isBelow).length;
  return { total: measured.length, reached, below, ignored, missing: measured.length - reached - below - ignored };
}

// ----- At a glance

export function* atAGlance(observed: ObservedTheme): Generator<string> {
  const { theme, strict, minimum } = observed;
  const checks = observedChecks(observed);
  const { distinctions = [], achromatopsia = [] } = theme;
  const noColor = strict ? 'with a color that the theme does not set' : 'with a color not resolved within the scope of the audit';
  const row = (name: string, total: number, parts: [number, string][]) => `| ${name} | ${String(total)} | ${parts.filter(([n], i) => n > 0 || i < 2).map(([n, what]) => `${String(n)} ${what}`).join('<br>')} |`;
  yield '| Kind of result | Total | Of which |';
  yield '| --- | ---: | --- |';
  const contrast = contrastCounts(measuredAs(checks, 'contrast'), strict);
  yield row('Contrast ratios', contrast.total, [[contrast.reached, 'at or above the applied minimum'], [contrast.below, 'below it'], [contrast.ignored, 'ignored by the configuration'], [contrast.missing, noColor]]);
  const difference = contrastCounts(measuredAs(checks, 'difference'), strict);
  if (difference.total > 0) yield row('Color differences asked by strict mode', difference.total, [[difference.reached, 'at or above the applied minimum'], [difference.below, 'below it'], [difference.ignored, 'ignored by the configuration']]);
  const styles = checks.filter(({ details }) => details.measure === 'style');
  const given = styles.filter(({ check }) => check.status === 'pass').length;
  const ignoredStyles = styles.filter((entry) => isIgnored(entry, strict)).length;
  yield row(strict ? 'Styles asked by strict mode' : 'Styles, for information', styles.length, [[given, 'given by the theme'], [styles.length - given - ignoredStyles, 'not given'], [ignoredStyles, 'ignored by the configuration']]);
  const presence = checks.filter(({ details }) => details.measure === 'presence');
  const ignoredPresence = presence.filter((entry) => isIgnored(entry, strict)).length;
  if (presence.length > 0) yield `| Keys and rules that must be there | ${String(presence.length)} | ${String(presence.length - ignoredPresence)} not set by the theme${ignoredPresence > 0 ? `<br>${String(ignoredPresence)} ignored by the configuration` : ''}<br>(only the missing ones are listed) |`;
  const pairs = pairCounts(distinctions, DISTINCT_PAIRS.length);
  yield row('Pairs of colors to tell apart', pairs.pairs, [[pairs.distinct, `at or above ${String(minimum)} in every vision`], [pairs.confused, 'below it in at least one'], [pairs.ignored, 'ignored by the configuration'], [pairs.notMeasured, 'not measured, because a color is missing']]);
  if (pairs.results > 0) yield row('Pair × vision results', pairs.results, [[pairs.results - pairs.under - pairs.ignoredResults, `at or above ${String(minimum)}`], [pairs.under, 'below it'], [pairs.ignoredResults, 'ignored by the configuration']]);
  const without = achromatopsia.filter((pair) => pair.deltaE2000 < minimum).length;
  if (achromatopsia.length > 0) yield row('Syntax pairs without any color, for information', achromatopsia.length, [[achromatopsia.length - without, `at or above ${String(minimum)}`], [without, 'below it']]);
  yield '';
  yield 'Contrast ratios by area:';
  yield '';
  yield `| Area | At or above | Below | Ignored | ${strict ? 'Not set' : 'Not resolved'} |`;
  yield '| --- | ---: | ---: | ---: | ---: |';
  for (const [area, name] of Object.entries(AREAS)) {
    const { total, reached, below, ignored, missing } = contrastCounts(measuredAs(checks, 'contrast').filter(({ details }) => details.area === area), strict);
    if (total > 0) yield `| ${name} | ${String(reached)} | ${String(below)} | ${String(ignored)} | ${String(missing)} |`;
  }
}

// ----- What already works well

/** Measures that everyone looks at, by the keys that they ask for: given only when they reach their minimum. */
const MAIN_MEASURES: readonly [string, string, string][] = [
  ['The text of the editor', 'editor.foreground', 'editor.background'], ['The text of the terminal', 'terminal.foreground', 'terminal.background'],
  ['The line numbers', 'editorLineNumber.foreground', 'editor.background'], ['The cursor', 'editorCursor.foreground', 'editor.background'],
  ['The focus indicator', 'focusBorder', 'editor.background'],
];
const PAIR_GROUPS: Partial<Record<Area, string>> = {
  syntax: 'syntax colors', editor: 'errors, warnings, infos and changes in the gutter', testing: 'passed and failed tests', git: 'lines of the Git graph',
};

export function* whatWorks(observed: ObservedTheme): Generator<string> {
  const { theme, audit, strict, minimum } = observed;
  const contrasts = measuredAs(observedChecks(observed), 'contrast');
  const lines: string[] = [];
  const ratio = ({ check, details }: Measured) => `${formatMeasure(check.value ?? 0, Number(check.minimum), 2)}:1, for a minimum of ${String(check.minimum)}:1 (${minimumReference(check, details.minimum)})`;
  for (const [name, top, under] of MAIN_MEASURES) {
    const found = contrasts.find(({ details: { colors } }) => asked(colors[0]) === top && asked(colors[1]) === under);
    if (found?.check.status === 'pass') lines.push(`- **${name}:** ${ratio(found)}.`);
  }
  const syntax = contrasts.filter(({ details }) => details.area === 'syntax' && asked(details.colors[1]) === 'editor.background');
  const [lowest] = syntax.filter(({ check }) => check.value !== null).sort((a, b) => (a.check.value ?? 0) - (b.check.value ?? 0));
  if (lowest && syntax.every(({ check }) => check.status === 'pass')) {
    const plain = syntax.filter(({ details }) => details.colors[0].source.kind === 'fallback').length;
    lines.push(`- **The syntax colors on the background of the editor:** all ${String(syntax.length)} reach their minimum. The lowest is ${ratio(lowest)}.${plain > 0 ? ` ${String(plain)} of them have the text color, since no rule colors them.` : ''}`);
  }
  // A group of pairs counts only when each of its pairs was measured, and none is below the minimum, even ignored
  for (const [area, name] of Object.entries(PAIR_GROUPS) as [Area, string][]) {
    const expected = DISTINCT_PAIRS.filter(([a]) => distinctionArea(a) === area).length;
    const results = (theme.distinctions ?? []).filter((_, i) => audit.distinctions[i]?.area === area);
    const closest = results.reduce<Distinction | undefined>((min, result) => (min === undefined || result.deltaE2000 < min.deltaE2000 ? result : min), undefined);
    if (!closest || new Set(results.map((result) => result.pair.join('\n'))).size !== expected || results.some((result) => result.status === 'fail')) continue;
    lines.push(`- **The ${name}:** ${expected === 1 ? 'their difference is' : `the ${String(expected)} pairs are`} at or above ${String(minimum)} in normal vision and in each simulation. The smallest difference is ${formatMeasure(closest.deltaE2000, minimum, 1)}.`);
  }
  const complete = Object.entries(AREAS).filter(([area]) => {
    const { total, reached } = contrastCounts(contrasts.filter(({ details }) => details.area === area), strict);
    return total > 0 && reached === total;
  }).map(([, name]) => name);
  if (complete.length > 0) lines.push(`- **Every contrast ratio of ${complete.length === 1 ? 'this area' : 'these areas'}** was measured, and reaches its minimum: ${list(complete)}.`);
  if (lines.length === 0) {
    yield 'This part gives complete results only: main measures that reach their minimum, and groups where each result does. There is none here; the results that reach their minimum are counted above.';
    return;
  }
  yield* lines;
  yield '';
  yield 'These results reach the minimums that the audit applies. They do not say that the theme conforms to WCAG as a whole.';
}

// ----- Contrast opportunities

/** Where the minimum of a check comes from, and what the configuration replaces. */
function minimumReference(check: Check, minimum: Minimum, unit = ':1'): string {
  return check.minimum === minimum.value ? reference(minimum) : `set by the configuration; the audit uses ${String(minimum.value)}${unit}, ${reference(minimum)}`;
}

const SITUATIONS: readonly { title: string; matches: (top: string, under: string) => boolean; text: string; step: string }[] = [
  {
    title: 'Two colors of the theme',
    matches: (top, under) => top === 'theme' && under === 'theme',
    text: 'The theme sets both colors.',
    step: 'look at the lightness of the two colors together. A ratio grows when the lighter one gets lighter, or the darker one darker.',
  },
  {
    title: 'A color of the theme with a default',
    matches: (top, under) => top !== 'default' || under !== 'default',
    text: 'A color of the theme meets a default of VS Code, or a default that reads colors of the theme.',
    step: 'check whether the default suits the color next to it. A value for its key, in the `colors` of the theme, would replace it.',
  },
  {
    title: 'Two defaults of VS Code',
    matches: () => true,
    text: 'The theme sets neither color: these measures describe what VS Code shows with the theme, not a choice of its authors.',
    step: 'decide whether the theme is meant to cover these places. If it is, a value for one of the two keys would replace its default.',
  },
];

export function* contrastOpportunities(observed: ObservedTheme, heading: (title: string) => string): Generator<string> {
  const { files } = observed;
  const contrasts = measuredAs(observedChecks(observed), 'contrast');
  const below = contrasts.filter(isBelow);
  const { total, missing } = contrastCounts(contrasts, observed.strict);
  if (below.length === 0) {
    yield total === missing ? 'No contrast ratio was measured, because a color is missing in each of them.' : `None of the ${count(total - missing, 'contrast ratio')} measured is below the applied minimum.`;
    return;
  }
  yield `${String(below.length)} of the ${count(total - missing, 'contrast ratio')} measured are below the applied minimum. They are grouped by who gives the two colors. Checks that measure the same keys, with the same result, share a line.`;
  const left = new Set(below);
  for (const { title, matches, text: situation, step } of SITUATIONS) {
    const group = [...left].filter(({ details: { colors } }) => matches(owner(colors[0]), owner(colors[1])));
    if (group.length === 0) continue;
    for (const entry of group) left.delete(entry);
    yield '';
    yield heading(`${title} (${String(group.length)})`);
    yield '';
    yield situation;
    yield '';
    // Two columns only: the names of the keys are long, and a wider table does not fit a page
    yield '| Check and measure | Text or element, then what is behind it |';
    yield '| --- | --- |';
    const lines = new Map<string, string[]>();
    for (const { check, details } of group) {
      const line = `<br>${AREAS[details.area]}: **${formatMeasure(check.value ?? 0, Number(check.minimum), 2)}:1**, minimum ${String(check.minimum)}:1<br>${minimumReference(check, details.minimum)} | ${shown(details.colors[0], files)}<br>${shown(details.colors[1], files)} |`;
      lines.set(line, [...(lines.get(line) ?? []), code(check.label)]);
    }
    for (const [line, labels] of lines) yield `| ${labels.join(', ')}${line}`;
    yield '';
    yield `**Suggested next step:** ${step}`;
  }
  yield* sharedSources(below, files, heading);
}

/** What the minimums and the sources given by the contrast opportunities of these themes mean, once for all of them. */
export function* legend(themes: readonly ObservedTheme[]): Generator<string> {
  const below = themes.flatMap((observed) => measuredAs(observedChecks(observed), 'contrast').filter(isBelow));
  if (below.length === 0) return;
  yield '';
  yield 'The minimums of the contrast opportunities, before the configuration:';
  yield '';
  yield* minimums(new Set(below.map(({ details }) => details.minimum)));
  yield '';
  yield 'The sources of their colors, and what they mean for a change:';
  yield '';
  yield* meanings(below.flatMap(({ details }) => details.colors));
}

/** How many contrast ratios and pairs are below the applied minimum, of those that were measured. */
export function belowOfMeasured(observed: ObservedTheme): { ratios: string; pairs: string } {
  const { total, below, missing } = contrastCounts(measuredAs(observedChecks(observed), 'contrast'), observed.strict);
  const pairs = pairCounts(observed.theme.distinctions ?? [], DISTINCT_PAIRS.length);
  return { ratios: `${String(below)} of ${String(total - missing)}`, pairs: `${String(pairs.confused)} of ${String(pairs.pairs - pairs.notMeasured)}` };
}

/** The keys and rules that several measures certainly start from, then the same colors that no source links. */
function* sharedSources(below: readonly Measured[], files: readonly string[], heading: (title: string) => string): Generator<string> {
  const uses = new Map<string, { source: Root; top: number; under: number; through: number }>();
  for (const { details } of below) {
    details.colors.forEach((color, i) => {
      const source = root(color);
      const use = uses.get(source.id) ?? { source, top: 0, under: 0, through: 0 };
      if (i === 0) use.top++;
      else use.under++;
      if (source.key && asked(color) !== source.key.key) use.through++;
      uses.set(source.id, use);
    });
  }
  const shared = [...uses.values()].filter(({ top, under }) => top + under > 1);
  // The same two colors, from sources that differ: nothing says that they go together
  const combinations = new Map<string, { labels: string[]; sources: Set<string> }>();
  for (const { check, details } of below) {
    const key = (check.colors ?? []).map(code).join(' on ');
    const known = combinations.get(key) ?? { labels: [], sources: new Set<string>() };
    known.labels.push(code(check.label));
    known.sources.add(details.colors.map((color) => root(color).id).join('\n'));
    combinations.set(key, known);
  }
  const unlinked = [...combinations].filter(([, { sources }]) => sources.size > 1);
  if (shared.length === 0 && unlinked.length === 0) return;
  yield '';
  yield heading('Before changing a color');
  if (shared.length > 0) {
    yield '';
    yield 'Several of these measures start from the same key or rule. Changing it acts on each of them, and on every other place that uses it. It may not be enough for any of them.';
    yield '';
    for (const { source, top, under, through } of shared) {
      const roles = [...(top > 0 ? [`the text or element of ${String(top)}`] : []), ...(under > 0 ? [`behind ${String(under)}`] : [])];
      yield `- ${source.name}${source.key ? ` (${keyOrigin(source.key, files)})` : ''}: ${roles.join(', ')}${through > 0 ? `; ${through === top + under ? 'each time' : `${String(through)} of them`} through another key` : ''}.`;
    }
  }
  if (unlinked.length > 0) {
    yield '';
    yield 'These checks measure the same two colors, but not all from the same sources. A change for one may leave the others as they are:';
    yield '';
    for (const [colors, { labels }] of unlinked) yield `- ${colors}: ${labels.join(', ')}.`;
  }
  yield '';
  yield '**Suggested next step:** before changing a shared key, look at the other places that use it, then check the result in VS Code, in each state of the interface concerned.';
}

// ----- Color distinction observations

interface PairObservation {
  pair: [string, string];
  results: Distinction[];
  /** The details of each result. */
  details: DistinctionDetails[];
}

/** The one source of two syntax categories, when their details prove it; undefined otherwise, even for one color. */
function commonSource({ details, results }: PairObservation): string | undefined {
  // An exception for one vision keeps the pair in the table, with each of its results
  const [x, y] = details[0]?.colors.map((color) => color.source) ?? [];
  if (!x || !y || results.length !== VIEW_LIST.length || results.some((result) => result.ignored !== undefined)) return undefined;
  if (x.kind === 'token' && y.kind === 'token' && x.rule && y.rule && x.rule.index === y.rule.index) return `rule ${String(x.rule.index)}`;
  const uncolored = (source: TracedColor['source']) => source.kind === 'fallback' && source.missing.source.kind === 'token';
  return uncolored(x) && uncolored(y) ? 'no rule' : undefined;
}

export function* distinctionObservations(observed: ObservedTheme): Generator<string> {
  const { theme, audit, files, minimum } = observed;
  const results = theme.distinctions ?? [];
  const changed = minimum === observed.reference ? '' : `, set by the configuration instead of ${String(observed.reference)}`;
  yield `The audit compares ${String(DISTINCT_PAIRS.length)} pairs of colors, and applies a minimum CIEDE2000 difference of ${String(minimum)}${changed}. It is a rule of this project: WCAG does not ask that syntax colors differ from each other. A simulation is a calculation: it does not show that a person confuses two colors.`;
  const pairs = new Map<string, PairObservation>();
  for (const [i, result] of results.entries()) {
    const details = audit.distinctions[i];
    if (!details) continue;
    const key = result.pair.join('\n');
    const known = pairs.get(key);
    if (known) {
      known.results.push(result);
      known.details.push(details);
    } else pairs.set(key, { pair: result.pair, results: [result], details: [details] });
  }
  if (pairs.size < DISTINCT_PAIRS.length) {
    yield '';
    yield `${count(DISTINCT_PAIRS.length - pairs.size, 'pair')} could not be measured, because one of the two colors is missing: nothing is known about ${DISTINCT_PAIRS.length - pairs.size === 1 ? 'it' : 'them'}.`;
  }
  if (pairs.size === 0) return;
  yield '';
  yield `| Vision | Models compared | Pairs measured | At or above ${String(minimum)} | Below | Ignored |`;
  yield '| --- | --- | ---: | ---: | ---: | ---: |';
  for (const view of VIEW_LIST) {
    const inView = results.filter((result) => result.view === view);
    const models = Object.keys(VIEWS[view]).filter((model) => model !== '');
    yield `| ${VIEW_NAMES[view]} | ${models.length === 0 ? 'none' : models.join(', ')} | ${String(inView.length)} | ${String(inView.filter((r) => r.status === 'pass').length)} | ${String(inView.filter((r) => r.status === 'fail' && r.ignored === undefined).length)} | ${String(inView.filter((r) => r.status === 'fail' && r.ignored !== undefined).length)} |`;
  }
  const below = [...pairs.values()].filter((entry) => entry.results.some((result) => result.status === 'fail' && result.ignored === undefined));
  yield '';
  if (below.length === 0) {
    yield `No measured pair is below ${String(minimum)}${results.some((result) => result.ignored !== undefined && result.status === 'fail') ? ', except those that the configuration ignores' : ''}.`;
    return;
  }
  yield `${count(below.length, 'pair')} below ${String(minimum)} in at least one vision.`;
  const together = new Map<string, PairObservation[]>();
  const alone: PairObservation[] = [];
  for (const entry of below) {
    const source = commonSource(entry);
    if (source === undefined) alone.push(entry);
    else together.set(source, [...(together.get(source) ?? []), entry]);
  }
  for (const group of together.values()) {
    const color = group[0]?.details[0]?.colors[0];
    if (!color) continue;
    const names = [...new Set(group.flatMap(({ pair }) => pair))];
    const why = color.source.kind === 'fallback'
      ? `no rule of \`tokenColors\` colors them, so VS Code gives them the text color, ${describe(color.source.used, files)}`
      : `${describe(color, files)} colors them all`;
    yield '';
    yield `- **${list(names)}** have one color, ${code(color.color?.toUpperCase() ?? '')}: ${why}. Their difference is 0 in normal vision and in each simulation, for ${group.length === 1 ? 'this pair' : `these ${String(group.length)} pairs`}: ${group.map(({ pair }) => code(pair.join(' / '))).join(', ')}.`;
  }
  if (alone.length > 0) {
    yield '';
    yield `The smallest difference of each pair in each vision, with the model that gives it. Those below ${String(minimum)} are in bold.`;
    yield '';
    yield `| Pair and colors | ${VIEW_LIST.map((view) => VIEW_NAMES[view].split(',')[0] ?? '').join(' | ')} |`;
    yield `| --- | ${VIEW_LIST.map(() => '---').join(' | ')} |`;
    for (const { pair, results: views, details } of alone) {
      // A transparent color of a test result can be the closest in another place in another vision
      const colors = new Map<string, string[]>();
      views.forEach((result, i) => {
        const line = (details[i]?.colors ?? []).map((color) => shown(color, files)).join('<br>');
        colors.set(line, [...(colors.get(line) ?? []), VIEW_NAMES[result.view].split(',')[0]?.toLowerCase() ?? '']);
      });
      const sources = colors.size === 1 ? [...colors.keys()] : [...colors].map(([line, visions]) => `In ${list(visions)}:<br>${line}`);
      const cells = VIEW_LIST.map((view) => {
        const result = views.find((r) => r.view === view);
        if (!result) return '—';
        const value = formatMeasure(result.deltaE2000, minimum, 1);
        return `${result.status === 'fail' ? `**${value}**` : value}${result.model === null ? '' : `<br>${result.model}`}${result.status === 'fail' && result.ignored !== undefined ? ' (ignored)' : ''}`;
      });
      yield `| ${code(pair.join(' / '))}<br>${sources.join('<br>')} | ${cells.join(' | ')} |`;
    }
  }
  yield '';
  yield '**Suggested next step:** decide which of these distinctions matter for the design. Where one does, check whether something else already gives the same information, such as a style, an icon, a position or the syntax itself, and look at the result in VS Code.';
}

// ----- Additional observations

export function* additionalObservations(observed: ObservedTheme): Generator<string> {
  const { theme, files, strict, minimum } = observed;
  const checks = observedChecks(observed);
  const counted = (entry: Observed) => entry.check.ignored === undefined || !isIgnored(entry, strict);
  const item = (title: string, items: readonly string[], end: string, separator = ', ') => (items.length === 0 ? [] : [`- **${title} (${String(items.length)}):** ${items.join(separator)}.${end === '' ? '' : ` ${end}`}`]);
  const lines: string[] = [];
  const styles = checks.filter((entry) => entry.details.measure === 'style' && entry.check.status !== 'pass' && counted(entry));
  lines.push(...item(strict ? 'Styles asked by strict mode, not given by the theme' : 'Styles not given by the theme', styles.map(({ check }) => code(check.label)),
    `WCAG 1.4.1 asks that color is not the only way to give an information. It asks for none of these styles: the syntax, or VS Code itself, may already give it.${strict ? ' Strict mode counts them by a rule of its own.' : ' They are information.'}`));
  for (const { check, details } of measuredAs(checks, 'difference').filter(isBelow)) {
    lines.push(`- **A color difference asked by strict mode:** ${code(check.label)} has a CIE76 difference of ${formatMeasure(check.value ?? 0, Number(check.minimum), 1)}, for a minimum of ${String(check.minimum)} (${minimumReference(check, details.minimum, '')}), between ${shown(details.colors[0], files)} and ${shown(details.colors[1], files)}. It is not a contrast ratio.`);
  }
  if (strict) lines.push(...notSet(checks, item));
  else {
    const missing = checks.filter(({ check, details }) => check.status === 'missing' && details.measure !== 'style');
    lines.push(...item('Colors not resolved within the scope of the audit', missing.map(({ check }) => code(check.label)), 'Neither the theme, the defaults of VS Code nor the extension give them, but a view may choose one in its own code. They are information.'));
  }
  const without = (theme.achromatopsia ?? []).filter((pair) => pair.deltaE2000 < minimum);
  lines.push(...item(`Syntax pairs below ${String(minimum)} without any color`, without.map((pair) => `${code(pair.pair.join(' / '))} ${formatMeasure(pair.deltaE2000, minimum, 1)}`), 'Only the lightness is compared, as an approximation of achromatopsia. They are information.'));
  const exceptions = [
    ...checks.filter((entry) => isIgnored(entry, strict)).map(({ check }) => `  - ${code(check.label)}${check.value === null ? '' : ` (${formatMeasure(check.value, Number(check.minimum), 2)}, minimum ${String(check.minimum)})`}: ${prose(check.ignored ?? '')}`),
    ...ignoredPairs(theme, minimum),
  ];
  if (exceptions.length > 0) lines.push(`- **Ignored by the configuration (${String(exceptions.length)}),** with the reason that it gives:`, ...exceptions);
  if (lines.length === 0) yield 'None.';
  yield* lines;
}

function ignoredPairs(theme: ThemeReport, minimum: number): string[] {
  const pairs = new Map<string, { pair: string; reason: string; views: string[] }>();
  for (const { pair, view, deltaE2000, status, ignored } of theme.distinctions ?? []) {
    if (status !== 'fail' || ignored === undefined) continue;
    const key = JSON.stringify([pair, ignored]);
    const known = pairs.get(key) ?? { pair: code(pair.join(' / ')), reason: prose(ignored), views: [] };
    known.views.push(`${VIEW_NAMES[view].split(',')[0]?.toLowerCase() ?? ''} ${formatMeasure(deltaE2000, minimum, 1)}`);
    pairs.set(key, known);
  }
  return [...pairs.values()].map(({ pair, reason, views }) => `  - ${pair} (${views.join(', ')}): ${reason}`);
}

/** Strict mode: what the theme does not set, each key, scope and rule once. */
function notSet(checks: readonly Observed[], item: (title: string, items: readonly string[], end: string) => string[]): string[] {
  const keys = new Set<string>();
  const scopes = new Set<string>();
  const selectors = new Set<string>();
  const visit = ({ source, color }: TracedColor): void => {
    if (color !== undefined) return;
    if (source.kind === 'key') keys.add(source.key);
    else if (source.kind === 'token') scopes.add(source.scope);
    else if (source.kind === 'fallback') [source.missing, source.used].forEach(visit);
    else if (source.kind === 'composed') [source.color, source.on].forEach(visit);
  };
  for (const entry of checks) {
    if (entry.check.status !== 'missing' || entry.check.ignored !== undefined) continue;
    if (entry.details.measure === 'presence') {
      if (entry.details.key !== undefined) keys.add(entry.details.key);
      if (entry.details.selector !== undefined) selectors.add(entry.details.selector);
    } else if ('colors' in entry.details) entry.details.colors.forEach(visit);
  }
  const names = (set: ReadonlySet<string>) => [...set].sort().map(code);
  return [
    ...item('Keys that the theme does not set', names(keys), 'Strict mode counts only the colors of the theme, not the defaults of VS Code. Some checks accept another key in their place.'),
    ...item('Scopes that no rule of `tokenColors` colors', names(scopes), ''),
    ...item('Rules of `semanticTokenColors` that are not there', names(selectors), ''),
  ];
}

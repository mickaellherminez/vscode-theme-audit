// What the reports of general mode may change since the reference of the golden tests (REFERENCE in test/golden.ts).
//
// A pull request that corrects a measure adds one rule for each check that it changes. The rule gives the check as the
// reference names it and what it becomes; test/golden-control.ts measures it again from the theme files, and the sources
// must write that result, at the same place. The warnings about the exceptions of a configuration that do nothing follow
// the results, as in the reference; renamedCheck() declares the only one that changes. Everything else stays as the
// reference wrote it: the order of the checks, the pairs, achromatopsia, the other warnings, the errors, and the wording
// of the text and Markdown reports, but for the texts of TEXT_CHANGES, each declared by itself. A difference without a rule
// fails, a rule that the sources do not apply fails, and so does a rule that changes no result of the scenarios: it needs a
// scenario that it changes. In full, the first rule below is:
//
//   {
//     task: 'Part 2, Git colors of a selected file (#68)',
//     why: 'a focused list gives a selected file the color of the selection, not its Git color (iconlabel.css)…',
//     before: 'gitDecoration.modifiedResourceForeground / list.activeSelectionBackground',
//     after: {
//       label: 'gitDecoration.modifiedResourceForeground / list.inactiveSelectionBackground',
//       color: 'gitDecoration.modifiedResourceForeground',
//       on: ['list.inactiveSelectionBackground', 'sideBar.background', 'editor.background'],
//       minimum: 3,
//       information: false,
//     },
//   }
//
// When npm serves the next release, it becomes the reference, and these lists are emptied.

import type { Check } from '../src/audit.ts';
import type { UiTheme } from '../src/theme.ts';

/** A color key, or several in the order in which VS Code reads them: the first one that has a color gives it. */
export type Key = string | readonly string[];

/** A contrast check, described by what VS Code shows. */
export interface Measure {
  /** The label of the check: the one that it had, or a new one. */
  label: string;
  /** The color on top: a text, an icon, a border or a selection. */
  color: Key;
  /** The colors under it, the closest first. The last one is opaque, such as `editor.background`. */
  on: readonly Key[];
  /**
   * For a text that the terminal corrects: the contrast that the terminal gives it at least, 4.5 by default in every
   * theme type (`terminal.integrated.minimumContrastRatio`). The color measured is then the one that xterm.js makes of
   * the color above. It is not the minimum of the check, which is 7 in high contrast. Without it, no correction.
   */
  terminalContrast?: number;
  /**
   * For a text that VS Code itself draws partly transparent, whatever the theme: its opacity, in percent, such as 60 for
   * `opacity: 0.6` in a style sheet. The color measured is then the one that shows: the exact mix, rounded once for each
   * channel, the halves up, as on the screen. A color that is transparent in the theme keeps its own transparency too.
   */
  opacity?: number;
  /** The minimum, the same in every theme type or one for each, before the thresholds of a configuration. */
  minimum: number | Readonly<Record<UiTheme, number>>;
  /** Whether the result is given for information, and never a failure. */
  information: boolean;
}

/** A change of one check in the reports of general mode, made on purpose. */
export interface Rule {
  /** The task of the issue that makes it. */
  task: string;
  /** Why the result of the reference is not what VS Code shows. */
  why: string;
  /** The theme types where the check changes this way; every type by default. */
  types?: readonly UiTheme[];
  /** The label of the check in the reports of the reference. */
  before: string;
  /** What the check becomes, or null when it is removed. */
  after: Measure | null;
}

/**
 * What the warning about an exception says when it names nothing but the label that a check had in the reference: the
 * labels of the rules that replace it. The exception does not apply to the new check, whose colors are not the same.
 */
export const renamedCheck = (labels: readonly string[]): string => (
  `matches nothing: ${labels.map((label) => `"${label}"`).join(' or ')} replaces it in general mode, with other colors: fix its name or remove it`
);

/**
 * A text of the text and Markdown reports that changes on purpose, because a rule gives a kind of result that the
 * reference never gives: its functions write it as another kind. It is in the line of a theme that counts its checks, and
 * in no other place.
 */
export interface TextChange {
  /** The task of the issue that makes it. */
  task: string;
  /** Why the text of the reference does not fit these results. */
  why: string;
  /** Whether it is about a result: of a kind that the reference never gives. */
  about: (check: Check) => boolean;
  /**
   * A result of a kind that the reference gives, and that its functions write as they write those: the golden tests run
   * without npm, so the functions of the sources write it instead. `--compare` checks this with those of the reference.
   */
  like: Omit<Check, 'label'>;
  /** For the checks of a theme that has such a result: what the functions of the reference write, and what the sources write. */
  text: (checks: readonly Check[]) => { before: string; after: string };
}

export const TEXT_CHANGES: readonly TextChange[] = [];

const EDITOR = 'editor.background';
/** The backgrounds of the window, the closest first: a transparent one is on the background of the editor. */
const SIDE_BAR = ['sideBar.background', EDITOR];
const PANEL = ['panel.background', EDITOR];
const GUTTER = ['editorGutter.background', EDITOR];
/** The terminal has the background of the panel when it has none of its own. */
const TERMINAL = [['terminal.background', 'panel.background'], EDITOR];

/** A minimum for dark and light themes, and another one for high contrast themes. */
const minimums = (normal: number, highContrast: number): Measure['minimum'] => ({ vs: normal, 'vs-dark': normal, 'hc-black': highContrast, 'hc-light': highContrast });
const TEXT = minimums(4.5, 7);

/** The rules of a task: the label of each check in the reference, and what it measures now. It keeps its label by default. */
const rules = (task: string, why: string, checks: readonly (readonly [before: string, after: Pick<Measure, 'color' | 'on' | 'minimum'> & Partial<Measure>])[]): Rule[] => (
  checks.map(([before, after]) => ({ task: `Part 2, ${task} (#68)`, why, before, after: { label: before, information: false, ...after } }))
);

export const RULES: readonly Rule[] = [
  ...rules(
    'Git colors of a selected file',
    'a focused list gives a selected file the color of the selection, not its Git color (iconlabel.css): the Git color only shows on the selection of a list without the focus',
    ['modified', 'added', 'deleted', 'untracked', 'conflicting'].map((state) => `gitDecoration.${state}ResourceForeground`).map((color) => [
      `${color} / list.activeSelectionBackground`,
      { label: `${color} / list.inactiveSelectionBackground`, color, on: ['list.inactiveSelectionBackground', ...SIDE_BAR], minimum: 3 },
    ]),
  ),
  ...rules(
    'find widget',
    'the text found has the color that the theme gives to the current match, or to the other ones (findWidget.ts). Without it, the text keeps its own color, measured with the one of the editor as before',
    [
      ['Find: text / current match', { color: ['editor.findMatchForeground', 'editor.foreground'], on: ['editor.findMatchBackground', EDITOR], minimum: TEXT }],
      ['Find: text / other matches', { color: ['editor.findMatchHighlightForeground', 'editor.foreground'], on: ['editor.findMatchHighlightBackground', EDITOR], minimum: TEXT }],
    ],
  ),
  ...rules(
    'selected text of the terminal',
    'the minimum contrast of the terminal also corrects the selected text, on the selection, with both renderers of xterm.js (CellColorResolver.ts and TextureAtlas.ts, DomRendererRowFactory.ts)',
    [['Terminal: selected text', { color: ['terminal.selectionForeground', 'terminal.foreground'], on: ['terminal.selectionBackground', ...TERMINAL], terminalContrast: 4.5, minimum: TEXT }]],
  ),
  ...rules(
    'debug console',
    'the debug console is in the panel (debug.contribution.ts, viewPane.ts), not on the background of the terminal, and a text without a color of its own is foreground, not terminal.foreground',
    [
      ['Debug console: selection visible', { color: 'selection.background', on: PANEL, minimum: minimums(1.35, 2) }],
      ...['foreground', 'debugConsole.infoForeground', 'debugConsole.warningForeground', 'debugConsole.errorForeground', 'debugConsole.sourceForeground'].flatMap((color) => {
        const label = `Debug console: ${color.replace('debugConsole.', '')}`;
        return [[label, { color, on: PANEL, minimum: TEXT }], [`${label} selected`, { color, on: ['selection.background', ...PANEL], minimum: 4.5 }]] as const;
      }),
    ],
  ),
  ...rules(
    'gutter',
    'the gutter of the editor has its own background (margin.css), under the line numbers, the changes and the icon that runs a test',
    [
      ['Line numbers', { color: 'editorLineNumber.foreground', on: GUTTER, minimum: TEXT }],
      ['Active line number', { color: 'editorLineNumber.activeForeground', on: GUTTER, minimum: TEXT }],
      ...['added', 'modified', 'deleted'].map((change) => [`Indicator editorGutter.${change}Background`, { color: `editorGutter.${change}Background`, on: GUTTER, minimum: 3 }] as const),
      ['Testing: testing.runAction / editor', { color: 'testing.runAction', on: GUTTER, minimum: 3 }],
    ],
  ),
  ...rules(
    'Activity Bar icons',
    'these are the colors of icons, not of a text: 3:1 (WCAG 1.4.11), in high contrast too',
    ['activityBar.foreground', 'activityBar.inactiveForeground'].map((color) => [`${color} / activityBar.background`, { color, on: ['activityBar.background', EDITOR], minimum: 3 }]),
  ),
  ...rules(
    'transparent backgrounds',
    'a transparent side bar, panel or terminal is on the editor background, as everywhere else in the audit: 0.2.2 ignored its transparency under a selection, and read #00000000 as black',
    [
      ['Terminal: selection visible', { color: 'terminal.selectionBackground', on: TERMINAL, minimum: minimums(1.35, 3) }],
      ['Terminal: inactive selection visible', { color: 'terminal.inactiveSelectionBackground', on: TERMINAL, minimum: 1.25 }],
      ...['activeSelection', 'inactiveSelection', 'hover'].map((state) => [
        `list.${state}Foreground / list.${state}Background`, { color: `list.${state}Foreground`, on: [`list.${state}Background`, ...SIDE_BAR], minimum: TEXT },
      ] as const),
    ],
  ),
];

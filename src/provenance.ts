// How the maintainer report writes where a color and a minimum come from, from the details of a result (src/details.ts).
// A source says only what is certain: a default that reads several keys may keep one of them. Internal.

import { CRITERIA } from './details.ts';
import type { KeySource, Minimum, TracedColor } from './details.ts';
import { markdownText as text } from './presentation.ts';

export const count = (n: number, one: string, many = `${one}s`) => `${String(n)} ${n === 1 ? one : many}`;
/** `a`, `a and b`, `a, b and c`. */
export const list = (items: readonly string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1) ?? ''}`);
/** A key, a selector, a label or a color as code when nothing in it can end the code or the cell; otherwise as inert text. */
export const code = (value: string) => (/^[\w.+*:#>,()/ -]+$/.test(value) && value.trim() !== '' ? `\`${value}\`` : text(value));
/**
 * A name or a sentence of a theme as it is, when it has only letters, digits and common punctuation, which Markdown
 * leaves alone; otherwise as inert text. Not for the start of a line: `1. Name` would be a list.
 */
export const prose = (value: string) => (/^(?!\d+[.)])[\p{L}\p{N}][\p{L}\p{N} .,:;()'"+%=?!/-]*$/u.test(value) && !/www\.|\/\/|\bGH-\d/i.test(value) ? value : text(value));
/** The name of a file, without its folder. */
const fileName = (files: readonly string[], file: number) => code(files[file]?.split('/').at(-1) ?? '');

// ----- Colors

export function keyOrigin(source: KeySource, files: readonly string[]): string {
  switch (source.origin) {
    case 'theme': {
      const where = source.file === undefined || source.file === 0 ? 'set by the theme' : `set by ${fileName(files, source.file)}, which the theme includes`;
      return source.written === undefined ? where : `${where} as ${text(JSON.stringify(source.written))}, which VS Code reads as another color`;
    }
    case 'default':
    case 'derived': {
      const reads = (source.reads ?? []).filter((read) => read.color !== undefined);
      const from = source.contributed ? 'default of the extension' : 'default of VS Code';
      return reads.length === 0 ? from : `${from} that reads ${list(reads.map((read) => describe(read, files)))}`;
    }
    case 'none': return 'no color';
    case 'unset': return 'not set by the theme';
  }
}

/** The source of a color, such as `badge.background` (default of VS Code). */
export function describe({ source }: TracedColor, files: readonly string[]): string {
  switch (source.kind) {
    case 'key': return `${code(source.key)} (${keyOrigin(source, files)})`;
    case 'token': {
      if (!source.rule) return `no rule for ${code(source.scope)}`;
      const { name, selector, file } = source.rule;
      return `rule ${code(selector)} of \`tokenColors\`${name === undefined ? '' : `, “${prose(name)}”`}${file === undefined || file === 0 ? '' : `, in ${fileName(files, file)}`}`;
    }
    case 'semantic': return `rule ${code(source.selector)} of \`semanticTokenColors\`${source.file === undefined || source.file === 0 ? '' : `, in ${fileName(files, source.file)}`}`;
    case 'fallback': return source.missing.source.kind === 'token'
      ? `${describe(source.missing, files)}, so the text color, ${describe(source.used, files)}`
      : `${describe(source.missing, files)}, so ${source.by === 'vscode' ? 'VS Code shows' : 'the audit reads'} ${describe(source.used, files)}`;
    case 'composed': return `${describe(source.color, files)}, transparent (${code(source.color.color ?? '')}) on ${code(source.on.color ?? 'no color')}`;
    case 'terminal': return `${describe(source.color, files)}, moved by the terminal from ${code(source.color.color ?? '')}`;
  }
}

export const shown = (color: TracedColor, files: readonly string[]) => `${code(color.color?.toUpperCase() ?? 'none')} ${describe(color, files)}`;

/** The key that a check asks for, before any fallback; undefined for the color of a rule. */
export function asked({ source }: TracedColor): string | undefined {
  switch (source.kind) {
    case 'key': return source.key;
    case 'fallback': return asked(source.missing);
    case 'composed':
    case 'terminal': return asked(source.color);
    default: return undefined;
  }
}

export interface Root {
  id: string;
  name: string;
  key?: KeySource;
}

/**
 * The key or the rule that a color starts from, as far as it is certain: the search stops at a default that reads
 * several keys, which may keep only one of them.
 */
export function root(color: TracedColor): Root {
  const { source } = color;
  switch (source.kind) {
    case 'key': {
      const [only, ...others] = source.reads ?? [];
      return source.origin === 'derived' && only?.color !== undefined && others.length === 0 ? root(only) : { id: `key ${source.key}`, name: code(source.key), key: source };
    }
    case 'token': return source.rule ? { id: `token ${String(source.rule.index)}`, name: `rule ${code(source.rule.selector)} of \`tokenColors\`` } : { id: 'none', name: 'no rule' };
    case 'semantic': return { id: `semantic ${source.selector}`, name: `rule ${code(source.selector)} of \`semanticTokenColors\`` };
    case 'fallback': return root(source.used);
    case 'composed':
    case 'terminal': return root(source.color);
  }
}

/**
 * Who gives a color: the theme, in a key or a rule; a default that reads a color of the theme, or that VS Code shows in
 * its place (`derived`); or a default that reads none.
 */
export function owner({ source }: TracedColor): 'theme' | 'derived' | 'default' {
  const reads = (read: TracedColor): boolean => owner(read) !== 'default';
  switch (source.kind) {
    case 'key': return source.origin === 'theme' ? 'theme' : (source.reads ?? []).some(reads) ? 'derived' : 'default';
    case 'token':
    case 'semantic': return 'theme';
    case 'fallback': return owner(source.used) === 'default' ? 'default' : 'derived';
    case 'composed':
    case 'terminal': return owner(source.color);
  }
}

/** What each kind of source means for a change, only for the sources that these colors have. */
export function meanings(colors: readonly TracedColor[]): string[] {
  const kinds = new Set<string>();
  const visit = ({ source }: TracedColor): void => {
    switch (source.kind) {
      case 'key':
        kinds.add(source.origin);
        source.reads?.forEach(visit);
        break;
      case 'fallback':
        kinds.add(source.missing.source.kind === 'token' ? 'no rule' : 'fallback');
        visit(source.used);
        break;
      case 'composed':
      case 'terminal':
        kinds.add(source.kind);
        visit(source.color);
        break;
      default: kinds.add(source.kind);
    }
  };
  colors.forEach(visit);
  const all: [string, string][] = [
    ['theme', '**Set by the theme:** the value is in the file of the theme, or in one that it includes.'],
    ['default', '**Default of VS Code or of the extension:** the theme leaves this key out. A value in its `colors` would replace the default.'],
    ['derived', '**Default that reads other keys:** it may change with them. A value for the key itself would replace it.'],
    ['fallback', '**A key without a color:** the color comes from another key. A value for the first one would be used instead.'],
    ['token', '**Rule of `tokenColors`:** the one that gives this color, which may be less specific than another rule for the same scope.'],
    ['semantic', '**Rule of `semanticTokenColors`:** used when semantic highlighting is on.'],
    ['no rule', '**No rule:** a rule of `tokenColors` for this scope would give it a color of its own.'],
    ['composed', '**Transparent:** the color measured depends on the one under it too.'],
    ['terminal', '**Moved by the terminal:** VS Code changes the text of the terminal to reach a contrast of 4.5, by default. A user can change this setting.'],
  ];
  return all.filter(([kind]) => kinds.has(kind)).map(([, meaning]) => `- ${meaning}`);
}

// ----- Minimums

const CHOICES: Record<Minimum['policy'], string> = { wcag: '', project: 'choice of this project', strict: 'rule of strict mode', information: 'information' };
const RULES: Record<Minimum['policy'], string> = { wcag: '', project: 'rule of this project', strict: 'rule of strict mode', information: 'information' };

/** What a minimum refers to: `WCAG 1.4.3`, `WCAG 1.4.6, choice of this project`, `rule of this project`. */
export function reference({ policy, criterion }: Minimum): string {
  if (criterion === undefined) return RULES[policy];
  return policy === 'wcag' ? `WCAG ${criterion}` : `WCAG ${criterion}, ${CHOICES[policy]}`;
}

/** What each minimum is, once for the measures that use it. */
export function minimums(used: ReadonlySet<Minimum>): string[] {
  return [...used].map(({ value, criterion, policy, reason, undocumented }) => {
    const criterionName = criterion === undefined ? undefined : `${criterion} ${CRITERIA[criterion].name}, level ${CRITERIA[criterion].level}`;
    const what = policy === 'wcag' ? `WCAG ${criterionName ?? ''}: ${reason}` : `${RULES[policy]}${criterionName === undefined ? '' : `, with the value of WCAG ${criterionName}`}: ${reason}`;
    return `- **${String(value)}:** ${what}.${undocumented ? ' No written reason was found for this value.' : ''}`;
  });
}

# Accessibility review: Oracle Dark

This review measures the colors of this theme, compares them with the minimums that the audit uses, and says where they come from, to help its maintainers look at them. It is not a certification, it does not judge the design, and it asks for no change.

- **Theme:** Oracle Dark, dark, in `dark.json`.
- **Extension:** `vscode-theme-audit.vscode-theme-audit-oracle 0.0.0`.
- **Audited:** the theme file `dark.json`.
- **With:** vscode-theme-audit `0.2.1` and the colors of VS Code `1.147.0`, in general mode, without configuration.

## At a glance

| Kind of result | Total | Of which |
| --- | ---: | --- |
| Contrast ratios | 256 | 232 at or above the applied minimum<br>16 below it<br>8 with a color not resolved within the scope of the audit |
| Styles, for information | 7 | 0 given by the theme<br>7 not given |
| Pairs of colors to tell apart | 37 | 16 at or above 7 in every vision<br>21 below it in at least one |
| Pair × vision results | 148 | 64 at or above 7<br>84 below it |
| Syntax pairs without any color, for information | 21 | 0 at or above 7<br>21 below it |

Contrast ratios by area:

| Area | At or above | Below | Ignored | Not resolved |
| --- | ---: | ---: | ---: | ---: |
| Editor | 21 | 1 | 0 | 2 |
| Syntax | 28 | 0 | 0 | 0 |
| Terminal | 19 | 0 | 0 | 0 |
| Debug | 10 | 1 | 0 | 0 |
| Interface | 106 | 7 | 0 | 5 |
| Git | 25 | 4 | 0 | 0 |
| Tests | 7 | 0 | 0 | 0 |
| Chat | 7 | 3 | 0 | 1 |
| Notebooks | 9 | 0 | 0 | 0 |

## What already works well

- **The text of the editor:** 11.79:1, for a minimum of 4.5:1 (WCAG 1.4.3).
- **The text of the terminal:** 9.92:1, for a minimum of 4.5:1 (WCAG 1.4.3).
- **The cursor:** 7.23:1, for a minimum of 3:1 (WCAG 1.4.11).
- **The focus indicator:** 3.78:1, for a minimum of 3:1 (WCAG 1.4.11).
- **The syntax colors on the background of the editor:** all 14 reach their minimum. The lowest is 11.79:1, for a minimum of 4.5:1 (WCAG 1.4.3). 14 of them have the text color, since no rule colors them.
- **The errors, warnings, infos and changes in the gutter:** the 5 pairs are at or above 7 in normal vision and in each simulation. The smallest difference is 11.0.
- **The passed and failed tests:** their difference is at or above 7 in normal vision and in each simulation. The smallest difference is 8.0.
- **The lines of the Git graph:** the 10 pairs are at or above 7 in normal vision and in each simulation. The smallest difference is 11.6.
- **Every contrast ratio of these areas** was measured, and reaches its minimum: Syntax, Terminal, Tests and Notebooks.

These results reach the minimums that the audit applies. They do not say that the theme conforms to WCAG as a whole.

## Contrast opportunities

16 of the 248 contrast ratios measured are below the applied minimum. They are grouped by who gives the two colors. Checks that measure the same keys, with the same result, share a line.

### A color of the theme with a default (12)

A color of the theme meets a default of VS Code, or a default that reads colors of the theme.

| Check and measure | Text or element, then what is behind it |
| --- | --- |
| `Line numbers`<br>Editor: **4.32:1**, minimum 4.5:1<br>WCAG 1.4.3 | `#858585` `editorLineNumber.foreground` (default of VS Code)<br>`#1B2230` `editor.background` (set by the theme) |
| `Debug console: infoForeground selected`<br>Debug: **4.27:1**, minimum 4.5:1<br>WCAG 1.4.3 | `#59A4F9` `debugConsole.infoForeground` (default of VS Code that reads `editorInfo.foreground` (default of VS Code))<br>`#343C4D` `selection.background` (set by the theme), transparent (`#4C566A80`) on `#1B2230` |
| `activityBarBadge.foreground / activityBarBadge.background`<br>Interface: **2.08:1**, minimum 4.5:1<br>WCAG 1.4.3 | `#FFFFFF` `activityBarBadge.foreground` (default of VS Code)<br>`#8FBCBB` `activityBarBadge.background` (set by the theme) |
| `statusBarItem.remoteForeground / statusBarItem.remoteBackground`<br>Interface: **2.08:1**, minimum 4.5:1<br>WCAG 1.4.3 | `#FFFFFF` `statusBarItem.remoteForeground` (default of VS Code that reads `activityBarBadge.foreground` (default of VS Code))<br>`#8FBCBB` `statusBarItem.remoteBackground` (default of VS Code that reads `activityBarBadge.background` (set by the theme)) |
| `input.placeholderForeground / input.background`<br>Interface: **3.24:1**, minimum 4.5:1<br>WCAG 1.4.3 | `#7B7F86` `input.placeholderForeground` (default of VS Code that reads `foreground` (default of VS Code)), transparent (`#CCCCCC80`) on `#2A3140`<br>`#2A3140` `input.background` (set by `dark-base.json`, which the theme includes) |
| `gitDecoration.deletedResourceForeground / sideBar.background`<br>Git: **3.76:1**, minimum 4.5:1<br>WCAG 1.4.3 | `#C74E39` `gitDecoration.deletedResourceForeground` (default of VS Code)<br>`#151B26` `sideBar.background` (set by `dark-base.json`, which the theme includes) |
| `gitDecoration.deletedResourceForeground / list.activeSelectionBackground`<br>Git: **2.19:1**, minimum 3:1<br>rule of this project | `#C74E39` `gitDecoration.deletedResourceForeground` (default of VS Code)<br>`#3B4252` `list.activeSelectionBackground` (set by the theme) |
| `Inline chat: placeholder`<br>Chat: **3.24:1**, minimum 4.5:1<br>WCAG 1.4.3 | `#7B7F86` `inlineChatInput.placeholderForeground` (default of VS Code that reads `input.placeholderForeground` (default of VS Code that reads `foreground` (default of VS Code))), transparent (`#CCCCCC80`) on `#2A3140`<br>`#2A3140` `inlineChatInput.background` (default of VS Code that reads `input.background` (set by `dark-base.json`, which the theme includes)) |
| `Git graph: line 3`<br>Git: **2.85:1**, minimum 3:1<br>WCAG 1.4.11 | `#994F00` `scmGraph.foreground3` (default of VS Code)<br>`#151B26` `sideBar.background` (set by `dark-base.json`, which the theme includes) |
| `Git graph: scmGraph.historyItemHoverDeletionsForeground / hover`<br>Git: **3.14:1**, minimum 4.5:1<br>WCAG 1.4.3 | `#C74E39` `scmGraph.historyItemHoverDeletionsForeground` (default of VS Code)<br>`#232A38` `editorHoverWidget.background` (default of VS Code that reads `editorWidget.background` (set by `dark-base.json`, which the theme includes)) |
| `Agent sessions: placeholder`<br>Chat: **3.24:1**, minimum 4.5:1<br>WCAG 1.4.3 | `#7B7F86` `agentsChatInput.placeholderForeground` (default of VS Code that reads `input.placeholderForeground` (default of VS Code that reads `foreground` (default of VS Code))), transparent (`#CCCCCC80`) on `#2A3140`<br>`#2A3140` `agentsChatInput.background` (default of VS Code that reads `input.background` (set by `dark-base.json`, which the theme includes)) |
| `Agent sessions: badges`<br>Chat: **2.08:1**, minimum 4.5:1<br>WCAG 1.4.3 | `#FFFFFF` `agentsBadge.foreground` (default of VS Code that reads `activityBarBadge.foreground` (default of VS Code))<br>`#8FBCBB` `agentsBadge.background` (default of VS Code that reads `activityBarBadge.background` (set by the theme)) |

**Suggested next step:** check whether the default suits the color next to it. A value for its key, in the `colors` of the theme, would replace it.

### Two defaults of VS Code (4)

The theme sets neither color: these measures describe what VS Code shows with the theme, not a choice of its authors.

| Check and measure | Text or element, then what is behind it |
| --- | --- |
| `activityBar.inactiveForeground / activityBar.background`<br>Interface: **3.42:1**, minimum 4.5:1<br>WCAG 1.4.3 | `#858585` `activityBar.inactiveForeground` (default of VS Code that reads `activityBar.foreground` (default of VS Code)), transparent (`#FFFFFF66`) on `#333333`<br>`#333333` `activityBar.background` (default of VS Code) |
| `statusBar.debuggingForeground / statusBar.debuggingBackground`<br>Interface: **3.81:1**, minimum 4.5:1<br>WCAG 1.4.3 | `#FFFFFF` `statusBar.debuggingForeground` (default of VS Code that reads `statusBar.foreground` (default of VS Code))<br>`#CC6633` `statusBar.debuggingBackground` (default of VS Code) |
| `titleBar.inactiveForeground / titleBar.inactiveBackground`<br>Interface: **3.92:1**, minimum 4.5:1<br>WCAG 1.4.3 | `#8D8E90` `titleBar.inactiveForeground` (default of VS Code that reads `titleBar.activeForeground` (default of VS Code)), transparent (`#CCCCCC99`) on `#2F3237`<br>`#2F3237` `titleBar.inactiveBackground` (default of VS Code that reads `titleBar.activeBackground` (default of VS Code)), transparent (`#3C3C3C99`) on `#1B2230` |
| `Command center: text (inactive window)`<br>Interface: **3.92:1**, minimum 4.5:1<br>WCAG 1.4.3 | `#8D8E90` `commandCenter.inactiveForeground` (default of VS Code that reads `titleBar.inactiveForeground` (default of VS Code that reads `titleBar.activeForeground` (default of VS Code))), transparent (`#CCCCCC99`) on `#2F3237`<br>`#2F3237` `titleBar.inactiveBackground` (default of VS Code that reads `titleBar.activeBackground` (default of VS Code)), transparent (`#3C3C3C99`) on `#1B2230` |

**Suggested next step:** decide whether the theme is meant to cover these places. If it is, a value for one of the two keys would replace its default.

### Before changing a color

Several of these measures start from the same key or rule. Changing it acts on each of them, and on every other place that uses it. It may not be enough for any of them.

- `activityBarBadge.foreground` (default of VS Code): the text or element of 3; 2 of them through another key.
- `activityBarBadge.background` (set by the theme): behind 3; 2 of them through another key.
- `titleBar.activeForeground` (default of VS Code): the text or element of 2; each time through another key.
- `titleBar.activeBackground` (default of VS Code): behind 2; each time through another key.
- `foreground` (default of VS Code): the text or element of 3; each time through another key.
- `input.background` (set by `dark-base.json`, which the theme includes): behind 3; 2 of them through another key.
- `gitDecoration.deletedResourceForeground` (default of VS Code): the text or element of 2.
- `sideBar.background` (set by `dark-base.json`, which the theme includes): behind 2.

**Suggested next step:** before changing a shared key, look at the other places that use it, then check the result in VS Code, in each state of the interface concerned.

## Color distinction observations

The audit compares 37 pairs of colors, and applies a minimum CIEDE2000 difference of 7. It is a rule of this project: WCAG does not ask that syntax colors differ from each other. A simulation is a calculation: it does not show that a person confuses two colors.

| Vision | Models compared | Pairs measured | At or above 7 | Below | Ignored |
| --- | --- | ---: | ---: | ---: | ---: |
| Normal vision | none | 37 | 16 | 21 | 0 |
| Protanopia, simulated | Machado 2009, Brettel 1997, Viénot 1999 | 37 | 16 | 21 | 0 |
| Deuteranopia, simulated | Machado 2009, Brettel 1997, Viénot 1999 | 37 | 16 | 21 | 0 |
| Tritanopia, simulated | Brettel 1997 | 37 | 16 | 21 | 0 |

21 pairs below 7 in at least one vision.

- **keyword, function, string, number, class, comment and variable** have one color, `#D8DEE9`: no rule of `tokenColors` colors them, so VS Code gives them the text color, `editor.foreground` (set by the theme). Their difference is 0 in normal vision and in each simulation, for these 21 pairs: `keyword / function`, `keyword / string`, `keyword / number`, `keyword / class`, `keyword / comment`, `keyword / variable`, `function / string`, `function / number`, `function / class`, `function / comment`, `function / variable`, `string / number`, `string / class`, `string / comment`, `string / variable`, `number / class`, `number / comment`, `number / variable`, `class / comment`, `class / variable`, `comment / variable`.

**Suggested next step:** decide which of these distinctions matter for the design. Where one does, check whether something else already gives the same information, such as a style, an icon, a position or the syntax itself, and look at the result in VS Code.

## Additional observations

- **Styles not given by the theme (7):** `Style (WCAG 1.4.1): comment in italic`, `Style (WCAG 1.4.1): invalid code underlined`, `Style (WCAG 1.4.1): deprecated code struck through`, `Style (WCAG 1.4.1): link underlined`, `Style (WCAG 1.4.1): Markdown heading in bold`, `Style (WCAG 1.4.1): Markdown bold in bold`, `Style (WCAG 1.4.1): Markdown italic in italic`. WCAG 1.4.1 asks that color is not the only way to give an information. It asks for none of these styles: the syntax, or VS Code itself, may already give it. They are information.
- **Colors not resolved within the scope of the audit (8):** `Find: border of the current match`, `Occurrences: border`, `sideBar.foreground / sideBar.background`, `list.inactiveSelectionForeground / list.inactiveSelectionBackground`, `list.hoverForeground / list.hoverBackground`, `sideBarSectionHeader.foreground / sideBarSectionHeader.background`, `inputValidation.errorForeground / inputValidation.errorBackground`, `Agent sessions: panel text`. Neither the theme, the defaults of VS Code nor the extension give them, but a view may choose one in its own code. They are information.
- **Syntax pairs below 7 without any color (21):** `keyword / function` 0.0, `keyword / string` 0.0, `keyword / number` 0.0, `keyword / class` 0.0, `keyword / comment` 0.0, `keyword / variable` 0.0, `function / string` 0.0, `function / number` 0.0, `function / class` 0.0, `function / comment` 0.0, `function / variable` 0.0, `string / number` 0.0, `string / class` 0.0, `string / comment` 0.0, `string / variable` 0.0, `number / class` 0.0, `number / comment` 0.0, `number / variable` 0.0, `class / comment` 0.0, `class / variable` 0.0, `comment / variable` 0.0. Only the lightness is compared, as an approximation of achromatopsia. They are information.

## Understanding the findings

- **A measure** is a calculation on two colors: a contrast ratio of WCAG 2, from 1:1 to 21:1, or a color difference. It is the same for every reader of this review.
- **A reference of WCAG** is the success criterion whose value the audit uses: 4.5:1 for text (1.4.3, level AA), 3:1 for indicators, borders, icons and lines (1.4.11, level AA), 7:1 for enhanced contrast (1.4.6, level AAA). The audit did not study whether each criterion applies to each place of VS Code: a measure below one of them is not a proof that the theme does not conform to WCAG.
- **A choice or a rule of this project** is not a requirement of WCAG. Asking for 7:1 for the text of high contrast themes is a choice; the minimums of selections and the CIEDE2000 difference of 7 are rules. For some of them, [no written reason was found](https://github.com/mickaellherminez/vscode-theme-audit/blob/main/docs/checks.md#where-the-minimums-come-from).
- **A rule of strict mode** comes from 365 Day & Night, the themes that this audit was first written for. It asks for more than the general mode, and for things that only these themes need.
- **A configured value** replaces a minimum of the audit in this review. The measure does not change, and the minimum of the audit is given next to it.
- **Information** never counts in the technical result.

The minimums of the contrast opportunities, before the configuration:

- **4.5:** WCAG 1.4.3 Contrast (Minimum), level AA: text.
- **3:** rule of this project: a selected file keeps the color of its Git state, which must stay visible on the selection. No written reason was found for this value.
- **3:** WCAG 1.4.11 Non-text Contrast, level AA: indicator, border, icon or line.

The sources of their colors, and what they mean for a change:

- **Set by the theme:** the value is in the file of the theme, or in one that it includes.
- **Default of VS Code or of the extension:** the theme leaves this key out. A value in its `colors` would replace the default.
- **Default that reads other keys:** it may change with them. A value for the key itself would replace it.
- **Transparent:** the color measured depends on the one under it too.

## Methodology and limitations

- **Colors:** resolved from the files of the theme, as VS Code `1.147.0` (commit `8a14f0cc1b`) reads them, with its defaults and those of the extension. Another version can have other defaults.
- **Transparency:** a transparent color is composed on the one under it, at its default place. A highlighted line, a selection or a moved view can put another color under it.
- **Syntax:** each category is the color of one representative TextMate scope, and the semantic rules are measured when the theme enables them. Real code has more scopes, and grammars differ.
- **Terminal:** its text is measured after the minimum contrast of VS Code (4.5 by default), except the selected text.
- **Color vision:** the simulations are models of dichromacy, the complete forms of color blindness. They disagree with each other, and the closest result counts. The partial forms, which are more frequent, are not evaluated.
- **Minimums of this project:** the CIEDE2000 difference of 7 was chosen from the measures of one family of themes, not from a study of perception. [Where the minimums come from](https://github.com/mickaellherminez/vscode-theme-audit/blob/main/docs/checks.md#where-the-minimums-come-from).
- **Not covered:** tests with people, the rendering of a window, fonts and antialiasing, the settings of a user, other extensions, and what the extension changes when it runs.

## Technical audit result

The result that the same audit gives to a program, such as a CI. It counts every result below its applied minimum. It is not a verdict on the theme.

- **Status:** FAIL, exit code 1, the same for every profile.
- **Themes:** 1, 1 with failures, 0 that cannot be read.
- **Failures:** 100: 16 failed checks, 84 pair–vision results under the minimum.

## Reproducing this review

```sh
npx vscode-theme-audit@0.2.1 path/to/dark.json --profile maintainer > review.md
npx vscode-theme-audit@0.2.1 path/to/dark.json --json > audit.json  # every measure, for a program
```

- Replace `path/to` with the folder where the files are. The same files are needed: a name or a version does not prove that they are.
- `dark.json`: no fingerprint. One for a file would not cover the ones that it includes, nor the extension.
- The last digits of the measures in the JSON report can differ between versions of Node.js and systems.

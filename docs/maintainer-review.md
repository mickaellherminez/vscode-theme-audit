# The maintainer review

`--profile maintainer` writes the result of an audit for the people who make a theme. The audit is the same as with the other reports: the same checks, minimums and exit code. Only the report changes. [A real review](maintainer-review-example.md), of a test theme of this repository, shows each part.

```sh
vscode-theme-audit path/to/my-extension --profile maintainer > review.md          # every theme of an extension
vscode-theme-audit path/to/themes/my-theme.json --profile maintainer > review.md  # one theme, for a shorter review
vscode-theme-audit open-vsx:publisher.name --profile maintainer > review.md       # a published extension
```

`--strict` and `--config` work as with the other reports. The review is in Markdown only: `--profile maintainer` with `--json`, `--format json` or `--format text` is an error, and `--json` alone gives every measure, for a program.

## What it is, and what it is not

It measures colors, says where they come from, and suggests what to look at. It is not a certification and not a judgment of the design. It has no score, no severity and no suggested color, and it asks for no change: the maintainers know what their theme is for.

A measure below a minimum is not a proof that the theme does not conform to WCAG: the audit did not study whether each criterion applies to each place of VS Code. A theme that reaches every minimum is not accessible for that reason alone either.

## Its parts

With several themes, a table gives them with a number, and each theme has the first five parts. The others are common.

| Part | What it gives |
| --- | --- |
| At a glance | How many results of each kind: contrast ratios, styles, pairs of colors, results of a pair in a vision, and, in strict mode, color differences and the keys and rules that must be there. Each kind says how many are at or above the minimum, below it, ignored, or not measured. Their totals never mix |
| What already works well | Main measures that reach their minimum (text, cursor, focus...), and groups where each result was measured and reaches it. An area with one result ignored or not measured is not there |
| Contrast opportunities | Each contrast ratio below its minimum, with the two colors measured and their sources, in three groups: two colors of the theme, a color of the theme with a default of VS Code, two defaults of VS Code. Then the keys and rules that several of them start from |
| Color distinction observations | The pairs below the minimum CIEDE2000 difference, with each of their results: normal vision, and protanopia, deuteranopia and tritanopia, simulated. The pairs that one rule explains, or the absence of any rule, are together |
| Additional observations | Styles, colors that were not resolved or that the theme does not set, what the configuration ignores with its reasons, syntax colors without any color, and the color differences of strict mode |
| Variety between the themes | Strict mode only: the comparison of the themes of one type |
| Understanding the findings | What a measure, a reference of WCAG, a rule of this project, a rule of strict mode and a configured value are, and what each minimum and source of the review means |
| Methodology and limitations | How the colors are resolved and compared, and what the audit does not cover |
| Technical audit result | The status, the exit code and what they count, as in a CI, with the warnings |
| Reproducing this review | The commands for the same review, and what each SHA-256 covers |

## How to read a source

`#7B7F86` `input.placeholderForeground` (default of VS Code that reads `foreground` (default of VS Code)), transparent (`#CCCCCC80`) on `#2A3140`

The color measured is `#7B7F86`. The theme does not set `input.placeholderForeground`. Its default is transparent, and reads `foreground`, which the theme does not set either. It was composed on `#2A3140`, what is behind it.

A source says only what the audit knows. A default can read several keys and keep one of them: it gives the keys, not which one counted. Two colors that are the same do not have one cause for that reason: the review says that results go together only when their sources prove it.

## Sharing it

A review has the names of the themes, files and extension, without the folders of the computer that ran the audit. The reasons of a configuration, its warnings and the names that a theme gives are in it, as inert text. It can be long, up to more than 1 MB for an extension with many themes: attach the file instead of pasting it in an issue.

# GitHub Theme for OpenIDEA

GitHub's nine functional colour themes for [OpenIDEA](https://github.com/l0ng-ai/openidea),
generated from [`@primer/primitives`](https://github.com/primer/primitives).

The plugin is data only: `plugin.toml` plus JSON theme files. No WebAssembly, no
capabilities, nothing to compile at install time.

## Variants

| Theme | Kind | Primer key |
|---|---|---|
| GitHub Light | light | `light` |
| GitHub Light High Contrast | light | `light_high_contrast` |
| GitHub Light Colorblind | light | `light_colorblind` |
| GitHub Light Tritanopia | light | `light_tritanopia` |
| GitHub Dark | dark | `dark` |
| GitHub Dark Dimmed | dark | `dark_dimmed` |
| GitHub Dark High Contrast | dark | `dark_high_contrast` |
| GitHub Dark Colorblind | dark | `dark_colorblind` |
| GitHub Dark Tritanopia | dark | `dark_tritanopia` |

## Install

### From a release

Download `fforfachriza.github-theme-<version>.oiplugin` from the
[releases](https://github.com/FForFachriza/openidea-github-theme/releases), then
open **Settings › Plugins › ⚙ › Install Plugin from Disk…** and pick the file.
Apply the theme under **Settings › Appearance**.

### From this checkout

The `github-theme/` directory is the package. Link it into a project's dev
plugins and use **Reload Plugins**:

```sh
mkdir -p <project>/.openidea/plugins
ln -s "$PWD/github-theme" <project>/.openidea/plugins/github-theme
```

Or link it with the host tool and reload plugins in OpenIDEA:

```sh
openidea-plugin link github-theme
```

## Screenshots

| GitHub Dark | GitHub Light |
|---|---|
| ![GitHub Dark](screenshots/github-dark.png) | ![GitHub Light](screenshots/github-light.png) |
| ![Diff in GitHub Dark](screenshots/github-dark-diff.png) | ![Diff in GitHub Light](screenshots/github-light-diff.png) |
| ![Terminal in GitHub Dark](screenshots/github-dark-terminal.png) | ![Terminal in GitHub Light](screenshots/github-light-terminal.png) |
| ![Dialog in GitHub Dark](screenshots/github-dark-dialog.png) | ![Dialog in GitHub Light](screenshots/github-light-dialog.png) |

| GitHub Dark Dimmed | GitHub Dark High Contrast |
|---|---|
| ![GitHub Dark Dimmed](screenshots/github-dark-dimmed.png) | ![GitHub Dark High Contrast](screenshots/github-dark-high-contrast.png) |

| GitHub Dark Colorblind | GitHub Dark Tritanopia |
|---|---|
| ![GitHub Dark Colorblind](screenshots/github-dark-colorblind.png) | ![GitHub Dark Tritanopia](screenshots/github-dark-tritanopia.png) |

| GitHub Light High Contrast | GitHub Light Colorblind | GitHub Light Tritanopia |
|---|---|---|
| ![GitHub Light High Contrast](screenshots/github-light-high-contrast.png) | ![GitHub Light Colorblind](screenshots/github-light-colorblind.png) | ![GitHub Light Tritanopia](screenshots/github-light-tritanopia.png) |

The screenshots are the OpenIDEA workbench with the generated tokens applied to
sample files; they are not mockups. Regenerate them with `pnpm screenshots`, which
needs an OpenIDEA checkout with its dependencies and Playwright's Chromium.

## How it works

`src/generate.js` reads Primer's Figma theme dumps, maps them onto the CSS
variables in OpenIDEA's `src/styles/tokens.css`, and writes:

- `github-theme/plugin.toml` — the manifest, one `[[contributes.themes]]` per variant;
- `github-theme/themes/<variant>.theme.json` — 154 UI tokens (153 official plus the primary-button base);
- `github-theme/themes/<variant>.scheme.json` — 169 editor/syntax/ANSI tokens (167 official plus two italic switches).

The split and group comments follow OpenIDEA's Harbor Night example so the files
stay easy to edit by hand. Primer's functional tokens already encode the
light/dark, high-contrast, colourblind and tritanopia differences, so the mapping
is shared by all nine variants.

A few deliberate choices:

- The selected tab uses an accent tint and border. OpenIDEA outlines the whole tab,
  and GitHub's orange underline colour looks like an error when drawn as a box.
- Plain variables use the default text colour; orange is kept for parameters.
- Gutter change markers use solid colours, because Primer's `*-muted` fills are
  almost invisible at that width.
- High Contrast editor guides (gutter, indent, right margin) are toned down so they
  do not outshine the code. Control borders keep Primer's full contrast.
- Dark Dimmed lightens links and status colours just enough to reach 4.5:1. Every
  other variant uses Primer's exact values for them.
- `--bg-button-primary` is added explicitly: `tokens.css` normally derives it from
  `--accent`, which would make GitHub's primary button blue instead of green.
- Comments, doc comments and docstrings are upright: GitHub does not italicise them.
- `--bg-frame` is `bgColor/muted` and `--bg-island` is `bgColor/default`, which
  keeps OpenIDEA's floating panels distinguishable without losing GitHub's flat
  surface colours.

## Development

```sh
pnpm install
pnpm build      # regenerate github-theme/
pnpm test       # unit tests, including generator determinism
pnpm validate   # token completeness, value syntax, WCAG contrast
```

`pnpm validate` imports the token parser from an OpenIDEA checkout and checks all
323 tokens for all nine variants. It defaults to `~/Projects/openidea`; set
`OPENIDEA_DIR` to point elsewhere:

```sh
OPENIDEA_DIR=/path/to/openidea pnpm validate
```

The high-contrast variants must reach 7:1 for main text and syntax colours; the
other variants 4.5:1. Muted pairs (comments, line numbers and similar) are
reported as warnings rather than failures, matching GitHub's own low-contrast
metadata colours. UI text pairs, change markers and editor guides are checked too.

### Publishing

Signing and packaging use the host tool:

```sh
openidea-plugin pack github-theme --key ~/.config/openidea/fforfachriza.key --publisher fforfachriza
openidea-plugin check fforfachriza.github-theme-0.2.0.oiplugin
```

The private key stays outside the repository (`*.key` is ignored). The community
registry entry lives in `l0ng-ai/openidea-plugins`; see the
[publishing guide](https://github.com/l0ng-ai/openidea/blob/main/docs/en/plugins/publishing/marketplace.mdx).

## Project layout

```
src/
  tokens.js           load and flatten Primer's Figma theme JSON
  color.js            hex/alpha/mix, WCAG luminance and contrast
  variants.js         the nine variants
  mapping/ui.js       Primer -> 154 UI tokens
  mapping/scheme.js   Primer -> 169 scheme tokens
  jsonc.js            read JSON with comments
  generate.js         write themes/*.json and plugin.toml
scripts/validate.js   check against OpenIDEA's tokens.css
scripts/screenshots.js  capture screenshots/ from the workbench
test/                 vitest
github-theme/         the installable plugin package
```

## Credits

Colour data and mapping decisions are based on
[`@primer/primitives`](https://github.com/primer/primitives),
[`primer/github-vscode-theme`](https://github.com/primer/github-vscode-theme) and
[`PyaeSoneAungRgn/github-zed-theme`](https://github.com/PyaeSoneAungRgn/github-zed-theme),
all MIT licensed. The GitHub mark is from GitHub Octicons. The file layout follows
OpenIDEA's Apache-2.0 Harbor Night example. See [NOTICE](NOTICE).

## License

MIT © 2026 Dimas Avrian F. See [LICENSE](LICENSE).

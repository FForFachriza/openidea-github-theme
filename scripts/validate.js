#!/usr/bin/env node
/**
 * Validate the generated plugin against the IDE's own token list:
 *  1. every UI token and every scheme token is present, and nothing else;
 *  2. values are CSS values the theme loader accepts;
 *  3. `kind` matches the luminance of `--bg-app`;
 *  4. main text and syntax colours meet WCAG AA (AAA for high-contrast themes);
 *  5. UI text pairs, change markers and editor guides stay within their limits;
 *  6. the manifest matches package.json and every file it names exists.
 *
 * `OPENIDEA_DIR` points at an OpenIDEA checkout (default ~/Projects/openidea).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseColor, relativeLuminance, composite, contrast } from "../src/color.js";
import { parseJsonc } from "../src/jsonc.js";
import { VARIANTS } from "../src/variants.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "github-theme", "themes");
const OPENIDEA_DIR = process.env.OPENIDEA_DIR ?? path.join(os.homedir(), "Projects", "openidea");
const BAD_VALUE = /[;{}<>\\\n\r]|url\(|image\(|@import|expression\(/i;
const TOKEN_NAME = /^--[a-z0-9-]+$/;

const MAIN_SYNTAX = [
  "--syn-keyword",
  "--syn-string",
  "--syn-type",
  "--syn-function",
  "--syn-function-call",
  "--syn-number",
  "--syn-variable",
  "--syn-property",
  "--syn-constant",
  "--syn-tag",
  "--syn-attribute",
  "--syn-builtin",
  "--syn-regexp",
  "--syn-escape",
  "--syn-markup-heading",
  "--syn-markup-code",
  "--syn-invalid",
  "--syn-param",
  "--syn-self",
  "--syn-predefined",
  "--syn-annotation",
  "--syn-decorator",
  "--syn-todo",
  "--syn-link",
];

const MUTED = ["--syn-comment", "--syn-doc-comment", "--fg-line-number"];

/** One extra UI token: OpenIDEA derives it from --accent, but GitHub's primary button is green. */
const EXTRA_UI = new Set(["--bg-button-primary"]);

/** The host slants doc comments and docstrings unless a theme sets these; GitHub does not. */
const EXTRA_SCHEME = new Set(["--syn-doc-comment-italic", "--syn-docstring-italic"]);

/** Text over its own background: 4.5:1 in every variant. */
const UI_TEXT = [
  ["--fg-button-primary", "--bg-button-primary"],
  ["--fg-button-primary", "--bg-message-dialog-primary"],
  ["--fg-on-accent", "--accent"],
  ["--fg-tooltip", "--bg-tooltip"],
  ["--fg-counter", "--bg-counter"],
  ["--fg-search-match", "--bg-search-match-current"],
  ["--fg-list-match", "--bg-list-match"],
  ["--fg", "--bg-tree-selected"],
  ["--fg", "--bg-tab-selected"],
  ["--fg", "--db-heatmap-low"],
  ["--fg", "--db-heatmap-high"],
  ...["--link", "--danger", "--warning", "--success", "--info"].flatMap((fg) => [
    [fg, "--bg-island"],
    [fg, "--bg-popup"],
  ]),
];

/** Thin change markers need 3:1, the WCAG minimum for non-text. */
const MARKERS = ["--gutter-modified", "--gutter-added", "--gutter-deleted"];
/** Guides are decoration; above this they compete with the code. */
const GUIDES = ["--border-gutter", "--border-indent-guide", "--border-right-margin", "--border-doc-comment-guide"];
const GUIDE_MAX = 3.5;
const MAX_ICON_BYTES = 16 * 1024;

async function loadTokenSets() {
  const tokensTs = path.join(OPENIDEA_DIR, "scripts", "theme", "tokens.ts");
  if (!fs.existsSync(tokensTs)) throw new Error(`no token parser at ${tokensTs} (set OPENIDEA_DIR)`);
  const mod = await import(pathToFileURL(tokensTs).href);
  const css = fs.readFileSync(path.join(OPENIDEA_DIR, "src", "styles", "tokens.css"), "utf8");
  return mod.tokenSets(mod.themeTokenGroups(css));
}

const failures = [];
const warnings = [];
const fail = (message) => failures.push(message);
const warn = (message) => warnings.push(message);

function sameKeys(label, actual, expected) {
  const a = new Set(Object.keys(actual));
  const e = new Set(expected);
  const missing = [...e].filter((k) => !a.has(k));
  const extra = [...a].filter((k) => !e.has(k));
  if (missing.length) fail(`${label}: missing ${missing.length} token(s): ${missing.join(", ")}`);
  if (extra.length) fail(`${label}: unknown ${extra.length} token(s): ${extra.join(", ")}`);
}

function checkValues(label, tokens) {
  for (const [name, value] of Object.entries(tokens)) {
    if (!TOKEN_NAME.test(name) || name.length > 64) {
      fail(`${label}: invalid token name ${JSON.stringify(name)}`);
    }
    if (typeof value !== "string" || value.trim() === "") {
      fail(`${label}: ${name} is not a non-empty string`);
    } else if (value.length > 256) {
      fail(`${label}: ${name} is longer than 256 characters`);
    } else if (BAD_VALUE.test(value)) {
      fail(`${label}: ${name} has a rejected value ${JSON.stringify(value)}`);
    }
  }
}

function checkContrast(label, foreground, background, minimum, muted = false) {
  const fg = parseColor(foreground);
  const bg = parseColor(background);
  if (!fg || !bg) {
    fail(`${label}: cannot parse ${foreground} over ${background}`);
    return;
  }
  const ratio = contrast(fg, bg);
  if (ratio + 1e-9 < minimum) {
    const line = `${label}: ${foreground} on ${background} is ${ratio.toFixed(2)}:1 (needs ${minimum}:1)`;
    if (muted) warn(line);
    else fail(line);
  }
}

function checkUi(label, tokens) {
  const island = tokens["--bg-island"];
  const over = (name) => composite(tokens[name], island);
  for (const [fg, bg] of UI_TEXT) {
    const ratio = contrast(tokens[fg], over(bg));
    if (ratio < 4.5) fail(`${label}: ${fg} on ${bg} is ${ratio.toFixed(2)}:1 (needs 4.5:1)`);
  }
  // Primer's own hover green is lighter than AA allows; keep GitHub's colour and report it.
  const hover = contrast(tokens["--fg-button-primary"], over("--bg-button-primary-hover"));
  if (hover < 4.5) warn(`${label}: --fg-button-primary on --bg-button-primary-hover is ${hover.toFixed(2)}:1 (needs 4.5:1)`);
  for (const name of MARKERS) {
    const ratio = contrast(tokens[name], island);
    if (ratio < 3) fail(`${label}: ${name} is ${ratio.toFixed(2)}:1 (needs 3:1)`);
  }
  for (const name of GUIDES) {
    const ratio = contrast(tokens[name], island);
    if (ratio > GUIDE_MAX) fail(`${label}: ${name} is ${ratio.toFixed(2)}:1 (at most ${GUIDE_MAX}:1)`);
  }
}

function checkManifest() {
  const plugin = path.join(ROOT, "github-theme");
  const manifest = fs.readFileSync(path.join(plugin, "plugin.toml"), "utf8");
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  const version = /^version = "(.*)"$/m.exec(manifest)?.[1];
  if (version !== pkg.version) fail(`plugin.toml version is ${version}, package.json is ${pkg.version}`);
  for (const [, file] of manifest.matchAll(/^(?:path|editor-scheme|icon) = "(.*)"$/gm)) {
    if (!fs.existsSync(path.join(plugin, file))) fail(`plugin.toml names a missing file: ${file}`);
  }
  const icon = path.join(plugin, "icon.svg");
  if (fs.existsSync(icon) && fs.statSync(icon).size > MAX_ICON_BYTES) fail("icon.svg is larger than 16 KiB");
}

async function main() {
  checkManifest();
  const sets = await loadTokenSets();
  const themeFiles = fs.readdirSync(OUT).filter((f) => f.endsWith(".theme.json"));
  const schemeFiles = fs.readdirSync(OUT).filter((f) => f.endsWith(".scheme.json"));
  if (themeFiles.length !== VARIANTS.length || schemeFiles.length !== VARIANTS.length) {
    fail(`expected ${VARIANTS.length} theme and scheme files, found ${themeFiles.length} and ${schemeFiles.length}`);
  }

  for (const variant of VARIANTS) {
    const themeFile = path.join(OUT, `${variant.id}.theme.json`);
    const schemeFile = path.join(OUT, `${variant.id}.scheme.json`);
    if (!fs.existsSync(themeFile) || !fs.existsSync(schemeFile)) {
      fail(`${variant.id}: missing generated file`);
      continue;
    }

    const theme = parseJsonc(fs.readFileSync(themeFile, "utf8"));
    const scheme = parseJsonc(fs.readFileSync(schemeFile, "utf8"));
    const label = variant.id;

    if (theme.id !== variant.id) fail(`${label}: theme id is ${theme.id}`);
    if (theme.name !== variant.name) fail(`${label}: theme name is ${theme.name}`);
    if (scheme.name !== variant.name) fail(`${label}: scheme name is ${scheme.name}`);
    if (theme.kind !== variant.kind) fail(`${label}: kind is ${theme.kind}, expected ${variant.kind}`);
    if (!theme.tokens || !scheme.tokens) {
      fail(`${label}: missing tokens object`);
      continue;
    }

    sameKeys(`${label} theme`, theme.tokens, [...sets.ui, ...EXTRA_UI]);
    sameKeys(`${label} scheme`, scheme.tokens, [...sets.scheme, ...EXTRA_SCHEME]);
    checkValues(`${label} theme`, theme.tokens);
    checkValues(`${label} scheme`, scheme.tokens);

    const bgApp = theme.tokens["--bg-app"];
    const bg = parseColor(bgApp);
    if (!bg) fail(`${label}: --bg-app is not a colour: ${bgApp}`);
    else {
      const expected = relativeLuminance(bg) < 0.5 ? "dark" : "light";
      if (expected !== theme.kind) fail(`${label}: --bg-app ${bgApp} looks ${expected}, kind is ${theme.kind}`);
    }

    const bgIsland = theme.tokens["--bg-island"];
    const bgEditor = theme.tokens["--bg-editor"] ?? bgIsland;
    const minimum = variant.id.includes("high-contrast") ? 7 : 4.5;

    checkContrast(`${label} --fg`, theme.tokens["--fg"], bgIsland, minimum);
    checkContrast(`${label} --fg-editor`, scheme.tokens["--fg-editor"], bgEditor, minimum);
    for (const name of MAIN_SYNTAX) {
      checkContrast(`${label} ${name}`, scheme.tokens[name], bgEditor, minimum);
    }
    for (const name of MUTED) {
      const value = theme.tokens[name] ?? scheme.tokens[name];
      if (value) checkContrast(`${label} ${name}`, value, name.startsWith("--syn") ? bgEditor : bgIsland, minimum, true);
    }

    checkUi(label, { ...theme.tokens, ...scheme.tokens });
  }

  for (const message of warnings) console.warn(`warning: ${message}`);
  if (failures.length) {
    for (const message of failures) console.error(`error: ${message}`);
    console.error(`\n${failures.length} error(s), ${warnings.length} warning(s)`);
    process.exitCode = 1;
    return;
  }
  const uiCount = sets.ui.length + EXTRA_UI.size;
  const schemeCount = sets.scheme.length + EXTRA_SCHEME.size;
  console.log(
    `ok: ${VARIANTS.length} variants × ${uiCount + schemeCount} tokens ` +
      `(${uiCount} UI: ${sets.ui.length} official + ${EXTRA_UI.size} button base; ` +
      `${schemeCount} scheme: ${sets.scheme.length} official + ${EXTRA_SCHEME.size} italics), ${warnings.length} warning(s)`,
  );
}

await main();

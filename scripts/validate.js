#!/usr/bin/env node
/**
 * Validate the generated plugin against the IDE's own token list:
 *  1. every UI token and every scheme token is present, and nothing else;
 *  2. values are CSS values the theme loader accepts;
 *  3. `kind` matches the luminance of `--bg-app`;
 *  4. main text and syntax colours meet WCAG AA (AAA for high-contrast themes).
 *
 * `OPENIDEA_DIR` points at an OpenIDEA checkout (default ~/Projects/openidea).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseColor, relativeLuminance, contrast } from "../src/color.js";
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

const stripJsonComments = (src) => {
  let out = "";
  let inString = false;
  let escaped = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inString) {
      out += c;
      if (escaped) escaped = false;
      else if (c === "\\") escaped = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === "/" && src[i + 1] === "/") {
      const nl = src.indexOf("\n", i);
      if (nl < 0) break;
      i = nl - 1;
    } else if (c === "/" && src[i + 1] === "*") {
      const end = src.indexOf("*/", i + 2);
      out += src.slice(i, end < 0 ? src.length : end).replace(/[^\n]/g, "") + " ";
      i = end < 0 ? src.length : end + 1;
    } else {
      if (c === '"') inString = true;
      out += c;
    }
  }
  return out;
};

const readJsonc = (file) => JSON.parse(stripJsonComments(fs.readFileSync(file, "utf8")));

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

async function main() {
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

    const theme = readJsonc(themeFile);
    const scheme = readJsonc(schemeFile);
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
    sameKeys(`${label} scheme`, scheme.tokens, sets.scheme);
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
  }

  for (const message of warnings) console.warn(`warning: ${message}`);
  if (failures.length) {
    for (const message of failures) console.error(`error: ${message}`);
    console.error(`\n${failures.length} error(s), ${warnings.length} warning(s)`);
    process.exitCode = 1;
    return;
  }
  const uiCount = sets.ui.length + EXTRA_UI.size;
  console.log(
    `ok: ${VARIANTS.length} variants × ${uiCount + sets.scheme.length} tokens ` +
      `(${uiCount} UI: ${sets.ui.length} official + ${EXTRA_UI.size} button base; ` +
      `${sets.scheme.length} scheme), ${warnings.length} warning(s)`,
  );
}

await main();

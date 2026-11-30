import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { primerToHex } from "./color.js";

const require = createRequire(import.meta.url);

/** Directory of Primer's per-theme Figma token dumps. */
export function primerThemesDir() {
  const pkg = require.resolve("@primer/primitives/package.json");
  return path.join(path.dirname(pkg), "dist", "figma", "themes");
}

/** `light_high_contrast` → `light-high-contrast.json`. */
export function primerThemeFile(primerKey) {
  return path.join(primerThemesDir(), `${primerKey.replaceAll("_", "-")}.json`);
}

/**
 * Primer's Figma export is an array of token records. Flatten it to
 * `name → value`; later records win, matching the file's own ordering.
 */
export function flattenPrimer(records) {
  const out = new Map();
  for (const record of records) {
    if (!record || typeof record.name !== "string") continue;
    out.set(record.name, record.value);
  }
  return out;
}

/** All colour tokens for one Primer functional theme, as a `Map`. */
export function getColorTokens(primerKey) {
  const file = primerThemeFile(primerKey);
  const records = JSON.parse(fs.readFileSync(file, "utf8"));
  return flattenPrimer(records);
}

/** Raw token value; throws with a useful name when Primer renamed a token. */
export function token(tokens, name) {
  if (!tokens.has(name)) throw new Error(`Primer theme has no token "${name}"`);
  return tokens.get(name);
}

/** Token as `#rrggbb` / `#rrggbbaa`. */
export function hex(tokens, name) {
  return primerToHex(token(tokens, name));
}

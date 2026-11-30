import { describe, expect, it } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { parseColor, toHex, withAlpha, mix, contrast } from "../src/color.js";
import { flattenPrimer, getColorTokens, hex } from "../src/tokens.js";
import { VARIANTS } from "../src/variants.js";
import { uiGroups, uiTokens } from "../src/mapping/ui.js";
import { schemeGroups, schemeTokens } from "../src/mapping/scheme.js";
import { generate, renderManifest, renderThemeJsonc, renderSchemeJsonc } from "../src/generate.js";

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

const readJsonc = (src) => JSON.parse(stripJsonComments(src));

describe("colour helpers", () => {
  it("round-trips hex and alpha", () => {
    expect(toHex(parseColor("#0969da"))).toBe("#0969da");
    expect(withAlpha("#0969da", 0.2)).toBe("#0969da33");
    expect(toHex(parseColor("#0969da33"))).toBe("#0969da33");
  });

  it("parses rgb() and hsl()", () => {
    expect(toHex(parseColor("rgb(9, 105, 218)"))).toBe("#0969da");
    expect(toHex(parseColor("hsl(212, 92%, 45%)"))).toBe("#096cdc");
  });

  it("mixes and measures contrast", () => {
    expect(mix("#ffffff", "#000000", 0.5)).toBe("#808080");
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
  });
});

describe("Primer tokens", () => {
  it("flattens records, later values win", () => {
    const map = flattenPrimer([
      { name: "a", value: 1 },
      { name: "a", value: 2 },
      { name: "b", value: 3 },
    ]);
    expect(map.get("a")).toBe(2);
    expect(map.get("b")).toBe(3);
  });

  it("loads every functional theme", () => {
    for (const variant of VARIANTS) {
      const tokens = getColorTokens(variant.primerKey);
      expect(tokens.size).toBeGreaterThan(500);
      expect(hex(tokens, "bgColor/default")).toMatch(/^#[0-9a-f]{6,8}$/);
      expect(hex(tokens, "prettylights/syntax/keyword")).toMatch(/^#[0-9a-f]{6,8}$/);
      expect(hex(tokens, "ansi/whiteBright")).toMatch(/^#[0-9a-f]{6,8}$/);
    }
  });

  it("fails loudly on a renamed token", () => {
    const tokens = getColorTokens("dark");
    expect(() => hex(tokens, "bgColor/does-not-exist")).toThrow(/no token/);
  });
});

describe("mapping", () => {
  it("fills the 126 official UI tokens, the button base and 146 scheme tokens", () => {
    const tokens = getColorTokens("dark");
    expect(Object.keys(uiTokens(tokens, VARIANTS.find((v) => v.id === "github-dark")))).toHaveLength(127);
    expect(Object.keys(schemeTokens(tokens))).toHaveLength(146);
  });

  it("keeps tokens.css group order", () => {
    const tokens = getColorTokens("light");
    expect(uiGroups(tokens, VARIANTS[0]).map((g) => g.title)).toEqual([
      "Surfaces",
      "Lines",
      "Text",
      "Accent",
      "Charts",
      "Status",
      "Vcs",
      "Shadows and window controls",
      "Additive",
      "Islands contract",
    ]);
    expect(schemeGroups(tokens).map((g) => g.title)).toEqual([
      "Syntax",
      "Editor",
      "ANSI palette",
      "Terminal ANSI palette",
    ]);
  });

  it("uses GitHub's signature tab underline and green primary button", () => {
    const dark = getColorTokens("dark");
    expect(schemeTokens(dark)["--syn-keyword"]).toBe("#ff7b72");
    expect(uiTokens(dark, VARIANTS.find((v) => v.id === "github-dark"))["--border-tab-selected"]).toBe("#f78166");
    expect(uiTokens(dark, VARIANTS.find((v) => v.id === "github-dark"))["--bg-button-primary"]).toBe("#238636");
    expect(uiTokens(dark, VARIANTS.find((v) => v.id === "github-dark"))["--bg-button-primary-hover"]).toBe("#29903b");
  });
});

describe("generator", () => {
  it("renders parseable JSONC with every token", () => {
    const variant = VARIANTS.find((v) => v.id === "github-dark");
    const tokens = getColorTokens(variant.primerKey);
    const theme = readJsonc(renderThemeJsonc(variant, uiGroups(tokens, variant)));
    const scheme = readJsonc(renderSchemeJsonc(variant, schemeGroups(tokens)));
    expect(theme.id).toBe("github-dark");
    expect(theme.kind).toBe("dark");
    expect(Object.keys(theme.tokens)).toHaveLength(127);
    expect(Object.keys(scheme.tokens)).toHaveLength(146);
  });

  it("renders one manifest entry per variant", () => {
    const manifest = renderManifest();
    expect(manifest.match(/\[\[contributes\.themes\]\]/g)).toHaveLength(9);
    expect(manifest).toContain('id = "fforfachriza.github-theme"');
    expect(manifest).toContain('engines.openidea = "^1.2"');
  });

  it("is deterministic", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "openidea-github-theme-"));
    try {
      await generate({ outDir: dir, quiet: true });
      const first = new Map();
      for (const file of await fs.readdir(path.join(dir, "themes"))) {
        first.set(file, await fs.readFile(path.join(dir, "themes", file), "utf8"));
      }
      await generate({ outDir: dir, quiet: true });
      for (const [file, content] of first) {
        expect(await fs.readFile(path.join(dir, "themes", file), "utf8")).toBe(content);
      }
      expect(await fs.readFile(path.join(dir, "plugin.toml"), "utf8")).toBe(renderManifest());
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  it("matches the committed package", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "openidea-github-theme-"));
    try {
      await generate({ outDir: dir, quiet: true });
      for (const file of await fs.readdir(path.join(dir, "themes"))) {
        const committed = await fs.readFile(path.join("github-theme", "themes", file), "utf8");
        expect(committed, file).toBe(await fs.readFile(path.join(dir, "themes", file), "utf8"));
      }
      expect(await fs.readFile(path.join("github-theme", "plugin.toml"), "utf8")).toBe(
        await fs.readFile(path.join(dir, "plugin.toml"), "utf8"),
      );
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });
});

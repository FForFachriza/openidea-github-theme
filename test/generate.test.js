import { describe, expect, it } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { parseColor, toHex, withAlpha, mix, contrast, readable } from "../src/color.js";
import { flattenPrimer, getColorTokens, hex } from "../src/tokens.js";
import { parseJsonc } from "../src/jsonc.js";
import { VARIANTS } from "../src/variants.js";
import { uiGroups, uiTokens } from "../src/mapping/ui.js";
import { schemeGroups, schemeTokens } from "../src/mapping/scheme.js";
import { generate, renderManifest, renderThemeJsonc, renderSchemeJsonc } from "../src/generate.js";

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
  it("fills 153 official UI tokens, 167 scheme tokens and the extras", () => {
    const tokens = getColorTokens("dark");
    expect(Object.keys(uiTokens(tokens, VARIANTS.find((v) => v.id === "github-dark")))).toHaveLength(154);
    expect(Object.keys(schemeTokens(tokens, VARIANTS[4]))).toHaveLength(169);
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
    expect(schemeGroups(tokens, VARIANTS[0]).map((g) => g.title)).toEqual([
      "Syntax",
      "Editor",
      "ANSI palette",
      "Terminal ANSI palette",
    ]);
  });

  it("uses GitHub's keyword red and green primary button", () => {
    const dark = getColorTokens("dark");
    expect(schemeTokens(dark, VARIANTS[4])["--syn-keyword"]).toBe("#ff7b72");
    expect(uiTokens(dark, VARIANTS.find((v) => v.id === "github-dark"))["--bg-button-primary"]).toBe("#238636");
    expect(uiTokens(dark, VARIANTS.find((v) => v.id === "github-dark"))["--bg-button-primary-hover"]).toBe("#29903b");
  });
});

describe("contrast adjustments", () => {
  it("lifts a colour only when it is not readable", () => {
    expect(readable("#4493f8", "#f0f6fc", ["#0d1117"])).toBe("#4493f8");
    const lifted = readable("#478be6", "#f0f6fc", ["#212830"]);
    expect(lifted).not.toBe("#478be6");
    expect(contrast(lifted, "#212830")).toBeGreaterThanOrEqual(4.5);
    expect(() => readable("#777777", "#777777", ["#777777"])).toThrow(/cannot reach/);
  });

  it("keeps Primer's exact link colour outside Dark Dimmed", () => {
    for (const variant of VARIANTS) {
      const tokens = getColorTokens(variant.primerKey);
      const link = uiTokens(tokens, variant)["--link"];
      if (variant.id === "github-dark-dimmed") expect(link).not.toBe(hex(tokens, "fgColor/link"));
      else expect(link, variant.id).toBe(hex(tokens, "fgColor/link"));
    }
  });

  it("colours parameters but not plain variables", () => {
    const tokens = getColorTokens("dark");
    const scheme = schemeTokens(tokens, VARIANTS[4]);
    expect(scheme["--syn-variable"]).toBe(scheme["--fg-editor"]);
    expect(scheme["--syn-param"]).toBe("#ffa657");
  });
});

describe("generator", () => {
  it("renders parseable JSONC with every token", () => {
    const variant = VARIANTS.find((v) => v.id === "github-dark");
    const tokens = getColorTokens(variant.primerKey);
    const theme = parseJsonc(renderThemeJsonc(variant, uiGroups(tokens, variant)));
    const scheme = parseJsonc(renderSchemeJsonc(variant, schemeGroups(tokens, variant)));
    expect(theme.id).toBe("github-dark");
    expect(theme.kind).toBe("dark");
    expect(Object.keys(theme.tokens)).toHaveLength(154);
    expect(Object.keys(scheme.tokens)).toHaveLength(169);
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

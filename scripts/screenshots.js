#!/usr/bin/env node
/**
 * Capture `screenshots/` from the real OpenIDEA workbench in browser mode, with
 * the generated tokens applied through the host's own theme code.
 *
 * Needs an OpenIDEA checkout with its dependencies and Playwright's Chromium:
 *   OPENIDEA_DIR=/path/to/openidea pnpm screenshots [variant-id…]
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseJsonc } from "../src/jsonc.js";
import { VARIANTS } from "../src/variants.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OPENIDEA_DIR = process.env.OPENIDEA_DIR ?? path.join(os.homedir(), "Projects", "openidea");
const PORT = Number(process.env.PORT ?? 1467);
const URL = `http://localhost:${PORT}`;
/** These two also get the diff, terminal and dialog scenes. */
const FULL = new Set(["github-dark", "github-light"]);

const SAMPLE = `import { useState } from "react";

type Status = "idle" | "loading" | "done";

/** A small sample so the screenshot shows real syntax colours. */
export function App({ title }: { title: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const count = 42;
  const url = "https://github.com/primer/primitives";
  // Fetch the latest theme tokens.
  if (status === "loading") return <p>Loading…</p>;
  return (
    <main className="app">
      <h1>{title.toUpperCase()}</h1>
      <button onClick={() => setStatus("done")}>{count} files</button>
      <a href={url}>Primer</a>
    </main>
  );
}
`;

const BEFORE = `export function contrast(a, b) {
  const light = Math.max(a, b);
  const dark = Math.min(a, b);
  return light / dark;
}

export function legacyMix(a, b) {
  return (a + b) / 2;
}

export const MINIMUM = 3;
`;

const AFTER = `/** WCAG contrast ratio of two luminances. */
export function contrast(a, b) {
  const light = Math.max(a, b);
  const dark = Math.min(a, b);
  return (light + 0.05) / (dark + 0.05);
}

export const MINIMUM = 4.5;
export const MINIMUM_LARGE = 3;
`;

const ANSI = [
  "\x1b[32m✓\x1b[0m test/generate.test.js \x1b[90m(16 tests)\x1b[0m",
  "\x1b[34minfo\x1b[0m     generated 19 files",
  "\x1b[33mwarning\x1b[0m  comment contrast is 6.11:1",
  "\x1b[31merror\x1b[0m    missing token --diff-conflict",
  "\x1b[35mmagenta\x1b[0m  \x1b[36mcyan\x1b[0m  \x1b[91mred\x1b[0m  \x1b[92mgreen\x1b[0m  \x1b[93myellow\x1b[0m  \x1b[94mblue\x1b[0m",
];

const themeOf = (id) => {
  const read = (kind) =>
    parseJsonc(fs.readFileSync(path.join(ROOT, "github-theme", "themes", `${id}.${kind}.json`), "utf8"));
  const theme = read("theme");
  return { ...theme, tokens: { ...theme.tokens, ...read("scheme").tokens } };
};

async function openWorkbench(browser, variant) {
  const page = await browser.newPage({
    viewport: { width: 1400, height: 900 },
    colorScheme: variant.kind,
  });
  await page.goto(URL);
  await page.getByRole("treeitem", { name: /acme-api/ }).waitFor();
  await page.locator("#splash").waitFor({ state: "detached" });
  await page.evaluate(
    async ({ theme, sample }) => {
      const load = (file) => import(/* @vite-ignore */ file);
      const { applyPluginTheme } = await load("/src/features/plugins/themeRuntime.ts");
      applyPluginTheme({ pluginId: "fforfachriza.github-theme", theme });
      const { docBackend } = await load("/src/editor/core/backend.ts");
      docBackend().files.set("/dev/acme-api/App.tsx", sample);
    },
    { theme: themeOf(variant.id), sample: SAMPLE },
  );
  return page;
}

async function openSample(page) {
  await page.getByRole("treeitem", { name: /App\.tsx/ }).dblclick();
  await page.locator(".cm-line", { hasText: "const count" }).click();
}

const SCENES = {
  async ""(page) {
    await openSample(page);
  },
  async "-diff"(page) {
    await page.evaluate(
      async ({ before, after }) => {
        const file = "/src/platform/actions.ts";
        const { executeAction } = await import(/* @vite-ignore */ file);
        await executeAction("diff.compareTexts", {
          path: "src/contrast.js",
          title: "contrast.js",
          left: { text: before, label: "HEAD" },
          right: { text: after, label: "Working tree" },
        });
      },
      { before: BEFORE, after: AFTER },
    );
    await page.locator(".cm-mergeView").waitFor();
  },
  async "-terminal"(page) {
    await openSample(page);
    await page.keyboard.press("Alt+F12");
    await page.locator(".xterm").waitFor();
    await page.evaluate(async (lines) => {
      const file = "/src/features/terminal/store.ts";
      const { activeSession } = await import(/* @vite-ignore */ file);
      const { term } = activeSession();
      term.clear();
      for (const line of lines) term.writeln(line);
    }, ANSI);
  },
  async "-dialog"(page) {
    await openSample(page);
    await page.evaluate(async () => {
      const file = "/src/workbench/messages.tsx";
      const { confirm } = await import(/* @vite-ignore */ file);
      void confirm({ title: "Add File to Git", message: "Do you want to add App.tsx to Git?", ok: "Add" });
    });
    await page.getByRole("dialog", { name: "Add File to Git" }).waitFor();
  },
};

async function waitForServer(server) {
  for (let i = 0; i < 120; i++) {
    if (server.exitCode !== null) throw new Error(`vite exited with code ${server.exitCode} (is port ${PORT} free?)`);
    if (await fetch(URL).then((r) => r.ok, () => false)) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("vite did not start within 60 seconds");
}

const { chromium } = createRequire(path.join(OPENIDEA_DIR, "package.json"))("@playwright/test");
const wanted = process.argv.slice(2);
const variants = VARIANTS.filter((v) => wanted.length === 0 || wanted.includes(v.id));
const vite = path.join(OPENIDEA_DIR, "node_modules", "vite", "bin", "vite.js");
const server = spawn(process.execPath, [vite, "--port", String(PORT), "--strictPort"], {
  cwd: OPENIDEA_DIR,
  stdio: "ignore",
});
let browser;
try {
  await waitForServer(server);
  browser = await chromium.launch();
  for (const variant of variants) {
    for (const [suffix, scene] of Object.entries(SCENES)) {
      if (suffix && !FULL.has(variant.id)) continue;
      const page = await openWorkbench(browser, variant);
      await scene(page);
      await page.waitForTimeout(800);
      const file = path.join(ROOT, "screenshots", `${variant.id}${suffix}.png`);
      await page.screenshot({ path: file, animations: "disabled" });
      await page.close();
      console.log(path.relative(ROOT, file));
    }
  }
} finally {
  await browser?.close();
  server.kill();
}

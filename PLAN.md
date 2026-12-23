# PLAN — GitHub Theme untuk OpenIDEA

Status: draft rev 2, menunggu persetujuan.
Target: plugin tema `fforfachriza.github-theme` untuk OpenIDEA, dibuat oleh generator dari `@primer/primitives`, seperti [github-zed-theme](https://github.com/PyaeSoneAungRgn/github-zed-theme). Didistribusikan sebagai **community plugin** lewat [l0ng-ai/openidea-plugins](https://github.com/l0ng-ai/openidea-plugins).
Repo kerja: `~/Projects/openidea-github-theme/` → `github.com/FForFachriza/openidea-github-theme` (publik, MIT).

Keputusan (rev 2):
- Repo terpisah dari `~/Projects/openidea`.
- Langsung 9 varian.
- Plugin id `fforfachriza.github-theme`; publisher `fforfachriza`; author `Dimas Avrian F <dimasavrian346@gmail.com>`.
- Publikasi sebagai community plugin. Registry belum punya tema GitHub (yang sudah ada: One Dark Pro, Gruvbox, Catppuccin, Atom One), dan publisher `fforfachriza` masih kosong serta valid menurut `^[a-z0-9][a-z0-9_-]{0,31}$`.

> [!NOTE]
> `~/Projects/PLAN.md` berisi plan Tailwind yang masih aktif, jadi tidak ditimpa. Plan ini disimpan di `~/Projects/openidea-github-theme/PLAN.md`.

---

## 1. Latar belakang: cara kerja tema di OpenIDEA

Sumber: `plugins/README.md` §4, `plugins/themes.md`, contoh `plugins/official/harbor-night`.

- Tema adalah **plugin data saja**: tanpa `wasm`, tanpa capabilities, tanpa build. Folder package itu sendiri sudah menjadi plugin.
  ```
  github-theme/
  ├─ plugin.toml
  └─ themes/
     ├─ github-dark.theme.json      # token UI (126)
     └─ github-dark.scheme.json     # token editor/syntax/ANSI (146), opsional
  ```
- `plugin.toml` boleh memuat banyak `[[contributes.themes]]`, satu entri per varian (`path` + `editor-scheme`).
- File tema: `{ id, name, kind: "dark"|"light", tokens: { "--bg-app": "#…" } }`. Key token adalah CSS variable dari `src/styles/tokens.css`. Token yang tidak diisi akan mengikuti base (Islands Dark/Light) sesuai `kind`.
- Nilai yang diterima: hex (`#rrggbbaa` juga boleh), `rgb()`, `hsl()`, `color-mix()`, `var(--x)`, serta keyword (`italic`/`normal`/`none`). Yang ditolak: `url()`, `image()`, `;`, `{}`, `<>`, dan `\`. Komentar `//` dan `/* */` boleh.
- Scheme di-merge di atas tema dan menang kalau ada key yang sama. Menurut konvensi, scheme berisi grup *syntax*, *editor*, *ANSI palette*, dan *terminal ANSI palette*.
- Accent dari Settings › Appearance dan override di Color Scheme tetap diterapkan di atas tema.
- Pemasangan: Settings › Plugins › ⚙ › *Install Plugin from Disk…*, lalu *Apply*. Untuk iterasi, symlink package ke `<project>/.openidea/plugins/<name>/` lalu pakai *Reload Plugins*.
- Distribusi: `openidea-plugin pack` menghasilkan `<id>-<version>.oiplugin`. Kategori marketplace: `categories = ["themes"]`.

## 2. Referensi

| Referensi | Dipakai untuk |
|---|---|
| [`@primer/primitives`](https://github.com/primer/primitives) | Sumber warna resmi GitHub (functional tokens + scales) untuk semua varian |
| [`primer/github-vscode-theme`](https://github.com/primer/github-vscode-theme) (MIT) | Mapping utama Primer → workbench/TextMate. `themes.md` sudah punya tabel VS Code → OpenIDEA |
| [`github-zed-theme`](https://github.com/PyaeSoneAungRgn/github-zed-theme) (MIT) | Struktur generator (`tokens.js`, `theme.js`, `color.js`), daftar 9 varian, spektrum colorblind |
| `plugins/official/harbor-night` | Template lengkap 272 token, berikut urutan dan komentar grupnya |
| `scripts/theme/tokens.ts` | Parser `tokens.css` untuk mengambil daftar token resmi saat validasi |

## 3. Arsitektur

```mermaid
flowchart LR
  P["@primer/primitives<br/>dist/figma/themes/*.json"] --> T["src/tokens.js<br/>flatten + lightDark()"]
  T --> M["src/mapping/<br/>ui.js · scheme.js"]
  M --> G["src/generate.js"]
  G --> O["github-theme/themes/*.theme.json<br/>*.scheme.json"]
  G --> TOML["github-theme/plugin.toml"]
  OI["openidea/src/styles/tokens.css"] --> V["scripts/validate.js"]
  O --> V
  V -->|"272 token, nilai valid, kontras AA"| OK["ok / gagal"]
```

Generator ditulis sebagai Node ESM (`.js`, tanpa tahap compile), sama seperti versi Zed. Output JSON di-commit supaya user bisa langsung *Install from Disk* tanpa Node.

## 4. Varian

Primer menyediakan 9 functional theme. Karena semuanya dibuat oleh generator, biaya menambah varian sangat kecil:

| id | name | kind | Primer key |
|---|---|---|---|
| `github-light` | GitHub Light | light | `light` |
| `github-light-high-contrast` | GitHub Light High Contrast | light | `light_high_contrast` |
| `github-light-colorblind` | GitHub Light Colorblind | light | `light_colorblind` |
| `github-light-tritanopia` | GitHub Light Tritanopia | light | `light_tritanopia` |
| `github-dark` | GitHub Dark | dark | `dark` |
| `github-dark-dimmed` | GitHub Dark Dimmed | dark | `dark_dimmed` |
| `github-dark-high-contrast` | GitHub Dark High Contrast | dark | `dark_high_contrast` |
| `github-dark-colorblind` | GitHub Dark Colorblind | dark | `dark_colorblind` |
| `github-dark-tritanopia` | GitHub Dark Tritanopia | dark | `dark_tritanopia` |

## 5. Pemetaan token (inti pekerjaan)

Nama token Primer di bawah ini diambil dari mapping github-vscode-theme. Nama persis di build `dist/figma` v11 akan diverifikasi di Fase 1. Token yang belum ada di kedua tabel diturunkan dengan `color-mix()`/alpha dari warna dasar di bawah, mengikuti pola harbor-night.

### 5.1 UI (`*.theme.json`)

| Grup OpenIDEA | Token | Primer |
|---|---|---|
| Surfaces | `--bg-app`, `--bg-island`, `--bg-field`, `--bg-input` | `bgColor/default` |
| | `--bg-frame`, `--bg-elev`, `--bg-tab-selected-inactive` | `bgColor/muted` (gaya title bar/sidebar GitHub) |
| | `--bg-popup`, `--bg-dialog`, `--bg-tooltip` | `overlay/bgColor` |
| | `--bg-hover`, `--bg-tree-hover`, `--bg-toolbar-hover` | `control/transparent/bgColor/hover` |
| | `--bg-selected`, `--bg-tree-selected` | `accent/muted` (alpha) |
| | `--bg-tree-selected-inactive` | `neutral/muted` |
| Lines | `--border`, `--border-editor-tabs` | `borderColor/default` |
| | `--border-strong`, `--border-window`, `--border-popup` | `borderColor/default` / `overlay/borderColor` |
| Text | `--fg`, `--fg-emphasis`, `--fg-strong` | `fgColor/default` |
| | `--fg-secondary`, `--fg-muted` | `fgColor/muted` |
| | `--fg-subtle`, `--fg-faint`, `--fg-gutter` | `fgColor/disabled` |
| Accent | `--accent`, `--focus-ring-soft` | `accent/emphasis`, `focus/outlineColor` |
| | `--bg-button-primary*`, `--bg-toggle-on` | `button/primary/bgColor/rest` (hijau khas GitHub) |
| | `--link`, `--link-hover` | `fgColor/accent` |
| Tabs | `--bg-tab-selected`, `--border-tab-selected` | `bgColor/default`, `underlineNav/borderColor/active` (oranye `#fd8c73`, ciri khas GitHub) |
| Status | `--danger`, `--warning`, `--success`, `--info` | `fgColor/danger`, `/attention`, `/success`, `/accent` |
| Feedback | `--bg-feedback-*`, `--border-feedback-*` | `*/muted` dan `*/emphasis` dengan alpha |
| VCS | `--vcs-modified/added/deleted/untracked/ignored/conflict` | `fgColor/attention`, `/success`, `/danger`, `/success`, `/muted`, `/severe` |
| | `--gutter-*`, `--diff-*` | `diffBlob/addition*`, `diffBlob/deletion*`, `attention/muted` |
| Scrollbar | `--scrollbar-thumb*` | `fgColor/muted` dengan alpha 0.2 / 0.33 |
| Search | `--bg-search-match*` | `attention/muted` / `attention/emphasis` |

### 5.2 Editor (`*.scheme.json`)

| Token | Primer (prettylights) | Contoh Light / Dark |
|---|---|---|
| `--syn-keyword`, `--syn-punct` (operator) | `syntax/keyword` | `#cf222e` / `#ff7b72` |
| `--syn-string`, `--syn-markup-code` | `syntax/string` | `#0a3069` / `#a5d6ff` |
| `--syn-regexp`, `--syn-escape` | `syntax/stringRegexp` | `#116329` / `#7ee787` |
| `--syn-number`, `--syn-constant`, `--syn-builtin`, `--syn-attribute`, `--syn-self` | `syntax/constant` | `#0550ae` / `#79c0ff` |
| `--syn-function`, `--syn-function-call`, `--syn-type`, `--syn-decorator` | `syntax/entity` | `#8250df` / `#d2a8ff` |
| `--syn-tag` | `syntax/entityTag` | `#116329` / `#7ee787` |
| `--syn-variable` (khusus storage var), `--syn-param` | `syntax/variable` | `#953800` / `#ffa657` |
| `--syn-property`, `--syn-global`, `--syn-namespace` | `fgColor/default` (`storageModifierImport`) | |
| `--syn-comment`, `--syn-doc-comment` | `syntax/comment` | `#59636e` / `#9198a1` |
| `--syn-markup-heading` | `syntax/markupHeading` | |
| `--syn-invalid` | `syntax/invalidIllegalText` | |
| `--syn-bracket-1..5`, `--syn-rainbow-1..5` | `fgColor/accent`, `/success`, `/attention`, `/danger`, `/done` | |
| `--syn-python-*`, `--syn-php-*` | diturunkan dari token generik di atas | |
| `--fg-editor`, `--bg-current-line` | `fgColor/default`, `neutral/muted` | |
| `--caret` | `fgColor/accent` | |
| `--bg-editor-selection` | `accent/fg` dengan alpha 0.2 | |
| `--fg-line-number(-current)` | `fgColor/muted` / `fgColor/default` | |
| `--bg-text-search-result(-current)` | `attention/muted` / `attention/emphasis` | |
| `--bg-identifier-under-caret(-write)` | `accent/muted` dengan alpha 0.3 / 0.2 | |
| `--wave-error`, `--wave-warning` | `fgColor/danger`, `fgColor/attention` | |
| `--ansi-*` (konsol dan terminal) | `ansi/black … ansi/whiteBright` | |
| `--syn-comment-style` | `normal` (GitHub tidak memakai italic) | |

Untuk varian colorblind/tritanopia, Primer sudah menukar warna danger/success di functional tokens, jadi mapping tidak perlu diubah. Spektrum bracket/rainbow mengikuti `theme.js` versi Zed (blue/teal/yellow/orange…).

## 6. Perubahan

### 6.1 Struktur repo

```
openidea-github-theme/
├─ PLAN.md
├─ README.md                 # screenshot, cara install, kredit
├─ LICENSE                   # MIT + NOTICE untuk Primer & github-zed-theme
├─ package.json              # devDeps: @primer/primitives (pinned), vitest
├─ src/
│  ├─ tokens.js              # load + flatten Primer JSON per varian
│  ├─ color.js               # withAlpha(), mix() → #rrggbbaa
│  ├─ variants.js            # tabel §4
│  ├─ mapping/ui.js          # §5.1 → 126 token
│  ├─ mapping/scheme.js      # §5.2 → 146 token
│  └─ generate.js            # tulis themes/*.json + plugin.toml
├─ .gitignore                # node_modules, *.key, *.oiplugin
├─ .github/workflows/ci.yml  # build → diff bersih → test → validate
├─ scripts/validate.js       # cek vs tokens.css + nilai + kontras
├─ test/generate.test.js     # vitest
└─ github-theme/             # ← package plugin (ini yang di-install)
   ├─ plugin.toml
   ├─ icon.svg               # logo octicon "mark-github", ≤16 KiB
   └─ themes/ (18 file JSON)
```

### 6.2 [NEW] `github-theme/plugin.toml` (dibuat oleh generator)

```toml
id = "fforfachriza.github-theme"
name = "GitHub Theme"
version = "0.1.0"
description = "GitHub's Light, Dark, Dimmed, High Contrast, Colorblind and Tritanopia themes, generated from Primer primitives."
authors = ["Dimas Avrian F <dimasavrian346@gmail.com>"]
homepage = "https://github.com/FForFachriza/openidea-github-theme"
license = "MIT"
categories = ["themes"]
icon = "icon.svg"
engines.openidea = "^1.2"     # icon membutuhkan API 1.2
change-notes = "0.1.0 — first release: 9 variants."

[[contributes.themes]]
path = "themes/github-light.theme.json"
editor-scheme = "themes/github-light.scheme.json"
# … satu blok per varian
```

### 6.3 [NEW] `src/generate.js` (garis besar)

```js
import fs from 'node:fs/promises'
import { VARIANTS } from './variants.js'
import { getColorTokens } from './tokens.js'
import { uiTokens } from './mapping/ui.js'
import { schemeTokens } from './mapping/scheme.js'

const out = 'github-theme/themes'
await fs.mkdir(out, { recursive: true })
for (const v of VARIANTS) {
  const t = getColorTokens(v.primerKey)
  await writeJsonc(`${out}/${v.id}.theme.json`,
    { id: v.id, name: v.name, kind: v.kind, tokens: uiTokens(t, v) })
  await writeJsonc(`${out}/${v.id}.scheme.json`,
    { name: v.name, tokens: schemeTokens(t, v) })
}
await fs.writeFile('github-theme/plugin.toml', manifest(VARIANTS))
```

`writeJsonc` menyisipkan komentar grup (`// Surfaces`, `// Syntax`, …) dalam urutan yang sama dengan `tokens.css`, mengikuti harbor-night, supaya file mudah diedit manual.

### 6.4 [NEW] `scripts/validate.js`

Path `OPENIDEA_DIR` default-nya `~/Projects/openidea`. Script ini mengimpor `scripts/theme/tokens.ts` dari checkout tersebut (`themeTokenGroups`, `tokenSets`, `stripJsonComments`), lalu untuk setiap varian:
1. Key di theme = `sets.ui` dan key di scheme = `sets.scheme` (lengkap, tanpa key asing).
2. Tidak ada nilai yang cocok dengan `/[;{}<>\\\n]|url\(|image\(/i`.
3. `kind` sesuai luminance `--bg-app`.
4. Kontras WCAG AA ≥ 4.5:1 untuk `--fg`, `--fg-editor`, dan semua `--syn-*` utama terhadap `--bg-island`/`--bg-editor`. Varian HC wajib ≥ 7:1. Kegagalan pada pasangan "muted" (comment, line number) hanya berupa warning.

## 7. Fase

| Fase | Isi | Selesai bila |
|---|---|---|
| 0 | Scaffold repo, `pnpm add -D @primer/primitives@11 vitest`, cek nama token Primer di `dist/figma/themes/*.json` | Daftar nama token tervalidasi, §5 dikoreksi kalau perlu |
| 1 | `tokens.js`, `color.js`, `variants.js` | Unit test flatten + alpha lulus |
| 2 | `mapping/ui.js` + `mapping/scheme.js` untuk **GitHub Dark** dan **GitHub Light** saja | `validate.js` lulus untuk 2 varian |
| 3 | Pasang sebagai dev plugin, cek visual dan bandingkan dengan github.com / VS Code GitHub theme, lalu tuning | Screenshot sebelum/sesudah, persetujuan user |
| 4 | Aktifkan 7 varian lain | `validate.js` lulus untuk 9 varian |
| 5 | README, screenshot per varian, icon, LICENSE/NOTICE, CI validate, `openidea-plugin check` | Semua cek lulus |
| 6 | Signing, release GitHub, PR ke registry (§7.1) | PR registry hijau dan di-merge maintainer |

### 7.1 Publikasi community (detail Fase 6)

Mengikuti README `l0ng-ai/openidea-plugins` dan `docs/en/plugins/publishing/marketplace.mdx`.

1. **CLI**: `cargo install --locked --path ~/Projects/openidea/crates/ide-host --bin openidea-plugin`. Alternatifnya biner `openidea-plugin-linux-x86_64.gz` dari release OpenIDEA.
2. **Key (sekali saja)**: `openidea-plugin keygen ~/.config/openidea/fforfachriza.key` mencetak public key.
   > [!CAUTION]
   > Private key disimpan **di luar repo** (tambah juga `*.key` ke `.gitignore`) dan perlu dibackup. Key yang hilang tidak bisa meng-endorse key baru, jadi user harus konfirmasi ulang signer saat update.
3. **Pack + sign**: `openidea-plugin pack github-theme --key ~/.config/openidea/fforfachriza.key --publisher fforfachriza` menghasilkan `fforfachriza.github-theme-0.1.0.oiplugin`, lalu `openidea-plugin check` dijalankan pada file tersebut.
4. **Repo + release**: `gh repo create FForFachriza/openidea-github-theme --public`, push, tag `v0.1.0`, lalu `gh release create v0.1.0 fforfachriza.github-theme-0.1.0.oiplugin`. Catat `sha256sum`.
5. **PR registry**: fork `l0ng-ai/openidea-plugins`, lalu tambahkan:
   `publishers/fforfachriza.toml`
   ```toml
   name = "Dimas Avrian F"
   owners = ["FForFachriza"]
   keys = ["<public key dari keygen>"]
   revoked-keys = []
   ```
   `plugins/fforfachriza.github-theme.toml`
   ```toml
   repository = "https://github.com/FForFachriza/openidea-github-theme"

   [[versions]]
   version = "0.1.0"
   package = "https://github.com/FForFachriza/openidea-github-theme/releases/download/v0.1.0/fforfachriza.github-theme-0.1.0.oiplugin"
   sha256 = "<sha256>"
   ```
   Sebelum membuka PR, jalankan `python scripts/registry.py validate --base main --author FForFachriza` secara lokal.
6. **Syarat registry yang dipenuhi**: source publik dengan lisensi open-source; package dibangun dari source yang sama; README menjelaskan fungsi plugin (tanpa capability berisiko, karena plugin ini data-only); tidak ada kode minified.
7. **Update berikutnya**: bump `version`, regenerate, pack, buat release baru, lalu PR yang menambah satu tabel `[[versions]]`.

> [!IMPORTANT]
> Langkah 4 dan 5 menghasilkan perubahan publik (repo publik, release, PR ke repo orang lain). Saya akan berhenti dan minta konfirmasi tepat sebelum `gh repo create` dan sebelum membuka PR registry.

### 7.2 CI repo tema

`.github/workflows/ci.yml` menjalankan `pnpm build` lalu `git diff --exit-code github-theme/` (memastikan output yang di-commit sesuai generator), kemudian `pnpm test` dan `node scripts/validate.js`. Untuk langkah validate, CI meng-checkout `l0ng-ai/openidea` (sparse checkout: `src/styles/tokens.css`, `scripts/theme`). Signing **tidak** dijalankan di CI, karena key hanya ada di lokal.

## 8. Verifikasi

### Otomatis
```sh
cd ~/Projects/openidea-github-theme
pnpm build                          # node src/generate.js
pnpm test                           # vitest: mapping, alpha, determinisme output
node scripts/validate.js            # 272 token × 9 varian, nilai, kontras
# CLI host (sekali): cd ~/Projects/openidea && cargo install --path crates/ide-host --bin openidea-plugin
openidea-plugin check github-theme  # validasi manifest seperti saat install
openidea-plugin pack github-theme
```

### Manual (checklist dari `themes.md` › Testing a theme)
1. Symlink `github-theme` ke `<project>/.openidea/plugins/github-theme`, *Reload Plugins*, lalu *Apply* tiap varian.
2. Periksa: Project tool window dengan selection, editor (Rust, TS/TSX, Python, Markdown, JSON), Search Everywhere, popup menu, tooltip, Settings, terminal (`ls --color`), diff, warna VCS di Commit tool window, completion popup, dan search match.
3. Bandingkan berdampingan dengan file yang sama di github.com atau VS Code + GitHub Theme.

## 9. Risiko

- **Konsep "Islands"**: OpenIDEA memakai frame + island (panel melayang), sedangkan GitHub berdesain datar. Usulan: `--bg-frame` = `bgColor/muted`, island = `bgColor/default`, sehingga tetap terasa "GitHub" tetapi panel masih terbedakan.
- **Token baru di OpenIDEA**: kalau `tokens.css` menambah token, `validate.js` akan gagal. Itu disengaja, tinggal tambahkan mapping lalu regenerate.
- **Struktur `@primer/primitives` bisa berubah antar major**: versi di-pin, dan validate menangkap token yang hilang.
- Accent dari Settings › Appearance akan menimpa `--accent`. Ini perilaku IDE, bukan bug tema.

---

## 10. Lingkungan & Tooling Lokal

- `pnpm` dan tool pendukung OpenIDEA lainnya (seperti `openidea-plugin`) terpasang di `~/.local/share/openidea-tools`.
- Jika shell/agent tidak menemukan `pnpm` atau `openidea-plugin` di `PATH` default, tambahkan direktori tersebut terlebih dahulu:
  ```sh
  export PATH="$HOME/.local/share/openidea-tools:$PATH"
  ```
- `scripts/validate.js` membutuhkan checkout OpenIDEA (default `~/Projects/openidea`, atau override via `OPENIDEA_DIR`).

## 11. Rencana Update Selanjutnya (Pasca v0.1.0)

Backlog perbaikan dan penambahan untuk rilis berikutnya (`v0.1.1` / `v0.2.0`):

### 11.1 Quick Fixes & Cleanup
- [x] **Typo di `README.md`**: perbaiki literal `\n` pada bagian penjelasan `--bg-button-primary`.
- [x] **Sinkronisasi versi & metadata manifest**: ubah `renderManifest()` di `src/generate.js` agar membaca `version`, `authors`, `homepage`, dan `license` dari `package.json` (bukan hardcode), serta opsional mengambil `change-notes` dari `CHANGELOG.md`.
- [x] **Ekstrak helper duplikat**: satukan `stripJsonComments` yang saat ini terduplikasi di `scripts/validate.js` dan `test/generate.test.js`.
- [x] **Bersihkan dead code**: hapus atau manfaatkan `assertPrimerTokens` & `export { token }` di `src/mapping/ui.js` serta `variantById` di `src/variants.js`.

### 11.2 Polesan Warna & Mapping Tema
- [x] **Verifikasi `--fg-stripe-selected-active` di tema Light**: cek di UI OpenIDEA apakah `--fg-stripe-selected-active` (`#ffffff`) dirender di atas `--accent` atau di atas `--bg-stripe-selected` (`#818b9826`, yang kontrasnya hanya `1.23:1` di Light).
- [x] **Cek kontras `--link` di `github-dark-dimmed`**: saat ini `4.33:1` di atas `--bg-island` (sedikit di bawah WCAG AA `4.5:1`).
- [x] **Evaluasi token Primer yang lebih spesifik**:
  - Pertimbangkan `diffBlob/additionLine/bgColor` dan `diffBlob/deletionLine/bgColor` untuk `--diff-inserted` / `--diff-deleted` di `src/mapping/ui.js`.
  - Dokumentasikan (atau evaluasi ulang) alasan `--syn-markup-heading` memakai `prettylights/syntax/constant` (bukan `prettylights/syntax/markup/heading`) dan `--syn-invalid` memakai `prettylights/syntax/keyword` (bukan `prettylights/syntax/invalid/illegal/text`) di `src/mapping/scheme.js`.
- [ ] **Shadow & `--traffic-off` per varian**: sesuaikan shadow dan `--traffic-off` di `src/mapping/ui.js` agar tidak hanya membedakan `dark` vs `light`, tetapi juga mempertimbangkan `dark_dimmed` dan `high_contrast`.

### 11.3 Validasi & Testing
- [x] **Perluas cek kontras UI di `scripts/validate.js`**: tambahkan pemeriksaan pasangan UI penting:
  - `--fg-button-primary` di atas `--bg-button-primary` & `--bg-button-primary-hover`
  - `--fg-on-accent` di atas `--accent`
  - `--fg-tooltip` di atas `--bg-tooltip`
  - `--fg-counter` di atas `--bg-counter`
  - `--link` dan warna status (`--danger`, `--warning`, `--success`, `--info`) di atas `--bg-island`
  - `--fg-search-match` di atas `--bg-search-match-current`
- [x] **Validasi manifest & aset**: cek `version` di `github-theme/plugin.toml` sinkron dengan `package.json`, semua path `theme`/`editor-scheme` eksis, dan `icon.svg` eksis serta ≤ 16 KiB.

### 11.4 Otomatisasi CI & Workflow Rilis
- [ ] **Scheduled CI di `.github/workflows/ci.yml`**: tambahkan trigger `schedule` (mingguan) dan `workflow_dispatch` agar penambahan token baru di upstream `l0ng-ai/openidea` langsung terdeteksi.
- [ ] **Dependabot**: tambahkan `.github/dependabot.yml` untuk memantau update `@primer/primitives` dan GitHub Actions.
- [ ] **Workflow rilis**: tambahkan `CHANGELOG.md` dan script bantu rilis (cek konsistensi versi, build, cetak perintah `openidea-plugin pack` + `sha256sum`) untuk mempermudah PR update ke `l0ng-ai/openidea-plugins`.

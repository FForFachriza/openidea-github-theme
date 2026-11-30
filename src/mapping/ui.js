import { hex, token } from "../tokens.js";
import { withAlpha } from "../color.js";

/**
 * UI tokens, in `src/styles/tokens.css` order. Primer's functional tokens map
 * onto OpenIDEA's surfaces, text, status and Islands-contract variables.
 */
export function uiGroups(t, v) {
  const color = (name) => hex(t, name);
  const alpha = (name, a) => withAlpha(color(name), a);
  const shadows =
    v.kind === "dark"
      ? {
          popup: "0 6px 20px rgba(1, 4, 9, 0.45)",
          dialog:
            "0 0 0 0.5px rgba(1, 4, 9, 0.6), 0 10px 24px rgba(1, 4, 9, 0.35), 0 24px 72px rgba(1, 4, 9, 0.45)",
          tooltip: "0 4px 12px rgba(1, 4, 9, 0.4)",
          balloon: "0 8px 24px rgba(1, 4, 9, 0.45)",
        }
      : {
          popup: "0 6px 20px rgba(31, 35, 40, 0.12)",
          dialog:
            "0 0 0 0.5px rgba(31, 35, 40, 0.1), 0 10px 24px rgba(31, 35, 40, 0.1), 0 24px 72px rgba(31, 35, 40, 0.18)",
          tooltip: "0 4px 12px rgba(31, 35, 40, 0.12)",
          balloon: "0 8px 24px rgba(31, 35, 40, 0.14)",
        };

  return [
    {
      title: "Surfaces",
      tokens: {
        "--bg-app": color("bgColor/default"),
        "--bg-elev": color("bgColor/muted"),
        "--bg-popup": color("overlay/bgColor"),
        "--bg-floating-toolbar": color("overlay/bgColor"),
        "--bg-hover": color("control/transparent/bgColor/hover"),
        "--bg-selected": color("bgColor/accent-muted"),
        "--bg-selected-strong": alpha("fgColor/accent", 0.35),
        "--bg-current-line": color("bgColor/neutral-muted"),
        "--bg-debug-line": color("bgColor/attention-muted"),
        "--bg-backdrop": color("overlay/backdrop/bgColor"),
        "--bg-input": color("bgColor/default"),
      },
    },
    {
      title: "Lines",
      tokens: {
        "--border": color("borderColor/default"),
        "--border-popup": color("overlay/borderColor"),
        "--border-strong": color("borderColor/emphasis"),
        "--border-window": color("borderColor/default"),
        "--control-off": color("fgColor/disabled"),
      },
    },
    {
      title: "Text",
      tokens: {
        "--fg-strong": color("fgColor/default"),
        "--fg-emphasis": color("fgColor/default"),
        "--fg": color("fgColor/default"),
        "--fg-secondary": color("fgColor/muted"),
        "--fg-muted": color("fgColor/muted"),
        "--fg-subtle": color("fgColor/disabled"),
        "--fg-faint": color("fgColor/disabled"),
        "--fg-gutter": color("fgColor/disabled"),
        "--fg-icon": color("fgColor/muted"),
      },
    },
    {
      title: "Accent",
      tokens: {
        "--accent": color("bgColor/accent-emphasis"),
        "--link": color("fgColor/link"),
        "--link-hover": color("fgColor/accent"),
      },
    },
    {
      title: "Charts",
      tokens: {
        "--chart-series": color("fgColor/accent"),
      },
    },
    {
      title: "Status",
      tokens: {
        "--danger": color("fgColor/danger"),
        "--warning": color("fgColor/attention"),
        "--success": color("fgColor/success"),
        "--db-connected": color("fgColor/success"),
        "--db-connected-ring": alpha("fgColor/success", 0.5),
        "--info": color("fgColor/accent"),
      },
    },
    {
      title: "Vcs",
      tokens: {
        "--vcs-modified": color("fgColor/attention"),
        "--vcs-added": color("fgColor/success"),
        "--vcs-deleted": color("fgColor/danger"),
        "--vcs-untracked": color("fgColor/success"),
        "--vcs-ignored": color("fgColor/muted"),
        "--vcs-conflict": color("fgColor/severe"),
        "--gutter-modified": color("bgColor/attention-muted"),
        "--gutter-added": color("bgColor/success-muted"),
        "--gutter-deleted": color("bgColor/danger-muted"),
        "--diff-modified": color("bgColor/attention-muted"),
        "--diff-inserted": color("bgColor/success-muted"),
        "--diff-deleted": color("bgColor/danger-muted"),
        "--diff-modified-stripe": color("bgColor/attention-emphasis"),
        "--diff-inserted-stripe": color("bgColor/success-emphasis"),
        "--diff-deleted-stripe": color("bgColor/danger-emphasis"),
        "--diff-conflict-stripe": color("bgColor/severe-emphasis"),
        "--diff-separator-wave": color("fgColor/disabled"),
      },
    },
    {
      title: "Shadows and window controls",
      tokens: {
        "--shadow-popup": shadows.popup,
        "--shadow-dialog": shadows.dialog,
        "--traffic-close": "#ff5f57",
        "--traffic-close-border": "#e0443e",
        "--traffic-close-pressed": "#bf4942",
        "--traffic-glyph": "#4d0000",
        "--traffic-off": v.kind === "dark" ? "#3d444d" : "#dddddd",
        "--traffic-off-border": v.kind === "dark" ? "#3d444d" : "#c8c8c8",
      },
    },
    {
      title: "Additive",
      tokens: {
        "--bg-stripe-tooltip": "var(--bg-tooltip)",
        "--fg-stripe-tooltip": "var(--fg-tooltip)",
        "--border-stripe-tooltip": "var(--border-tooltip)",
        "--shadow-stripe-tooltip": "var(--shadow-tooltip)",
        "--bg-tooltip": color("tooltip/bgColor"),
        "--fg-tooltip": color("tooltip/fgColor"),
        "--border-tooltip": color("borderColor/default"),
        "--bg-control": color("control/bgColor/rest"),
        "--bg-control-hover": color("control/bgColor/hover"),
        "--bg-active": color("control/bgColor/active"),
        "--bg-scrim": color("overlay/backdrop/bgColor"),
        "--fg-on-accent": color("fgColor/onEmphasis"),
        "--shadow-tooltip": shadows.tooltip,
        "--shadow-balloon": shadows.balloon,
      },
    },
    {
      title: "Islands contract",
      tokens: {
        "--bg-frame": color("bgColor/muted"),
        "--bg-island": color("bgColor/default"),
        "--bg-stripe-hover": color("control/transparent/bgColor/hover"),
        "--bg-stripe-selected": color("control/transparent/bgColor/selected"),
        "--fg-stripe-selected-active": color("fgColor/onEmphasis"),
        "--fg-stripe-label": color("fgColor/muted"),
        "--bg-tab-selected": color("bgColor/default"),
        "--border-tab-selected": color("underlineNav/borderColor/active"),
        "--bg-tab-selected-inactive": color("bgColor/muted"),
        "--border-tab-selected-inactive": color("borderColor/default"),
        "--bg-tab-hover": color("control/transparent/bgColor/hover"),
        "--border-editor-tabs": color("borderColor/default"),
        "--bg-tree-selected": color("bgColor/accent-muted"),
        "--bg-tree-selected-inactive": color("bgColor/neutral-muted"),
        "--bg-tree-hover": color("control/transparent/bgColor/hover"),
        "--bg-toolbar-hover": color("control/transparent/bgColor/hover"),
        "--bg-toolbar-pressed": color("control/transparent/bgColor/active"),
        "--bg-toolbar-selected": color("bgColor/accent-muted"),
        "--bg-toolbar-selected-hover": alpha("fgColor/accent", 0.28),
        // tokens.css derives the base from --accent, which is blue; set it so the
        // green primary button and its hover agree.
        "--bg-button-primary": color("button/primary/bgColor/rest"),
        "--bg-button-primary-hover": color("button/primary/bgColor/hover"),
        "--fg-button-primary": color("button/primary/fgColor/rest"),
        "--bg-button": color("button/default/bgColor/rest"),
        "--border-button": color("button/default/borderColor/rest"),
        "--bg-field": color("bgColor/default"),
        "--bg-checkbox": color("control/bgColor/rest"),
        "--border-checkbox": color("control/borderColor/emphasis"),
        "--bg-toggle-on": color("control/checked/bgColor/rest"),
        "--fg-toggle-on": color("control/checked/fgColor/rest"),
        "--bg-toggle-off": color("control/bgColor/rest"),
        "--fg-toggle-off": color("fgColor/disabled"),
        "--border-toggle": color("control/borderColor/rest"),
        "--bg-toggle-knob": color("fgColor/disabled"),
        "--focus-ring-soft": color("focus/outlineColor"),
        "--scrollbar-thumb": alpha("fgColor/muted", 0.2),
        "--scrollbar-thumb-hover": alpha("fgColor/muted", 0.33),
        "--bg-search-match": color("bgColor/attention-muted"),
        "--bg-search-match-current": alpha("fgColor/attention", 0.45),
        "--fg-search-match": color("fgColor/default"),
        "--bg-dialog": color("bgColor/default"),
        "--bg-popup-inline": color("bgColor/muted"),
        "--bg-popup-advertiser": color("bgColor/muted"),
        "--bg-feedback-info": color("bgColor/accent-muted"),
        "--border-feedback-info": color("borderColor/accent-muted"),
        "--bg-feedback-error": color("bgColor/danger-muted"),
        "--border-feedback-error": color("borderColor/danger-muted"),
        "--bg-feedback-warning": color("bgColor/attention-muted"),
        "--border-feedback-warning": color("borderColor/attention-muted"),
        "--bg-feedback-success": color("bgColor/success-muted"),
        "--border-feedback-success": color("borderColor/success-muted"),
        "--bg-counter": color("bgColor/neutral-emphasis"),
        "--fg-counter": color("fgColor/onEmphasis"),
        "--bg-progress-track": color("bgColor/neutral-muted"),
      },
    },
  ];
}

export function uiTokens(t, v) {
  return Object.assign({}, ...uiGroups(t, v).map((g) => g.tokens));
}

/** Fail loudly when Primer renames a token the UI mapping relies on. */
export function assertPrimerTokens(t) {
  for (const group of uiGroups(t, { kind: "light" })) {
    for (const [name, value] of Object.entries(group.tokens)) {
      if (value === undefined || value === null) throw new Error(`${name} has no value`);
    }
  }
}

export { token };

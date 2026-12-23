/**
 * Small colour helpers. Primer's Figma export stores colours as
 * `{ r, g, b, a }` with channels in 0..1; OpenIDEA wants CSS values, so the
 * generator turns them into `#rrggbb` / `#rrggbbaa`.
 */

/** Parse a CSS hex, rgb() or hsl() colour. Returns channels 0..255 and alpha 0..1. */
export function parseColor(value) {
  if (typeof value !== "string") throw new TypeError(`not a colour: ${value}`);
  const s = value.trim().toLowerCase();
  if (s === "transparent") return { r: 0, g: 0, b: 0, a: 0 };

  const hex = /^#([0-9a-f]{3,8})$/.exec(s);
  if (hex) {
    const h = hex[1];
    const expand = (x) => (x.length === 1 ? x + x : x);
    if (h.length === 3 || h.length === 4) {
      return {
        r: parseInt(expand(h[0]), 16),
        g: parseInt(expand(h[1]), 16),
        b: parseInt(expand(h[2]), 16),
        a: h.length === 4 ? parseInt(expand(h[3]), 16) / 255 : 1,
      };
    }
    if (h.length === 6 || h.length === 8) {
      return {
        r: parseInt(h.slice(0, 2), 16),
        g: parseInt(h.slice(2, 4), 16),
        b: parseInt(h.slice(4, 6), 16),
        a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
      };
    }
  }

  const rgb = /^rgba?\(([^)]+)\)$/.exec(s);
  if (rgb) {
    const parts = rgb[1].split(/[\s,/]+/).filter(Boolean);
    const channel = (p) =>
      p.endsWith("%") ? Math.round((parseFloat(p) / 100) * 255) : parseFloat(p);
    return {
      r: channel(parts[0]),
      g: channel(parts[1]),
      b: channel(parts[2]),
      a: parts[3] === undefined ? 1 : parseFloat(parts[3]),
    };
  }

  const hsl = /^hsla?\(([^)]+)\)$/.exec(s);
  if (hsl) {
    const parts = hsl[1].split(/[\s,/]+/).filter(Boolean);
    const h = ((parseFloat(parts[0]) % 360) + 360) % 360;
    const sat = parseFloat(parts[1]) / 100;
    const light = parseFloat(parts[2]) / 100;
    const a = parts[3] === undefined ? 1 : parseFloat(parts[3]);
    const c = (1 - Math.abs(2 * light - 1)) * sat;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = light - c / 2;
    const [r, g, b] =
      h < 60
        ? [c, x, 0]
        : h < 120
          ? [x, c, 0]
          : h < 180
            ? [0, c, x]
            : h < 240
              ? [0, x, c]
              : h < 300
                ? [x, 0, c]
                : [c, 0, x];
    return {
      r: Math.round((r + m) * 255),
      g: Math.round((g + m) * 255),
      b: Math.round((b + m) * 255),
      a,
    };
  }

  return null;
}

const byte = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");

/** `#rrggbb`, or `#rrggbbaa` when the colour is not fully opaque. */
export function toHex(color) {
  const base = `#${byte(color.r)}${byte(color.g)}${byte(color.b)}`;
  return color.a >= 1 ? base : `${base}${byte(color.a * 255)}`;
}

/** Primer Figma colour object (`0..1` channels) to CSS hex. */
export function primerToHex(value) {
  return toHex({
    r: value.r * 255,
    g: value.g * 255,
    b: value.b * 255,
    a: value.a ?? 1,
  });
}

/** Same colour with a new alpha, as `#rrggbbaa`. */
export function withAlpha(value, alpha) {
  const color = typeof value === "string" ? parseColor(value) : value;
  if (!color) throw new Error(`cannot set alpha on ${value}`);
  return toHex({ ...color, a: alpha });
}

/** Linear RGB mix, `ratio` 0 = background, 1 = foreground. */
export function mix(foreground, background, ratio) {
  const fg = typeof foreground === "string" ? parseColor(foreground) : foreground;
  const bg = typeof background === "string" ? parseColor(background) : background;
  if (!fg || !bg) throw new Error(`cannot mix ${foreground} and ${background}`);
  const lerp = (a, b) => a + (b - a) * ratio;
  return toHex({
    r: lerp(bg.r, fg.r),
    g: lerp(bg.g, fg.g),
    b: lerp(bg.b, fg.b),
    a: lerp(bg.a, fg.a),
  });
}

/** Composite a possibly translucent colour over an opaque background. */
export function composite(foreground, background) {
  const fg = typeof foreground === "string" ? parseColor(foreground) : foreground;
  const bg = typeof background === "string" ? parseColor(background) : background;
  if (!fg || !bg) throw new Error(`cannot composite ${foreground} over ${background}`);
  const a = fg.a + bg.a * (1 - fg.a);
  if (a === 0) return { r: 0, g: 0, b: 0, a: 0 };
  return {
    r: (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / a,
    g: (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / a,
    b: (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / a,
    a,
  };
}

const channel = (n) => {
  const c = n / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/** WCAG relative luminance of an opaque colour. */
export function relativeLuminance(color) {
  return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
}

/** WCAG contrast ratio between two colours (alpha is composited over the background). */
export function contrast(foreground, background) {
  const bg = typeof background === "string" ? parseColor(background) : background;
  const fg = typeof foreground === "string" ? parseColor(foreground) : foreground;
  if (!fg || !bg) throw new Error(`cannot compare ${foreground} and ${background}`);
  const fgOverBg = composite(fg, bg);
  const [light, dark] = [relativeLuminance(fgOverBg), relativeLuminance(bg)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

/**
 * `color`, moved towards `target` in 5% steps until it reaches `minimum`:1 on
 * every background. Returned unchanged when it already does.
 */
export function readable(color, target, backgrounds, minimum = 4.5) {
  for (let step = 0; step <= 20; step++) {
    const candidate = step === 0 ? color : mix(target, color, step / 20);
    if (backgrounds.every((bg) => contrast(candidate, bg) >= minimum)) return candidate;
  }
  throw new Error(`${color} cannot reach ${minimum}:1 by mixing in ${target}`);
}

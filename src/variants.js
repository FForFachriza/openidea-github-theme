/** The nine functional themes in @primer/primitives. */
export const VARIANTS = [
  {
    id: "github-light",
    name: "GitHub Light",
    kind: "light",
    primerKey: "light",
  },
  {
    id: "github-light-high-contrast",
    name: "GitHub Light High Contrast",
    kind: "light",
    primerKey: "light_high_contrast",
  },
  {
    id: "github-light-colorblind",
    name: "GitHub Light Colorblind",
    kind: "light",
    primerKey: "light_colorblind",
  },
  {
    id: "github-light-tritanopia",
    name: "GitHub Light Tritanopia",
    kind: "light",
    primerKey: "light_tritanopia",
  },
  {
    id: "github-dark",
    name: "GitHub Dark",
    kind: "dark",
    primerKey: "dark",
  },
  {
    id: "github-dark-dimmed",
    name: "GitHub Dark Dimmed",
    kind: "dark",
    primerKey: "dark_dimmed",
  },
  {
    id: "github-dark-high-contrast",
    name: "GitHub Dark High Contrast",
    kind: "dark",
    primerKey: "dark_high_contrast",
  },
  {
    id: "github-dark-colorblind",
    name: "GitHub Dark Colorblind",
    kind: "dark",
    primerKey: "dark_colorblind",
  },
  {
    id: "github-dark-tritanopia",
    name: "GitHub Dark Tritanopia",
    kind: "dark",
    primerKey: "dark_tritanopia",
  },
];

export function variantById(id) {
  const found = VARIANTS.find((v) => v.id === id);
  if (!found) throw new Error(`unknown variant ${id}`);
  return found;
}

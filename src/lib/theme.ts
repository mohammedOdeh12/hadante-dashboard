export function applyNurseryTheme(color: string) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const softColor = `color-mix(in srgb, ${color} 12%, #ffffff)`;
  const darkColor = `color-mix(in srgb, ${color} 85%, #000000)`;

  root.style.setProperty("--color-primary", color);
  root.style.setProperty("--color-primary-soft", softColor);
  root.style.setProperty("--color-primary-dark", darkColor);

  root.style.setProperty("--color-brand", color);
  root.style.setProperty("--color-brand-dark", darkColor);
}

export function resetNurseryTheme() {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  root.style.removeProperty("--color-primary");
  root.style.removeProperty("--color-primary-soft");
  root.style.removeProperty("--color-primary-dark");
  root.style.removeProperty("--color-brand");
  root.style.removeProperty("--color-brand-dark");
}
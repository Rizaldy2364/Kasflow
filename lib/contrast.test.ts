import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const css = readFileSync("app/globals.css", "utf8");
const colors = [...css.matchAll(/--([\w-]+): light-dark\((#[\da-f]{6}), (#[\da-f]{6})\)/gi)];
const [light, dark] = [2, 3].map(index => Object.fromEntries(colors.map(match => [match[1], match[index]])));

function luminance(hex: string) {
  const [r, g, b] = hex.slice(1).match(/../g)!.map(pair => {
    const value = parseInt(pair, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

function check(a: string, b: string, minimum: number) {
  const x = luminance(a);
  const y = luminance(b);
  const ratio = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  expect(ratio, a + " on " + b).toBeGreaterThanOrEqual(minimum);
}

it.each(["light", "dark"])("keeps %s text, controls and graphics legible", mode => {
  const palette = mode === "light" ? light : dark;
  for (const background of [palette.bg, palette.surface]) {
    for (const token of ["text-primary", "text-secondary", "income", "danger"]) {
      check(palette[token], background, 4.5);
    }
    for (const token of ["accent", "control", "saving"]) check(palette[token], background, 3);
  }
  for (const token of ["text-primary", "text-secondary", "income", "danger"]) {
    check(palette[token], palette.border, 3);
  }
  check(palette.control, palette.border, 3);
  check(palette.marker, palette.border, 3);
  check(palette.accent, "#111111", 4.5);
  check(palette["danger-fill"], "#000000", 4.5);
  check(palette.income, mode === "light" ? "#ffffff" : "#000000", 4.5);
  check(dark["text-secondary"], palette["hero-bg"], 4.5);
  check(dark.control, palette["hero-bg"], 3);
  check(palette["text-primary"], palette.warm, 4.5);
  check(palette.danger, palette.warm, 4.5);
  check(palette["text-primary"], palette["accent-soft"], 4.5);
  check(palette["text-primary"], palette["income-soft"], 4.5);
});

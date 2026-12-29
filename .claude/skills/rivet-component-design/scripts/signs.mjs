#!/usr/bin/env node
// Finds signs of an unfinished or template look on built example pages (references/signs.md). Reads the page, changes nothing.
//   node signs.mjs <base url> <file with example ids, or ids…>
// Options: --width 390  --dark  --only contrast,tiny  --json out.json
// A line is a place to look at, not a defect: open the page before you write it down.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { parseArgs } from "node:util";

const { chromium } = createRequire(`${process.cwd()}/package.json`)("playwright");
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { width: { type: "string", default: "390" }, dark: { type: "boolean" }, only: { type: "string" }, json: { type: "string" } },
});
const [base, first = "", ...more] = positionals;
const ids = first.includes("/") ? readFileSync(first, "utf8").split(/\s+/).filter(Boolean) : [first, ...more];
const only = values.only?.split(",");

/** Runs in the page: switches the theme without its colour transitions, or half-way colours are measured. */
function setTheme(name) {
  const still = document.createElement("style");
  still.textContent = "*, ::before, ::after { transition: none !important }";
  document.head.append(still);
  document.documentElement.setAttribute("data-theme", name);
  for (const element of document.body.querySelectorAll("*")) getComputedStyle(element).color;
  still.remove();
}

/** Runs in the page: sign → one place per part. */
function readSigns() {
  const found = {};
  const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });

  const slotOf = (element) => element.closest("[data-slot]")?.dataset.slot ?? element.tagName.toLowerCase();
  const add = (sign, element, value) => ((found[sign] ??= {})[slotOf(element)] ??= value);

  /** Any CSS colour as red, green, blue (0 to 255) and opacity (0 to 1). */
  const colourOf = (css) => {
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = css;
    canvas.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };
  const over = ([r, g, b, a], under) => [r, g, b].map((part, i) => part * a + under[i] * (1 - a));
  const lightness = (rgb) => {
    const [r, g, b] = rgb.map((part) => (part / 255 <= 0.04045 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => {
    const [dark, light] = [lightness(a), lightness(b)].sort((x, y) => x - y);
    return (light + 0.05) / (dark + 0.05);
  };

  /** The colour behind an element, or undefined when a picture, a gradient or a neighbour lies there. */
  const groundOf = (element) => {
    const layers = [];
    for (let node = element; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.backgroundImage !== "none" || Number(style.opacity) < 1) return undefined;
      const colour = colourOf(style.backgroundColor);
      layers.push(colour);
      if (colour[3] === 1) break;
    }
    return layers.reverse().reduce((under, layer) => over(layer, under), [255, 255, 255]);
  };
  /** What is really on top in the middle of the text, so a mark that slides under it is not missed. */
  const isCovered = (element, box) => {
    const stack = document.elementsFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    const below = stack.slice(stack.indexOf(element) + 1);
    return below.some((other) => !other.contains(element) && getComputedStyle(other).backgroundColor !== "rgba(0, 0, 0, 0)");
  };

  const isSeen = (element) => {
    const box = element.getBoundingClientRect();
    return box.width > 1 && box.height > 1 && element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  const ownText = (element) =>
    [...element.childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.data)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();

  const readWords = (element, text) => {
    if (/lorem|john doe|jane doe|\bacme\b|\b(item|line|notification|option) \d/i.test(text)) add("filler-copy", element, text.slice(0, 50));
    if (/^(submit|ok|click (me|here)|press me|hover me|learn more|get started|call to action)$/i.test(text)) add("vague-button", element, text);
    if (/^[\w ]+: (none|nothing yet|-|undefined|null)$/i.test(text)) add("debug-line", element, text);
    if (/\s[·•|]\s|^[·•|]$/.test(text)) add("separator", element, text.slice(0, 50));
    if (/[a-z]!+(\s|$)/i.test(text)) add("exclamation", element, text.slice(0, 50));
    if (/^(button|label|h\d|legend)$/i.test(element.tagName) && /^[A-Z][a-z]+ [A-Z][a-z]{2,}( [A-Z][a-z]+)*$/.test(text)) add("title-case", element, text);
  };
  const readType = (element, text, style) => {
    const size = parseFloat(style.fontSize);
    if (size < 11) add("tiny", element, `${size}px ${text.slice(0, 30)}`);
    if (size < 16 && parseFloat(style.letterSpacing) < 0) add("tight-small", element, `${size}px ${style.letterSpacing}`);
    if (Number(style.fontWeight) >= 700) add("bold", element, `${style.fontWeight} ${text.slice(0, 30)}`);
    if (style.textTransform === "uppercase" && text.length > 2) add("uppercase", element, text.slice(0, 30));
    if (/[$€£₴]\s?\d/.test(text) && !style.fontVariantNumeric.includes("tabular")) add("loose-digits", element, text.slice(0, 30));
  };
  const readContrast = (element, text, style) => {
    if (element.closest("[disabled], [aria-disabled=true], [data-disabled=true]")) return;
    const box = element.getBoundingClientRect();
    const ground = groundOf(element);
    if (!ground || style.backgroundClip === "text" || isCovered(element, box)) return;
    const ratio = contrast(over(colourOf(style.color), ground), ground);
    const isLarge = parseFloat(style.fontSize) >= 24 || (parseFloat(style.fontSize) >= 18.66 && Number(style.fontWeight) >= 700);
    if (ratio < (isLarge ? 3 : 4.5)) add("contrast", element, `${ratio.toFixed(2)} ${text.slice(0, 30)}`);
  };
  /** A switch or slider whose empty track has the colour of what it lies on. */
  const readTrack = (element) => {
    if (!element.matches("[data-slot$=switch-control], [data-slot$=-track]") || !element.parentElement) return;
    const [track, behind] = [groundOf(element), groundOf(element.parentElement)];
    if (track && behind && contrast(track, behind) < 1.08) add("no-track", element, contrast(track, behind).toFixed(2));
  };
  /** Choices in one row that look like cards but are not equally wide. */
  const readRow = (element) => {
    if (!element.matches("[role=radiogroup], [role=group], [data-slot*=group]")) return;
    const boxes = [...element.children].filter(isSeen).map((child) => child.getBoundingClientRect());
    const cards = boxes.filter((box) => box.height > 60);
    const widths = cards.filter((box) => Math.abs(box.y - cards[0].y) < 2).map((box) => Math.round(box.width));
    if (widths.length > 1 && Math.max(...widths) - Math.min(...widths) > 3) add("uneven-row", element, widths.join(" / "));
  };

  const icons = new Set();
  const sizes = new Set();
  for (const element of document.body.querySelectorAll("*")) {
    if (element.closest("svg *, script, style") || !isSeen(element)) continue;
    const style = getComputedStyle(element);
    if (element.tagName === "svg") {
      icons.add(Math.round(element.getBoundingClientRect().width));
      continue;
    }
    readTrack(element);
    readRow(element);
    if (/\.\.\.|…/.test(element.getAttribute("placeholder") ?? "")) add("long-placeholder", element, element.getAttribute("placeholder"));
    if (style.transitionProperty === "all" && parseFloat(style.transitionDuration) > 0) add("transition-all", element, style.transitionDuration);
    const text = ownText(element);
    if (!text) continue;
    sizes.add(parseFloat(style.fontSize));
    readWords(element, text);
    readType(element, text, style);
    readContrast(element, text, style);
  }
  if (icons.size > 3) add("icon-sizes", document.body, [...icons].sort((a, b) => a - b).join(" "));
  if (sizes.size > 5) add("text-sizes", document.body, [...sizes].sort((a, b) => a - b).join(" "));
  return Object.fromEntries(Object.entries(found).map(([sign, places]) => [sign, Object.entries(places).map(([part, value]) => `${part}: ${value}`)]));
}

const theme = values.dark ? "dark" : "light";
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: Number(values.width), height: 800 }, colorScheme: theme });
const all = {};
const queue = [...ids];
async function work() {
  const page = await context.newPage();
  for (let id = queue.shift(); id; id = queue.shift()) {
    try {
      await page.goto(`${base}/examples/${id}/frame/`, { timeout: 15_000 });
      await page.evaluate(setTheme, theme);
      all[id] = await page.evaluate(readSigns);
    } catch (error) {
      all[id] = { failed: [String(error).slice(0, 120)] };
    }
  }
}
await Promise.all([work(), work(), work(), work()]);
await browser.close();

const bySign = {};
for (const [id, signs] of Object.entries(all))
  for (const [sign, places] of Object.entries(signs)) if (!only || only.includes(sign)) (bySign[sign] ??= []).push(`${id}  ${places.join(" | ")}`);
if (values.json) writeFileSync(values.json, JSON.stringify(bySign, null, 1));
for (const [sign, lines] of Object.entries(bySign).sort((a, b) => b[1].length - a[1].length)) {
  console.log(`\n${sign} (${lines.length} of ${ids.length} pages)`);
  for (const line of lines.slice(0, values.json ? 0 : 12)) console.log(`  ${line}`);
}

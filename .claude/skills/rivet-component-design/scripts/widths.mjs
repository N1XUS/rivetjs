// Goes through every width and says where text is cut, where texts lie on each other and where the page scrolls sideways.
// node widths.mjs <url or file> [--from 320] [--to 1200] [--step 40] [--in <selector>] [--do 'click:<sel>' | --do 'js:<code>' …] [--out <folder>]
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { existsSync, mkdirSync } from "node:fs";
const { chromium } = createRequire(process.cwd() + "/package.json")("playwright");
const [target, ...args] = process.argv.slice(2);
const all = (name) => args.flatMap((arg, i) => (arg === `--${name}` ? [args[i + 1]] : []));
const one = (name, or) => all(name)[0] ?? or;
const [from, to, step] = [+one("from", 320), +one("to", 1200), +one("step", 40)];
const out = one("out");
if (out) mkdirSync(out, { recursive: true });
const url = existsSync(target) ? pathToFileURL(target).href : target;

/** Runs in the page: every flaw of the visible text, as short lines. */
const flawsIn = (scope) => {
  const root = document.querySelector(scope) ?? document.body;
  const found = new Set();
  const texts = [];
  if (document.documentElement.scrollWidth > innerWidth + 1) found.add(`page scrolls sideways by ${document.documentElement.scrollWidth - innerWidth} px`);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const words = walker.currentNode.data.trim();
    const parent = walker.currentNode.parentElement;
    if (!words || !parent.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const range = document.createRange();
    range.selectNodeContents(walker.currentNode);
    const dots = getComputedStyle(parent).textOverflow === "ellipsis" ? parent.getBoundingClientRect().right : Infinity;
    for (const { left, right, top, bottom } of range.getClientRects()) {
      const rect = { left, right: Math.min(right, dots), top, bottom, width: Math.min(right, dots) - left };
      if (rect.width > 2 && bottom - top > 2) texts.push({ words: words.slice(0, 32), parent, rect });
    }
  }
  for (const text of texts) {
    if (text.parent.closest("[inert]")) continue; // pushed aside on purpose
    for (let box = text.parent; box && box !== document.documentElement; box = box.parentElement) {
      const style = getComputedStyle(box);
      if (style.textOverflow === "ellipsis" && style.overflowX !== "visible") break;
      if (style.overflowX === "visible") continue;
      if (/auto|scroll/.test(style.overflowX) && box.scrollWidth > box.clientWidth + 1) break;
      const edge = box.getBoundingClientRect();
      const lost = Math.max(edge.left - text.rect.left, text.rect.right - edge.right);
      if (lost > 1.5 && lost < text.rect.width) found.add(`cut by ${Math.round(lost)} px: “${text.words}”`);
      if (lost >= text.rect.width) text.isGone = true;
    }
  }
  const seen = texts.filter((text) => !text.isGone && text.rect.bottom > 0 && text.rect.top < innerHeight);
  // Everything takes the pointer now, so that the browser lists every layer at a point.
  const reach = document.createElement("style");
  reach.textContent = "*{pointer-events:auto!important}";
  document.head.append(reach);
  const paper = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const isSolid = (node) => {
    const style = getComputedStyle(node);
    if (+style.opacity < 0.95) return false;
    paper.clearRect(0, 0, 1, 1);
    paper.fillStyle = style.backgroundColor;
    paper.fillRect(0, 0, 1, 1);
    return paper.getImageData(0, 0, 1, 1).data[3] > 240;
  };
  seen.forEach((a, i) => {
    for (const b of seen.slice(i + 1)) {
      if (a.parent === b.parent) continue;
      const x = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
      const y = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
      if (x < 2 || y < 5) continue;
      const layers = document.elementsFromPoint(Math.max(a.rect.left, b.rect.left) + x / 2, Math.max(a.rect.top, b.rect.top) + y / 2);
      const places = [a, b].map((text) => layers.indexOf(text.parent));
      if (places.includes(-1)) continue;
      const between = layers.slice(Math.min(...places), Math.max(...places));
      if (!between.some(isSolid)) found.add(`on each other: “${a.words}” and “${b.words}”`);
    }
  });
  reach.remove();
  return [...found];
};

const browser = await chromium.launch();
const lines = new Map();
const widths = Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
await Promise.all(
  [0, 1, 2, 3].map(async (lane) => {
    for (const width of widths.filter((_, i) => i % 4 === lane)) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      page.setDefaultTimeout(2500);
      await page.goto(url);
      await page.waitForTimeout(400);
      for (const action of all("do")) {
        const [kind, ...rest] = action.split(":");
        const what = rest.join(":");
        await (kind === "click" ? page.click(what) : page.evaluate(what)).catch((error) => lines.set(`step failed: ${String(error).split("\n")[0].slice(0, 90)}`, [...(lines.get(`step failed: ${String(error).split("\n")[0].slice(0, 90)}`) ?? []), width]));
        await page.waitForTimeout(700);
      }
      for (const flaw of await page.evaluate(flawsIn, one("in", "body"))) lines.set(flaw.replace(/by \d+ px/, "by some px"), [...(lines.get(flaw.replace(/by \d+ px/, "by some px")) ?? []), width]);
      if (out) await page.screenshot({ path: `${out}/${width}.png` });
      await page.close();
    }
  }),
);
await browser.close();
for (const [flaw, at] of lines) console.log(`${at.sort((a, b) => a - b).join(" ")}  ${flaw}`);
console.log(`${widths.length} widths, ${lines.size} kinds of flaws`);

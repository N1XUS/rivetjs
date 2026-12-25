// The title between the views: "2026" and "September 2026". The word, the year and what stands beside them share one line, so at no
// moment one may stand on another, whatever the word and the font are.
import { afterEach, describe, expect, it } from "vitest";
import { titles, type Titles } from "../calendar/motion-title.ts";

let motion: Titles | undefined;
afterEach(() => {
  motion?.destroy();
  document.body.replaceChildren();
});

const frame = () => new Promise(requestAnimationFrame);

async function change(from: string, to: string, style: string) {
  document.body.innerHTML = `<div id="stage" style="display:flex;align-items:center;gap:4px;width:max-content;margin:40px;font:500 14px/20px sans-serif;${style}"><span id="title" style="white-space:nowrap">${from}</span><i id="arrow" style="width:12px;height:12px"></i></div>`;
  const title = document.querySelector<HTMLElement>("#title")!;
  const stage = document.querySelector<HTMLElement>("#stage")!;
  motion = titles(() => stage, "#title");
  motion.note();
  (title.firstChild as Text).data = to;
  motion.read(1);
  motion.change(false, true);
  for (let i = 0; i < 4; i++) await frame();
  const all = stage.getAnimations({ subtree: true });
  expect(all.length).toBeGreaterThan(1);
  for (const animation of all) animation.pause();
  return { stage, all };
}

/** Every letter that can be seen, where it is. */
function letters(stage: HTMLElement) {
  const walker = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
  const found: { text: string; left: number; right: number }[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    // The text of the title itself only holds the place while its letters move.
    if (node.parentElement!.id === "title") continue;
    let opacity = 1;
    for (let at = node.parentElement; at && at !== stage; at = at.parentElement) {
      const look = getComputedStyle(at);
      opacity *= look.visibility === "hidden" ? 0 : +look.opacity;
    }
    if (opacity < 0.2 || !node.data.trim()) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const { left, right } = range.getBoundingClientRect();
    found.push({ text: node.data, left, right });
  }
  return found;
}

const FONTS = { usual: "", "mono 13": "font:13px/18px Menlo,monospace;", "28 bold": "font:700 28px/34px Georgia,serif;" };

describe.each(Object.entries(FONTS))("the title, %s", (_, style) => {
  it.each([
    ["2026", "May 2026"],
    ["2026", "September 2026"],
    ["September 2026", "2026"],
    ["May 2026", "2026"],
  ])("%s to %s: word, year and arrow keep off each other", async (from, to) => {
    const { stage, all } = await change(from, to, style);
    const arrow = document.querySelector("#arrow")!;
    const moved = new Set<number>();
    for (let ms = 0; ms <= 320; ms += 10) {
      for (const animation of all) animation.currentTime = ms;
      const seen = letters(stage);
      const digits = seen.filter(({ text }) => /\d/.test(text));
      const word = seen.filter(({ text }) => /\p{L}/u.test(text));
      expect(digits.length, `year at ${ms}`).toBeGreaterThan(0);
      const start = Math.min(...digits.map(({ left }) => left));
      const end = Math.max(...digits.map(({ right }) => right));
      moved.add(Math.round(start));
      if (word.length) expect(Math.max(...word.map(({ right }) => right)), `word on year at ${ms}`).toBeLessThan(start + 1);
      expect(arrow.getBoundingClientRect().left - end, `arrow on year at ${ms}`).toBeGreaterThan(2);
    }
    expect(moved.size).toBeGreaterThan(3);
  });
});

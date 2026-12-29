// List motion takes every size, colour and corner from the page: with very different styles nothing may jump at the first moment of a
// motion, nor at the last one. Compared are the boxes of everything that is seen, not pictures.
import { afterEach, describe, expect, it } from "vitest";

import { attachListMotion } from "../list-motion/index.ts";
import { attachWrapMotion } from "../list-motion/wrap.ts";

const STYLES: Record<string, string> = {
  plain: "",
  "another font": "* { font-family: Georgia, serif; font-size: 23px; letter-spacing: 0.1em; line-height: 1.9 }",
  "28 px rows": ".row { height: 28px; min-height: 0; padding: 2px 8px }",
  "tall rows": ".row { height: 72px }",
  "thick borders": ".card { border: 7px solid red } .row { border: 5px solid blue }",
  gaps: ".rows { display: grid; gap: 11px }",
  "margins on rows": ".row { margin: 6px 3px }",
  "padding of the list": ".rows { padding: 13px 22px 5px 9px; border: 3px solid grey }",
  "round corners": ".card { border-radius: 48px 4px 20px 0 }",
  "a shadow": ".card { box-shadow: 0 6px 24px #0005 }",
  "content-box": ".host * { box-sizing: content-box }",
  "right to left": ".host { direction: rtl }",
  zoom: ".host { zoom: 1.25 }",
  "scaled box": ".host { transform: scale(1.13); transform-origin: 0 0 }",
  "anchored at the bottom": ".card { position: absolute; bottom: 20px; left: 0; right: 0 }",
  "in the middle": ".host { display: grid; align-content: center }",
  "pale rows": ".row { opacity: 0.6 }",
  "a fixed height": ".card { height: 420px }",
  "transitions everywhere": ".host * { transition: all 0.3s }",
};
const BASE = `.host { position: relative; width: 320px; height: 640px } .card { background: #eee; border-radius: 16px; overflow: clip }
  .row { box-sizing: border-box; min-height: 40px; padding: 8px 12px } .foot { padding: 8px 12px }
  .wrap .rows { display: flex; flex-wrap: wrap; gap: 6px } .wrap .row { min-height: 0 }`;

let undo: (() => void)[] = [];
afterEach(() => {
  for (const fn of undo.reverse()) fn();
  undo = [];
});

interface Place {
  name: string;
  rect: number[];
  opacity: string;
}
function mount(css: string, isWrap: boolean) {
  const style = document.head.appendChild(document.createElement("style"));
  style.textContent = BASE + css;
  const host = document.body.appendChild(document.createElement("div"));
  host.className = `host ${isWrap ? "wrap" : ""}`;
  host.innerHTML = '<div class="card"><div class="foot head">Names</div><div class="rows"></div><div class="foot">Total</div></div>';
  const rows = host.querySelector<HTMLElement>(".rows")!;
  const motion = isWrap ? attachWrapMotion() : attachListMotion();
  undo.push(
    () => host.remove(),
    () => style.remove(),
    motion.destroy,
  );
  const elements = new Map<string, HTMLElement>();
  const put = (keys: string): void => {
    for (const [key, element] of elements) if (!keys.includes(key)) (element.remove(), elements.delete(key));
    for (const key of keys) {
      if (!elements.has(key)) {
        const row = document.createElement("div");
        row.className = "row";
        row.dataset.key = key;
        row.dataset.name = key;
        row.textContent = `Row ${key.repeat(4)}`;
        elements.set(key, row);
      }
      rows.append(elements.get(key)!);
    }
  };
  put("abcdefgh");
  return {
    motion,
    async set(keys: string) {
      host.addEventListener("click", () => (motion.before({ rows }), put(keys)), { once: true });
      host.dispatchEvent(new MouseEvent("click"));
      await Promise.resolve();
      for (const animation of document.getAnimations()) animation instanceof CSSTransition ? animation.finish() : animation.pause();
    },
    at(isEnd: boolean) {
      for (const animation of document.getAnimations()) {
        if (animation instanceof CSSTransition) animation.finish();
        else animation.currentTime = isEnd ? (animation.effect!.getTiming().duration as number) - 0.001 : 0;
      }
    },
    /** Everything somebody sees: rows, copies of rows, what stands around them, and the coloured card. */
    seen(): Place[] {
      // The list may be a card too: its skins stand right before it.
      const card = host.querySelector(".card")!;
      const plate = [...host.querySelectorAll("[data-list-ground]")].find((one) => one.nextElementSibling !== rows);
      const skins = plate?.querySelectorAll<HTMLElement>(":scope > div > div") ?? [];
      const [first, last] = skins.length ? [skins[0]!.getBoundingClientRect(), skins[skins.length - 1]!.getBoundingClientRect()] : [];
      const own = card.getBoundingClientRect();
      const edges = [own.left, first?.top ?? own.top, own.width, (last?.bottom ?? own.bottom) - (first?.top ?? own.top)];
      const pieces = [...host.querySelectorAll<HTMLElement>("[data-name], .foot")].map((element): Place => {
        const { left, top, width, height } = element.getBoundingClientRect();
        let opacity = 1;
        for (let box: HTMLElement | null = element; box && box !== host; box = box.parentElement) opacity *= Number(getComputedStyle(box).opacity);
        return { name: element.dataset.name ?? element.textContent!, rect: [left, top, width, height], opacity: opacity.toFixed(2) };
      });
      return [
        { name: "card", rect: edges, opacity: "1.00" },
        ...pieces.filter(({ rect, opacity }) => Number(opacity) > 0.02 && rect[1]! < innerHeight && rect[1]! + rect[3]! > 0),
      ].sort((a, b) => (a.name < b.name ? -1 : 1));
    },
    host,
  };
}
const expectSame = (now: Place[], rest: Place[], note: string): void => {
  expect(
    now.map(({ name, opacity }) => `${name} ${opacity}`),
    note,
  ).toEqual(rest.map(({ name, opacity }) => `${name} ${opacity}`));
  now.forEach((piece, i) =>
    piece.rect.forEach((value, side) => expect(Math.abs(value - rest[i]!.rect[side]!), `${note}: ${piece.name}, side ${side}`).toBeLessThan(0.75)),
  );
};
const CHANGES = { "two leave": "adefgh", "the last one leaves": "abcdefg", "the order turns": "hgfedcba" };

describe.each(Object.entries(STYLES))("%s", (_name, css) => {
  it.each([
    ["rows", false],
    ["tags", true],
  ])("%s: the first and the last moment look like the page at rest", async (_kind, isWrap) => {
    for (const [change, keys] of Object.entries(CHANGES)) {
      const list = mount(css, isWrap);
      const before = list.seen();
      await list.set(keys);
      list.at(false);
      expectSame(list.seen(), before, `${change}, first moment`);
      list.at(true);
      const last = list.seen();
      list.motion.finish();
      list.at(true);
      expectSame(last, list.seen(), `${change}, last moment`);
      expect(list.host.querySelector("[data-list-leaving], [data-list-ground], .card[style], .rows[style], .row[style]"), change).toBeNull();
      for (const fn of undo.reverse()) fn();
      undo = [];
    }
  });
});

// Tabs with motion under very different styles of an app: at the first moment everything still stands where it stood, at the last one where it
// will rest, in the font and the paint of the app.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { signal } from "@rivetjs/reactivity";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { SelectionIndicator } from "../selection-indicator/index.tsx";
import { attachTabsMotion } from "../tabs/motion.ts";
import { Tab, TabList, TabPanel, Tabs } from "../tabs/index.tsx";

const CSS_TEXT = `
#stage { width: 420px; font: 14px/20px sans-serif; color: black; }
#stage [role=tablist] { position: relative; isolation: isolate; display: flex; padding: 4px; background: rgb(230, 230, 230); border-radius: 20px; }
#stage [role=tablist][data-orientation=vertical] { flex-direction: column; width: 160px; }
#stage .tab { position: relative; z-index: 1; display: flex; flex: 1 0 auto; align-items: center; justify-content: center; height: 32px; padding: 0 10px; color: rgb(120, 120, 120); outline: none; }
#stage .tab[data-selected] { color: rgb(0, 0, 0); }
#stage .rv-SelectionIndicator { position: absolute; inset: 0; z-index: -1; background: rgb(255, 255, 255); border-radius: 16px; transition: none; }
`;

interface Look {
  css?: string;
  words?: string[];
  dir?: "rtl";
  isVertical?: boolean;
  /** The indicator goes itself, without a copy. */
  isReal?: boolean;
}
const TAB = "#stage .tab";
const CHOSEN = "#stage .tab[data-selected]";
const MARK = "#stage .rv-SelectionIndicator";
const LIST = "#stage [role=tablist]";
const LOOKS: Record<string, Look> = {
  "as it is": {},
  Georgia: { css: "#stage { font-family: Georgia, serif; }" },
  "mono 13": { css: `${TAB} { font: 13px/18px Menlo, monospace; }` },
  "24 bold": { css: `${TAB} { font-size: 24px; font-weight: 700; height: 48px; }` },
  "letters apart": { css: `${TAB} { letter-spacing: 0.2em; }` },
  "upper case": { css: `${TAB} { text-transform: uppercase; font-style: italic; }` },
  "large paddings": { css: `${LIST} { padding: 14px 30px 6px 22px; gap: 18px; } ${TAB} { padding: 0 18px 4px 9px; }` },
  "thick frames": { css: `${LIST} { border: 5px solid red; } ${TAB} { border: 2px dashed transparent; } ${MARK} { border: 4px solid blue; }` },
  "a frame that shows what is under it": { css: `${MARK} { border: 3px solid rgba(0, 0, 255, 0.3); background: rgba(255, 255, 255, 0.4); }` },
  "radius 0": { css: `${LIST}, ${MARK} { border-radius: 0; }` },
  "radius full": { css: `${LIST}, ${MARK} { border-radius: 9999px; }` },
  "radius in percent": { css: `${MARK} { border-radius: 50% 4px 20px 0; }` },
  "words at the start": { css: `${TAB} { justify-content: flex-start; align-items: flex-end; height: 60px; }` },
  "right to left": { dir: "rtl", words: ["סקירה", "שימוש", "צוות"] },
  "zoom 1.25": { css: "#stage { zoom: 1.25; }" },
  scaled: { css: "#stage { transform: scale(1.13); transform-origin: 0 0; }" },
  "half a pixel": { css: "#stage { padding: 0.37px 0 0 0.41px; }" },
  "long words": { words: ["Donaudampfschifffahrt", "Rindfleischetikettierung", "Ok"] },
  "words in lines": { css: `${TAB} { flex: none; width: 90px; height: auto; padding: 8px; }`, words: ["Two words here", "More words too", "One"] },
  "wider when it is chosen": { css: `${CHOSEN} { padding: 0 40px; }` },
  "styled by role": { css: "#stage [role=tab] { font-size: 19px; color: rgb(160, 50, 50); } #stage [role=tab][aria-selected=true] { color: rgb(0, 90, 0); }" },
  "words with a shadow": { css: `${TAB} { text-shadow: 0 1px 2px blue; } ${CHOSEN} { text-shadow: 0 1px 1px red; }` },
  "a gradient": { css: `${MARK} { background: linear-gradient(90deg, orange, lightblue); }`, isReal: true },
  "a shadow": { css: `${MARK} { box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3); }`, isReal: true },
  "up and down": { isVertical: true, css: `${TAB} { flex: none; font-size: 20px; height: 50px; }` },
};

const settle = async () => {
  for (let i = 0; i < 3; i++) await flush();
};
const KEYS = ["a", "b", "c"];
const tab = (key: string) => document.querySelector<HTMLElement>(`#stage .tab[data-key="${key}"]`)!;
const overlay = () => document.querySelector<HTMLElement>("#stage [data-selection-mark]");
const rect = (element: Element) => element.getBoundingClientRect();
type Box = [left: number, top: number, right: number, bottom: number];
const boxOf = (of: Element | Range): Box => {
  const { left, top, right, bottom } = of.getBoundingClientRect();
  return [left, top, right, bottom];
};
const wordsOf = (item: Element): Box => {
  const range = document.createRange();
  range.selectNodeContents([...item.childNodes].find((node) => node.nodeType === 3 && node.nodeValue!.trim())!);
  return boxOf(range);
};
const FONT = ["fontFamily", "fontSize", "fontWeight", "fontStyle", "letterSpacing", "textTransform", "color", "textShadow"] as const;
const lookOf = (item: Element) => {
  const style = getComputedStyle(item);
  return FONT.map((name) => style[name]);
};
/** What a reader sees: the mark, the word on it in its look, the other words, what follows. */
const still = (key: string) => ({
  mark: boxOf(tab(key).querySelector(".rv-SelectionIndicator")!),
  word: wordsOf(tab(key)),
  look: lookOf(tab(key)),
  others: KEYS.filter((other) => other !== key).map((other) => wordsOf(tab(other))),
  below: rect(document.querySelector("#below")!).top,
});
const painted = (isVertical: boolean): Box => {
  const front = overlay()!.firstElementChild!;
  const [ahead, back] = [boxOf(front), boxOf(front.firstElementChild!)];
  return isVertical ? [ahead[0], back[1], ahead[2], ahead[3]] : [back[0], ahead[1], ahead[2], ahead[3]];
};
const near = (seen: readonly number[], wanted: readonly number[], what: string, within = 0.6) =>
  seen.forEach((value, i) => expect(Math.abs(value - wanted[i]!), `${what} ${i}: ${value} for ${wanted[i]}`).toBeLessThanOrEqual(within));

let animate: Element["animate"];
/** Held from the start, so that no frame passes in between. Not paused: a leaving panel stays only while its animation runs. */
const hold = () => {
  Element.prototype.animate = function (this: Element, ...args: Parameters<Element["animate"]>) {
    const animation = animate.apply(this, args);
    animation.playbackRate = 0;
    return animation;
  };
};
const at = (isEnd: boolean) => {
  for (const animation of document.getAnimations()) animation.currentTime = isEnd ? Number(animation.effect!.getComputedTiming().endTime) - 0.01 : 0;
};

let sheet: HTMLStyleElement;
beforeEach(() => {
  animate = Element.prototype.animate;
  sheet = document.head.appendChild(document.createElement("style"));
});
afterEach(() => {
  Element.prototype.animate = animate;
  cleanup();
  sheet.remove();
});

describe("tabs under the styles of an app", () => {
  for (const [name, { css = "", words = ["Overview", "Usage", "Team"], dir = "ltr", isVertical = false, isReal = false }] of Object.entries(LOOKS))
    it(name, async () => {
      sheet.textContent = CSS_TEXT + css;
      const key = signal<string>("a");
      render(() => (
        <div id="stage" dir={dir}>
          <Tabs selectedKey={key as never} orientation={isVertical ? "vertical" : "horizontal"} motion={(tabs) => attachTabsMotion(tabs)}>
            <TabList aria-label="Parts">
              {KEYS.map((id, i) => (
                <Tab id={id} class="tab">
                  {words[i]}
                  <SelectionIndicator />
                </Tab>
              ))}
            </TabList>
            {KEYS.map((id, i) => (
              <TabPanel id={id}>{() => <div style={{ height: `${40 + i * 30}px` }}>{id}</div>}</TabPanel>
            ))}
          </Tabs>
          <p id="below">below</p>
        </div>
      ));
      await settle();
      const before = still("a");
      hold();
      key.set("c");
      await settle();
      at(false);
      const mark = tab("c").querySelector(".rv-SelectionIndicator")!;
      expect(!!overlay()).toBe(!isReal);
      const check = (wanted: ReturnType<typeof still>, on: number, when: string) => {
        near(isReal ? boxOf(mark) : painted(isVertical), wanted.mark, `${when}: mark`);
        near([rect(document.querySelector("#below")!).top], [wanted.below], `${when}: below`);
        if (isReal) return;
        const copy = overlay()!.querySelector("[data-selected]" + (on ? ":last-child" : ""))!;
        expect(copy.textContent).toBe(words[on]);
        near(wordsOf(copy), wanted.word, `${when}: word on the mark`);
        expect(lookOf(copy)).toEqual(wanted.look);
      };
      check(before, 0, "first");
      near([...wordsOf(tab("b")), ...wordsOf(tab("c"))], before.others.flat(), "first: other words");
      const copies = isReal ? "" : getComputedStyle(tab("c")).color;
      if (copies) expect(copies).toBe(getComputedStyle(tab("b")).color);
      at(true);
      const last = { mark: isReal ? boxOf(mark) : painted(isVertical), below: rect(document.querySelector("#below")!).top };
      const word = isReal ? undefined : wordsOf(overlay()!.querySelector("[data-selected]:last-child")!);
      Element.prototype.animate = animate;
      for (const animation of document.getAnimations()) animation.playbackRate = 1;
      const end = performance.now() + 2000;
      while (
        (overlay() || document.querySelectorAll("#stage [role=tabpanel], #stage [inert]").length > 1 || tab("c").hasAttribute("style")) &&
        performance.now() < end
      )
        await new Promise((resolve) => setTimeout(resolve, 10));
      expect(overlay()).toBeNull();
      const after = still("c");
      near(last.mark, after.mark, "last: mark");
      near([last.below], [after.below], "last: below");
      if (word) near(word, after.word, "last: word on the mark");
      expect([...document.querySelectorAll("#stage [role=tab][style], #stage [role=tablist][style], #stage .rv-SelectionIndicator[style]")]).toEqual([]);
    });
});

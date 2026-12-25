// `attachToggleMotion`: chosen buttons of a ToggleButtonGroup that paint themselves. One choice: a mark glides. Several: neighbours are one
// shape that grows, parts and meets. Under very different styles of an app the first moment looks like before, the last one like after.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cdp } from "vitest/browser";
import { signal, type Signal } from "@rivetjs/reactivity";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import type { Key } from "../collections/types.ts";
import { attachToggleMotion, type ToggleMotionOptions } from "../selection-mark/index.ts";
import { ToggleButton } from "../toggle-button/index.tsx";
import { ToggleButtonGroup } from "../toggle-button-group/index.tsx";

const GROUP = "#stage .group";
const BUTTON = "#stage .group button";
const CHOSEN = "#stage .group button[data-selected]";
const CSS_TEXT = `
#stage { width: 520px; font: 14px/20px sans-serif; color: black; }
${GROUP} { display: inline-flex; width: fit-content; padding: 3px; background: rgb(230, 230, 230); border-radius: 20px; }
${GROUP}[data-orientation=vertical] { flex-direction: column; }
${BUTTON} { position: relative; flex: none; height: 34px; margin: 0; padding: 0 14px; border: 0; background: transparent; font: inherit; color: rgb(120, 120, 120); outline: none; touch-action: auto !important; }
${BUTTON} { border-radius: 17px; }
${CHOSEN} { color: rgb(0, 60, 160); background: rgba(0, 90, 255, 0.2); }
#stage .group:not([data-orientation=vertical]) button[data-selected]:has(+ button[data-selected]) { border-start-end-radius: 0; border-end-end-radius: 0; }
#stage .group:not([data-orientation=vertical]) button[data-selected] + button[data-selected] { border-start-start-radius: 0; border-end-start-radius: 0; }
#stage .group[data-orientation=vertical] button[data-selected]:has(+ button[data-selected]) { border-bottom-left-radius: 0; border-bottom-right-radius: 0; }
#stage .group[data-orientation=vertical] button[data-selected] + button[data-selected] { border-top-left-radius: 0; border-top-right-radius: 0; }
`;

interface Look {
  css?: string;
  words?: string[];
  dir?: "rtl";
  isVertical?: boolean;
  isDetached?: boolean;
  /** The styles change it, nothing of ours moves. */
  isStill?: boolean;
}
const LOOKS: Record<string, Look> = {
  "as it is": {},
  Georgia: { css: "#stage { font-family: Georgia, serif; }" },
  "24 bold": { css: `${BUTTON} { font-size: 24px; font-weight: 700; height: 52px; border-radius: 26px; }` },
  "letters apart": { css: `${BUTTON} { letter-spacing: 0.2em; text-transform: uppercase; }` },
  "large paddings": { css: `${GROUP} { padding: 14px 30px 6px 22px; } ${BUTTON} { padding: 4px 18px 0 9px; }` },
  "a gap, round buttons": { css: `${GROUP} { gap: 7px; } ${BUTTON}, ${CHOSEN} { border-radius: 9px !important; }` },
  "a frame around the group": { css: `${GROUP} { border: 5px solid red; }` },
  "frames around the chosen": { css: `${BUTTON} { border: 2px solid transparent; } ${CHOSEN} { border-color: rgba(0, 0, 200, 0.4); }` },
  "radius 0": { css: `${GROUP}, ${BUTTON} { border-radius: 0; }` },
  "radius full": { css: `${BUTTON} { border-radius: 9999px; }` },
  "painted when it is not chosen": { css: `${GROUP} { background: none; padding: 0; } ${BUTTON}:not([data-selected]) { background: rgb(220, 220, 220); }` },
  "no track": { css: `${GROUP} { background: none; }` },
  "a colour that fades": { css: `${BUTTON} { transition: all 0.2s; }` },
  "right to left": { dir: "rtl", words: ["סקירה", "שימוש", "צוות"] },
  "zoom 1.25": { css: "#stage { zoom: 1.25; }" },
  scaled: { css: "#stage { transform: scale(1.13); transform-origin: 0 0; }" },
  "half a pixel": { css: "#stage { padding: 0.37px 0 0 0.41px; }" },
  "smaller while it is pressed": { css: `${BUTTON} { transform: scale(0.97); }` },
  "up and down": { isVertical: true },
  "up and down, large": { isVertical: true, css: `${BUTTON} { height: 60px; width: 60px; border-radius: 30px; padding: 0; }` },
  "every one alone": {
    isDetached: true,
    css: `${GROUP} { background: none; padding: 0; gap: 4px; } ${BUTTON}, ${CHOSEN} { border-radius: 17px !important; } ${BUTTON}:not([data-selected]) { background: rgb(230, 230, 230); }`,
  },
  "a gradient": { css: `${CHOSEN} { background: linear-gradient(90deg, orange, lightblue); }`, isStill: true },
  "a shadow": { css: `${CHOSEN} { box-shadow: 0 1px 4px rgb(0 0 0 / 0.4); }`, isStill: true },
  "only another colour of the words": { css: `${CHOSEN} { background: none; }`, isStill: true },
};
const WAYS: [from: string, to: string][] = [
  ["a", "ab"],
  ["b", "ab"],
  ["ac", "abc"],
  ["ab", "a"],
  ["abc", "bc"],
  ["abc", "ac"],
  ["", "b"],
  ["b", ""],
  ["a", "c"],
  ["", "abc"],
  ["abc", ""],
];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const settle = async () => {
  for (let i = 0; i < 3; i++) await flush();
};
const until = async (condition: () => unknown, ms = 2500) => {
  const end = performance.now() + ms;
  while (!condition()) {
    if (performance.now() > end) throw new Error(`not in time: ${condition}`);
    await wait(10);
  }
};
const list = () => document.querySelector<HTMLElement>(GROUP)!;
const buttons = () => [...document.querySelectorAll<HTMLElement>("#stage .group > button")];
const button = (key: string) => buttons()["abc".indexOf(key)]!;
const overlay = () => document.querySelector<HTMLElement>("#stage [data-selection-mark]");

type Box = [left: number, top: number, right: number, bottom: number];
const boxOf = (of: Element | Range): Box => {
  const { left, top, right, bottom } = of.getBoundingClientRect();
  return [left, top, right, bottom];
};
const wordsOf = (item: Element): Box => {
  const range = document.createRange();
  range.selectNodeContents(item);
  return boxOf(range);
};
/** Boxes that touch or lie on each other are one. */
const joined = (boxes: Box[]): Box[] => {
  const out: Box[] = [];
  for (const box of boxes.sort((x, y) => x[0] - y[0] || x[1] - y[1])) {
    const last = out.at(-1);
    if (last && box[0] <= last[2] + 0.3 && box[1] <= last[3] + 0.3)
      out[out.length - 1] = [last[0], last[1], Math.max(last[2], box[2]), Math.max(last[3], box[3])];
    else out.push(box);
  }
  return out;
};
const atRest = (isPressed = false): Box[] =>
  joined(
    buttons()
      .filter((item) => item.hasAttribute("data-selected"))
      .map((item) => {
        const box = boxOf(item);
        const [x, y] = isPressed ? [((box[2] - box[0]) * (1 / 0.97 - 1)) / 2, ((box[3] - box[1]) * (1 / 0.97 - 1)) / 2] : [0, 0];
        return [box[0] - x, box[1] - y, box[2] + x, box[3] + y];
      }),
  );
/** What the layer of the shapes shows. The first ones are what lies under them: buttons that are painted without being chosen. */
const shapes = (isVertical: boolean): Box[] =>
  joined(
    [...overlay()!.children]
      .filter((shape) => (shape as HTMLElement).style.opacity && Number(getComputedStyle(shape).opacity) > 0.05)
      .map((shape) => {
        const [front, back] = [boxOf(shape.firstElementChild!), boxOf(shape.firstElementChild!.firstElementChild!)];
        return isVertical ? [front[0], back[1], front[2], front[3]] : [back[0], front[1], front[2], front[3]];
      }),
  );
const near = (seen: readonly number[], wanted: readonly number[], what: string, within = 0.7) => {
  expect(seen.length, what).toBe(wanted.length);
  seen.forEach((value, i) => expect(Math.abs(value - wanted[i]!), `${what} ${i}: ${value} for ${wanted[i]}`).toBeLessThanOrEqual(within));
};

let animate: Element["animate"];
/** All of them, also those without a way: `document.getAnimations()` leaves these out. */
let held: Animation[] = [];
/** Held from the start, so that no frame passes in between. */
const hold = () => {
  Element.prototype.animate = function (this: Element, ...args: Parameters<Element["animate"]>) {
    const animation = animate.apply(this, args);
    animation.playbackRate = 0;
    held.push(animation);
    return animation;
  };
};
const ours = () => held.filter((animation) => animation.playState !== "idle");
const at = (ms: number) => {
  for (const animation of ours()) animation.currentTime = Math.min(ms, Number(animation.effect!.getComputedTiming().endTime) - 0.01);
};
const letGo = async () => {
  Element.prototype.animate = animate;
  for (const animation of ours()) {
    animation.playbackRate = 1;
    animation.finish();
  }
  held = [];
  await until(() => !overlay());
  for (const animation of document.getAnimations()) animation.finish();
  // `usePress` leaves its `touch-action` on what was pressed.
  const isLeft = (element: HTMLElement) => element.hasAttribute("style") && !/^touch-action: [\w -]+;$/.test(element.style.cssText);
  expect([list(), ...buttons()].filter(isLeft).map((element) => element.outerHTML)).toEqual([]);
};

let sheet: HTMLStyleElement;
beforeEach(() => {
  animate = Element.prototype.animate;
  held = [];
  sheet = document.head.appendChild(document.createElement("style"));
});
afterEach(() => {
  Element.prototype.animate = animate;
  cleanup();
  sheet.remove();
});

function show(look: Look, start: string, mode: "single" | "multiple", options: ToggleMotionOptions = { isDetached: !!look.isDetached }): Signal<Iterable<Key>> {
  const { css = "", words = ["Left", "Centered", "Right"], dir = "ltr", isVertical = false } = look;
  sheet.textContent = CSS_TEXT + css;
  const keys = signal<Iterable<Key>>([...start]);
  render(() => (
    <div id="stage" dir={dir}>
      <ToggleButtonGroup
        class="group"
        aria-label="Look"
        selectionMode={mode}
        orientation={isVertical ? "vertical" : "horizontal"}
        selectedKeys={keys as never}
        motion={(group) => attachToggleMotion(group, options)}
      >
        {["a", "b", "c"].map((id, i) => (
          <ToggleButton id={id}>{words[i]}</ToggleButton>
        ))}
      </ToggleButtonGroup>
    </div>
  ));
  return keys;
}

describe("several can be chosen", () => {
  for (const [name, look] of Object.entries(LOOKS))
    it(name, async () => {
      const { isVertical = false, isStill = false } = look;
      const isPressed = name === "smaller while it is pressed";
      const keys = show(look, "", "multiple");
      for (const [from, to] of WAYS) {
        const what = `${from || "none"} to ${to || "none"}`;
        keys.set([...from]);
        await settle();
        await letGo();
        const before = atRest(isPressed);
        const words = buttons().map(wordsOf);
        hold();
        keys.set([...to]);
        await settle();
        expect(!!overlay(), what).toBe(!isStill);
        if (isStill) continue;
        at(0);
        near(shapes(isVertical).flat(), before.flat(), `${what}, first`);
        near(buttons().map(wordsOf).flat(), words.flat(), `${what}, words`, 0.1);
        // Nothing of the buttons themselves shines through under the shapes.
        for (const item of buttons().filter((one) => one.hasAttribute("data-selected")))
          expect(getComputedStyle(item).backgroundColor).toBe("rgba(0, 0, 0, 0)");
        at(Infinity);
        const last = shapes(isVertical);
        await letGo();
        near(last.flat(), atRest(isPressed).flat(), `${what}, last`);
      }
    });
});

describe("one can be chosen", () => {
  for (const [name, look] of Object.entries(LOOKS))
    it(name, async () => {
      const { isVertical = false, isDetached = false, isStill = false } = look;
      const isPressed = name === "smaller while it is pressed";
      const keys = show(look, "a", "single");
      await settle();
      const before = atRest(isPressed);
      const word = [wordsOf(button("a")), getComputedStyle(button("a")).color] as const;
      hold();
      keys.set(["c"]);
      await settle();
      expect(!!overlay()).toBe(!isStill);
      if (isStill) return;
      at(0);
      const mark = (): Box[] => {
        if (isDetached) return shapes(isVertical);
        const front = overlay()!.firstElementChild!;
        const [ahead, back] = [boxOf(front), boxOf(front.firstElementChild!)];
        return [isVertical ? [ahead[0], back[1], ahead[2], ahead[3]] : [back[0], ahead[1], ahead[2], ahead[3]]];
      };
      near(mark().flat(), before.flat(), "first");
      const copyOf = (words: string) => [...overlay()!.querySelectorAll("button")].find((copy) => copy.textContent === words)!;
      if (!isDetached) {
        const copy = copyOf(button("a").textContent!);
        near(wordsOf(copy), word[0], "first: word", isPressed ? 1 : 0.6);
        expect(getComputedStyle(copy).color).toBe(word[1]);
        expect(getComputedStyle(copy).backgroundColor).toBe("rgba(0, 0, 0, 0)");
        expect(getComputedStyle(button("c")).color).toBe(getComputedStyle(button("b")).color);
      }
      at(Infinity);
      const last = mark();
      const there = isDetached ? undefined : wordsOf(copyOf(button("c").textContent!));
      await letGo();
      near(last.flat(), atRest(isPressed).flat(), "last");
      if (there) near(there, wordsOf(button("c")), "last: word", isPressed ? 1 : 0.6);
    });
});

describe("on the way", () => {
  it("grows out of the neighbour, never over it or past the new one", async () => {
    const keys = show({}, "a", "multiple");
    await settle();
    hold();
    keys.set(["a", "b"]);
    await settle();
    const [a, b] = [boxOf(button("a")), boxOf(button("b"))];
    let end = a[2];
    for (let ms = 0; ms <= 300; ms += 25) {
      at(ms);
      const [shape, more] = shapes(false);
      expect(more).toBeUndefined();
      near([shape![0], shape![1], shape![3]], [a[0], a[1], a[3]], `${ms} ms`);
      expect(shape![2]).toBeGreaterThanOrEqual(end - 0.5);
      expect(shape![2]).toBeLessThanOrEqual(b[2] + 0.5);
      end = shape![2];
    }
    await letGo();
  });

  it("meets from both sides", async () => {
    const keys = show({}, "ac", "multiple");
    await settle();
    hold();
    keys.set(["a", "b", "c"]);
    await settle();
    at(60);
    const [left, right] = shapes(false);
    const [a, b, c] = ["a", "b", "c"].map((key) => boxOf(button(key))) as [Box, Box, Box];
    expect(left![2]).toBeGreaterThan(a[2] + 2);
    expect(right![0]).toBeLessThan(c[0] - 2);
    expect(Math.abs(left![2] + right![0] - b[0] - b[2])).toBeLessThan(1);
    await letGo();
  });

  it("turns round halfway, from the place it has", async () => {
    const keys = show({}, "a", "multiple");
    await settle();
    keys.set(["a", "b"]);
    await wait(70);
    const [half] = shapes(false);
    keys.set(["a"]);
    await settle();
    const [turned] = shapes(false);
    expect(half![2]).toBeGreaterThan(boxOf(button("a"))[2] + 3);
    // Moments pass between the two looks.
    expect(Math.abs(turned![2] - half![2])).toBeLessThan(30);
    expect(turned![2]).toBeGreaterThan(boxOf(button("a"))[2] + 1);
    expect(turned![2]).toBeLessThan(boxOf(button("b"))[2]);
    await letGo();
    near(atRest().flat(), boxOf(button("a")), "at rest");
  });

  it("takes everything somebody presses quickly", async () => {
    const keys = show({}, "", "multiple");
    await settle();
    for (const now of ["a", "ab", "abc", "ac", "c", "bc", "b", "", "abc", "a"]) {
      keys.set([...now]);
      await wait(25);
      expect(document.querySelectorAll("#stage [data-selection-mark]")).toHaveLength(1);
    }
    await letGo();
    near(atRest().flat(), boxOf(button("a")), "at rest");
  });

  it("one can be chosen, or none: it grows and shrinks where it is", async () => {
    const keys = show({}, "", "single");
    await settle();
    hold();
    keys.set(["b"]);
    await settle();
    at(40);
    const b = boxOf(button("b"));
    const [grown] = shapes(false);
    expect(grown![0]).toBeGreaterThan(b[0]);
    expect(grown![2]).toBeLessThan(b[2]);
    near([grown![0] + grown![2]], [b[0] + b[2]], "middle", 1);
    await letGo();
    keys.set([]);
    await settle();
    expect(overlay()).not.toBeNull();
    await letGo();
  });

  it("is nothing a reader, a selector or a form finds", async () => {
    const keys = show({}, "a", "single");
    await settle();
    keys.set(["c"]);
    await settle();
    const layer = overlay()!;
    expect(layer.inert).toBe(true);
    expect(layer.getAttribute("aria-hidden")).toBe("true");
    expect(layer.querySelectorAll("[id], [name], [role], [data-key], [tabindex], [type]")).toHaveLength(0);
    await letGo();
  });

  it("lands when a button goes", async () => {
    const isShort = signal(false);
    sheet.textContent = CSS_TEXT;
    const keys = signal<Iterable<Key>>(["a"]);
    render(() => (
      <div id="stage">
        <ToggleButtonGroup class="group" aria-label="Look" selectionMode="multiple" selectedKeys={keys as never} motion={(group) => attachToggleMotion(group)}>
          <ToggleButton id="a">Left</ToggleButton>
          <ToggleButton id="b">Centered</ToggleButton>
          {isShort() ? null : <ToggleButton id="c">Right</ToggleButton>}
        </ToggleButtonGroup>
      </div>
    ));
    await settle();
    keys.set(["a", "b"]);
    await settle();
    expect(overlay()).not.toBeNull();
    isShort.set(true);
    await settle();
    await until(() => !overlay(), 100);
    await letGo();
  });

  it("stands still without motion", async () => {
    const keys = show({}, "a", "multiple", { isDisabled: true });
    await settle();
    keys.set(["a", "b"]);
    await settle();
    expect(overlay()).toBeNull();
  });
});

describe("with a finger and the keyboard", () => {
  const send = (method: string, params: Record<string, unknown>) =>
    (cdp() as unknown as { send(method: string, params: Record<string, unknown>): Promise<unknown> }).send(method, params);
  const tap = async (element: Element) => {
    const [left, top, right, bottom] = boxOf(element);
    const frame = window.frameElement?.getBoundingClientRect() ?? { left: 0, top: 0, width: innerWidth };
    const scale = frame.width / innerWidth;
    const point = { x: frame.left + ((left + right) / 2) * scale, y: frame.top + ((top + bottom) / 2) * scale };
    await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
    await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  it("moves by a tap", async () => {
    show({ css: `${GROUP} { transform: none; }` }, "a", "multiple");
    await settle();
    await tap(button("b"));
    await until(() => overlay(), 500);
    expect(button("b").getAttribute("aria-pressed")).toBe("true");
    await letGo();
    near(atRest().flat(), [...boxOf(button("a")).slice(0, 2), ...boxOf(button("b")).slice(2)], "at rest");
  });

  it("moves from a button with a focus ring to the next one", async () => {
    show({ css: `${BUTTON}[data-focus-visible] { box-shadow: 0 0 0 2px blue; }` }, "a", "single");
    await settle();
    button("a").focus();
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
    await until(() => button("b").hasAttribute("data-focus-visible"), 500);
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: " ", code: "Space", text: " ", windowsVirtualKeyCode: 32 });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: " ", code: "Space", windowsVirtualKeyCode: 32 });
    await until(() => overlay(), 500);
    expect(button("b").getAttribute("aria-checked")).toBe("true");
    await letGo();
  });
});

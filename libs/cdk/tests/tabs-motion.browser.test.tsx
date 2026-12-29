// The gliding mark and the moving panels of Tabs (`@rivetjs/cdk/tabs/motion`), with real pointer and key events.
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { cdp } from "vitest/browser";
import { For } from "@rivetjs/runtime/dom";
import { signal, type Signal } from "@rivetjs/reactivity";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { SelectionIndicator } from "../selection-indicator/index.tsx";
import { attachTabsMotion, type TabsMotionOptions } from "../tabs/motion.ts";
import { Tab, TabList, TabPanel, Tabs, type TabsProps } from "../tabs/index.tsx";
import { parkMouse } from "./park-mouse.ts";

afterAll(parkMouse);

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const settle = async () => {
  for (let i = 0; i < 3; i++) await flush();
};
const until = async (condition: () => unknown, ms = 3000) => {
  const end = performance.now() + ms;
  while (!condition()) {
    if (performance.now() > end) throw new Error(`not in time: ${condition}`);
    await wait(10);
  }
};
const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const $$ = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const tab = (key: string) => $(`#stage [data-key="${key}"]`);
const panel = (key: string) => $(`#stage [data-panel="${key}"]`);
const overlay = () => $("[data-selection-mark]");
const rect = (element: Element) => element.getBoundingClientRect();
/** Edges of the mark as it is painted: the outer layer ends it, the inner one starts it. */
const mark = () => {
  const front = overlay().firstElementChild!;
  return { left: rect(front.firstElementChild!).left, right: rect(front).right };
};
const isAtRest = () => !overlay() && $$("#stage [data-panel]").length === 1;
/** Styles that are neither the content's own nor those of `usePress`. */
const leftovers = () =>
  $$("#stage, #stage *").filter(
    (element) => element.hasAttribute("style") && !/^(display: block; )?(height: \d+px;|touch-action: [\w -]+;)$/.test(element.style.cssText),
  );
const play = () => {
  for (const animation of document.getAnimations()) if (animation.playState === "paused") animation.play();
};
const rested = async () => {
  play();
  await until(isAtRest);
  await until(() => !leftovers().length, 1000).catch(() => undefined);
  expect(leftovers().map((element) => element.outerHTML)).toEqual([]);
};
/** Everything that is played, put at one moment. Not past its end: the document forgets it there, and nobody could play it on. */
const at = (ms: number) => {
  for (const animation of document.getAnimations()) {
    animation.pause();
    animation.currentTime = Math.min(ms, Number(animation.effect!.getComputedTiming().endTime) - 0.01);
  }
};

/** Right after a choice: everything still looks as before it. */
const begin = async () => {
  await settle();
  at(0);
};

const CSS_TEXT = `
#stage { width: 300px; font: 14px/20px sans-serif; }
#stage[data-side] > div { display: flex; }
#stage [role=tablist] { display: flex; width: 300px; padding: 4px; box-sizing: border-box; background: rgb(230, 230, 230); }
#stage [role=tablist][data-orientation=vertical] { flex-direction: column; width: 100px; }
#stage [role=tab] { position: relative; z-index: 1; flex: 1 0 auto; height: 32px; color: rgb(120, 120, 120); }
#stage [role=tab][data-selected], [data-selection-mark] [data-selected] { color: rgb(0, 0, 0); }
#stage .rv-SelectionIndicator { position: absolute; inset: 0; z-index: -1; background: rgb(255, 255, 255); border-radius: 16px; transition: none; }
#stage .line .rv-SelectionIndicator { inset: auto 0 0; height: 2px; }
`;

let sheet: HTMLStyleElement;
let options: { -readonly [K in keyof TabsMotionOptions]: TabsMotionOptions[K] };
beforeEach(() => {
  sheet = document.head.appendChild(document.createElement("style"));
  sheet.textContent = CSS_TEXT;
  options = {};
});
afterEach(() => {
  cleanup();
  sheet.remove();
});

type Options = Partial<TabsProps> & {
  keys?: Signal<string[]>;
  dir?: string;
  isLine?: boolean;
  force?: boolean;
  heights?: Record<string, number>;
  inner?: (key: string) => unknown;
};
async function mount({ keys = signal(["one", "two", "three"]), dir = "ltr", isLine, force, heights = {}, inner, ...props }: Options = {}) {
  render(() => (
    <div id="stage" dir={dir} data-side={props.orientation === "vertical" ? "" : undefined}>
      <Tabs motion={(tabs) => attachTabsMotion(tabs, options)} class={isLine ? "line" : undefined} {...(props as object)}>
        <TabList aria-label="Parts">
          <For each={keys} by={(key) => key}>
            {(key) => (
              <Tab id={key()} isDisabled={key().startsWith("off")}>
                {key()}
                <SelectionIndicator />
              </Tab>
            )}
          </For>
        </TabList>
        {keys().map((key) => (
          <TabPanel
            id={key}
            data-panel={key}
            shouldForceMount={force}
            hidden={(force ? () => ($(`#stage [data-key="${key}"]`)?.dataset["selected"] ? undefined : true) : undefined) as never}
          >
            {() => (inner?.(key) as never) ?? <div style={{ height: `${heights[key] ?? 60}px` }}>content {key}</div>}
          </TabPanel>
        ))}
      </Tabs>
      <p id="below">below</p>
    </div>
  ));
  await settle();
}

const send = (target: EventTarget, type: string, x: number, y: number, more: PointerEventInit = {}) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      pointerId: 7,
      pointerType: "touch",
      isPrimary: true,
      button: 0,
      buttons: 1,
      width: 10,
      height: 10,
      clientX: x,
      clientY: y,
      ...more,
    }),
  );
/** A finger that goes sideways, in steps of a frame. The result lifts it. */
async function finger(target: HTMLElement, dx: number, { steps = 6, dy = 0, pointerType = "touch", hold = 0 } = {}) {
  const box = rect(target);
  const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
  send(target, "pointerdown", x, y, { pointerType });
  for (let i = 1; i <= steps; i++) {
    await wait(16);
    send(target, "pointermove", x + (dx * i) / steps, y + (dy * i) / steps, { pointerType });
  }
  if (hold) await wait(hold);
  return () => send(target, "pointerup", x + dx, y + dy, { buttons: 0, pointerType });
}

interface Session {
  send(method: string, params: Record<string, unknown>): Promise<unknown>;
}
/** A real hand, through the browser: the same events, targets and captures as on a phone or with a mouse. */
async function hand(kind: "finger" | "mouse", type: "down" | "move" | "up", x = 0, y = 0): Promise<void> {
  const box = window.frameElement?.getBoundingClientRect() ?? { left: 0, top: 0, width: innerWidth };
  const scale = box.width / innerWidth;
  const at = { x: box.left + x * scale, y: box.top + y * scale };
  const session = cdp() as unknown as Session;
  if (kind === "finger")
    await session.send("Input.dispatchTouchEvent", {
      type: { down: "touchStart", move: "touchMove", up: "touchEnd" }[type],
      touchPoints: type === "up" ? [] : [at],
    });
  else
    await session.send("Input.dispatchMouseEvent", {
      type: { down: "mousePressed", move: "mouseMoved", up: "mouseReleased" }[type],
      ...at,
      button: "left",
      buttons: type === "up" ? 0 : 1,
      clickCount: 1,
    });
  await wait(20);
}

describe("a scroller around the tabs", () => {
  /** What the box can be scrolled by, over the whole way. */
  const most = (box: HTMLElement) => {
    let way = 0;
    for (let ms = 0; ms <= 300; ms += 20) {
      at(ms);
      way = Math.max(way, box.scrollWidth - box.clientWidth);
    }
    return way;
  };

  it("gets nothing to scroll to from the mark, with a frame around the list", async () => {
    sheet.textContent += "#stage [role=tablist] { border: 5px solid; }";
    await mount();
    const list = $("#stage [role=tablist]");
    tab("three").click();
    await begin();
    expect(overlay()).not.toBeNull();
    expect(most(list)).toBe(0);
    await rested();
  });

  it.each(["ltr", "rtl"] as const)("gets nothing to scroll to from the contents (%s)", async (dir) => {
    sheet.textContent += "#stage { overflow: auto; }";
    await mount({ dir });
    const stage = $("#stage");
    tab("three").click();
    await begin();
    expect(most(stage)).toBe(0);
    await rested();
  });

  it("the tabs are not cut where there is space", async () => {
    sheet.textContent += "#stage { overflow: auto; padding: 24px; }";
    await mount();
    const stage = $("#stage");
    tab("three").click();
    await begin();
    expect(getComputedStyle(stage.firstElementChild!).overflowX).toBe("visible");
    expect(most(stage)).toBe(0);
    await rested();
  });
});

describe("the mark", () => {
  it("glides from tab to tab and leaves nothing behind", async () => {
    await mount();
    const start = rect(tab("one"));
    tab("three").click();
    await begin();
    expect(mark().left).toBeCloseTo(start.left, 0);
    expect(mark().right).toBeCloseTo(start.right, 0);
    at(80);
    const way = mark();
    expect(way.right).toBeGreaterThan(rect(tab("two")).left);
    // The front edge is ahead.
    expect(way.right - start.right).toBeGreaterThan(way.left - start.left + 5);
    await rested();
    expect($$(".rv-SelectionIndicator")).toHaveLength(1);
    expect(tab("three").querySelector(".rv-SelectionIndicator")).not.toBeNull();
  });

  it("covers words with a copy nobody can find", async () => {
    await mount();
    tab("two").click();
    await settle();
    expect(getComputedStyle(tab("two")).color).toBe("rgb(120, 120, 120)");
    const words = [...overlay().querySelectorAll<HTMLElement>("[data-selected]")];
    expect(words.map((word) => word.textContent)).toEqual(["one", "two"]);
    expect(words.map((word) => getComputedStyle(word).color)).toEqual(["rgb(0, 0, 0)", "rgb(0, 0, 0)"]);
    expect(overlay().inert).toBe(true);
    expect(overlay().getAttribute("aria-hidden")).toBe("true");
    expect(overlay().querySelector("[id], [role], [tabindex], [data-key], [data-collection], .rv-SelectionIndicator")).toBeNull();
    await rested();
    expect(getComputedStyle(tab("two")).color).toBe("rgb(0, 0, 0)");
  });

  it("turns round from where it is", async () => {
    await mount();
    tab("three").click();
    await begin();
    at(90);
    const before = mark();
    tab("one").click();
    await begin();
    expect(Math.abs(mark().left - before.left)).toBeLessThan(2);
    expect(before.left).toBeGreaterThan(rect(tab("one")).left + 10);
    await rested();
    expect(tab("one").querySelector(".rv-SelectionIndicator")).not.toBeNull();
  });

  it("is a line without copies when the indicator is one", async () => {
    await mount({ isLine: true });
    tab("two").click();
    await settle();
    expect(rect(overlay()).height).toBeCloseTo(2, 0);
    expect(overlay().textContent).toBe("");
    await rested();
  });

  it("follows a mouse that pulls it, and chooses the tab it is let go over", async () => {
    const seen: unknown[] = [];
    await mount({ onSelectionChange: (key) => seen.push(key) });
    const { left, top, width } = rect(tab("one"));
    const [x, y] = [left + width / 2, top + 16];
    await hand("mouse", "down", x, y);
    for (const dx of [6, 30, 60, 90]) await hand("mouse", "move", x + dx, y + dx / 6);
    await wait(200);
    // The way to the threshold is not part of it.
    expect(mark().left - left).toBeGreaterThan(60);
    // A mouse chooses as it goes down, the chosen one again too, as without motion.
    expect(seen).toEqual(["one"]);
    await hand("mouse", "up", x + 90, y + 15);
    await settle();
    expect(seen).toEqual(["one", "two"]);
    await rested();
    expect(tab("two").getAttribute("aria-selected")).toBe("true");
  });

  it("goes back when it is let go over its own tab, and is not pulled from another one", async () => {
    const seen: unknown[] = [];
    await mount({ onSelectionChange: (key) => seen.push(key) });
    (await finger(tab("one"), 25, { pointerType: "mouse" }))();
    await rested();
    const lift = await finger(tab("three"), -90);
    expect(overlay()).toBeNull();
    lift();
    await settle();
    expect(tab("one").getAttribute("aria-selected")).toBe("true");
    // Of the press itself, as without motion.
    expect(seen).toEqual(["one"]);
  });

  it("lands when tabs come or go on the way", async () => {
    const keys = signal(["one", "two", "three"]);
    await mount({ keys });
    tab("two").click();
    await settle();
    expect(overlay()).not.toBeNull();
    keys.set(["two", "three"]);
    await settle();
    await until(() => !overlay(), 100);
    await rested();
    expect(getComputedStyle(tab("two")).color).toBe("rgb(0, 0, 0)");
  });
});

describe("panels", () => {
  it("the old one leaves against the direction before the new one can be read", async () => {
    await mount();
    tab("two").click();
    await begin();
    expect(panel("one").inert).toBe(true);
    expect(panel("one").id).toBe("");
    expect(rect(panel("two")).left - rect($("#stage")).left).toBeCloseTo(16, 0);
    for (let ms = 0; ms <= 200; ms += 10) {
      at(ms);
      const [old, next] = [panel("one"), panel("two")].map((element) => Number(getComputedStyle(element).opacity));
      expect(Math.min(old!, next!), `${ms} ms`).toBeLessThan(0.05);
    }
    expect(rect(panel("one")).left).toBeLessThan(rect($("#stage")).left - 10);
    await rested();
  });

  it("move the other way back, and in a right to left page", async () => {
    await mount({ dir: "rtl" });
    tab("two").click();
    await begin();
    expect(rect(panel("two")).left - rect($("#stage")).left).toBeCloseTo(-16, 0);
    await rested();
    tab("one").click();
    await begin();
    expect(rect(panel("one")).left - rect($("#stage")).left).toBeCloseTo(16, 0);
    await rested();
  });

  it("the edge below goes along, without a new layout", async () => {
    await mount({ heights: { one: 40, two: 200 } });
    const start = rect($("#below")).top;
    tab("two").click();
    await begin();
    expect(rect($("#below")).top).toBeCloseTo(start, 0);
    at(80);
    const top = rect($("#below")).top;
    expect(top).toBeGreaterThan(start + 40);
    expect(top).toBeLessThan(start + 150);
    // The content is cut where the edge is.
    expect(rect(panel("two")).bottom).toBeCloseTo(top - 14, 0);
    expect(rect(panel("two").firstElementChild!).top).toBeCloseTo(rect($("[role=tablist]")).bottom, 0);
    await rested();
    expect(rect($("#below")).top).toBeCloseTo(start + 160, 0);
  });

  it("a panel that stays in the document keeps what was typed", async () => {
    await mount({ force: true, inner: (key) => <input name={key} /> });
    const input = panel("one").querySelector("input")!;
    input.value = "typed";
    tab("two").click();
    await until(() => !overlay());
    tab("one").click();
    await until(() => !overlay());
    expect(panel("one").querySelector("input")).toBe(input);
    expect(input.value).toBe("typed");
    expect($$("#stage input[name=one]")).toHaveLength(1);
  });

  it("fast keys keep up: no queue, one panel at the end", async () => {
    await mount({ keys: signal(["one", "two", "three", "four", "five"]) });
    tab("one").focus();
    for (const key of ["two", "three", "four", "five"]) {
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
      await wait(30);
      expect(tab(key).getAttribute("aria-selected")).toBe("true");
    }
    await rested();
    expect(panel("five")).not.toBeNull();
  });

  it("vertical tabs move up and down and are not swiped", async () => {
    await mount({ orientation: "vertical" });
    const top = rect(panel("one")).top;
    tab("two").click();
    await begin();
    expect(rect(panel("two")).top - top).toBeCloseTo(16, 0);
    await rested();
    (await finger(panel("two"), -120))();
    await settle();
    expect(tab("two").getAttribute("aria-selected")).toBe("true");
  });

  it("isDisabled: everything at once", async () => {
    options.isDisabled = true;
    await mount();
    tab("two").click();
    await settle();
    expect(overlay()).toBeNull();
    expect($$("#stage [data-panel]")).toHaveLength(1);
    (await finger(panel("two"), -120))();
    await settle();
    expect(tab("two").getAttribute("aria-selected")).toBe("true");
  });

  it("Tabs inside a panel move alone", async () => {
    await mount({
      inner: (key) => (
        <Tabs motion={(tabs) => attachTabsMotion(tabs, options)}>
          <TabList aria-label="Inner">
            <Tab id={`${key}-a`}>
              a<SelectionIndicator />
            </Tab>
            <Tab id={`${key}-b`}>
              b<SelectionIndicator />
            </Tab>
          </TabList>
          <TabPanel id={`${key}-a`}>{() => "inner a"}</TabPanel>
          <TabPanel id={`${key}-b`}>{() => "inner b"}</TabPanel>
        </Tabs>
      ),
    });
    tab("one-b").click();
    await settle();
    expect($$("[data-selection-mark]")).toHaveLength(1);
    expect(tab("one-b").parentElement!.contains(overlay())).toBe(true);
    await until(() => !overlay());
    tab("two").click();
    await settle();
    expect(tab("two").parentElement!.contains(overlay())).toBe(true);
    await rested();
  });
});

describe("bar, words and panel stay together", () => {
  /** Where the words of an element start, whatever else is in it. */
  const top = (element: Element): number => {
    const range = document.createRange();
    range.selectNodeContents([...element.childNodes].find((node) => node.nodeType === 3 && node.nodeValue!.trim())!);
    return rect(range as never).top;
  };
  const CENTRED = "#stage { position: fixed; inset: 0 auto auto 0; height: 400px; display: flex; flex-direction: column; justify-content: center; }";
  const ALONE = "#stage [role=tablist] { align-self: flex-start; }";
  const LOOKS: Record<string, { css?: string; isVertical?: boolean; isTurned?: boolean }> = {
    "page from the top": {},
    "bar in a layer of its own": { css: "#stage [role=tablist] { isolation: isolate; }" },
    "centred page": { css: CENTRED },
    "centred page, turned round": { css: CENTRED, isTurned: true },
    "page from the top, turned round": { isTurned: true },
    "panel with a colour": { css: "#stage [data-panel] { background: rgb(240, 220, 200); padding: 6px; }" },
    "panel with a colour, centred, large words": {
      css: `${CENTRED} #stage { font: 22px/34px serif; } #stage [data-panel] { background: rgb(240, 220, 200); margin-top: 9px; }`,
    },
    "vertical, centred": { css: CENTRED + ALONE, isVertical: true },
    "vertical, centred, turned round": { css: CENTRED + ALONE, isVertical: true, isTurned: true },
  };
  for (const [name, { css = "", isVertical, isTurned }] of Object.entries(LOOKS))
    for (const [from, to] of [
      ["one", "three"],
      ["three", "one"],
    ] as const)
      it(`${name}: ${from} to ${to}`, async () => {
        sheet.textContent += css;
        await mount({ defaultSelectedKey: from, heights: { one: 48, two: 150, three: 210 }, ...(isVertical ? { orientation: "vertical" } : {}) });
        const bar = $("#stage [role=tablist]");
        const labels = () => ["one", "two", "three"].map((key) => +(top(tab(key)) - rect(bar).top).toFixed(1));
        const words = (element: Element) => top(element.firstElementChild!) - rect(bar).top;
        const way = words(panel(from));
        const box = rect(panel(from)).top - rect(bar).top;
        const still = labels();
        const check = (what: string) => {
          labels().forEach((label, i) => expect(Math.abs(label - still[i]!), `${what}: label ${i}`).toBeLessThan(0.2));
          for (const element of $$("#stage [data-panel]")) {
            // Vertical panels come and go up and down, 16 px.
            expect(Math.abs(words(element) - way), `${what}: words of ${element.textContent}`).toBeLessThan(isVertical ? 16.6 : 0.6);
            if (css.includes("background"))
              expect(Math.abs(rect(element).top - rect(bar).top - box), `${what}: box of ${element.textContent}`).toBeLessThan(0.6);
          }
          // What leaves is cut at the edge of the tabs, not before it.
          if (name.startsWith("centred page"))
            for (const key of [from, to].filter((one) => !tab(one).matches("[data-selected]") && $(`#stage [data-panel=${one}]`))) {
              const edge = Math.min(rect(bar.parentElement!).bottom, rect(panel(key)).top + { one: 48, three: 210 }[key]);
              expect(Math.abs(rect(panel(key)).bottom - edge), `${what}: edge of ${key}`).toBeLessThan(0.6);
            }
          // Copies of the labels lie on the labels, on whole pixels.
          for (const copy of $$("[data-selection-mark] [data-selected]")) {
            const real = ["one", "two", "three"].map(tab).find((item) => copy.textContent!.trim() === item.textContent!.trim())!;
            expect(Math.abs(top(copy) - top(real)), `${what}: copy of ${copy.textContent}`).toBeLessThan(1);
          }
          for (const key of ["one", "two", "three"]) {
            const { left, right, top: high, bottom } = rect(tab(key));
            expect(tab(key).contains(document.elementFromPoint((left + right) / 2, (high + bottom) / 2)), `${what}: a press on ${key}`).toBe(true);
          }
        };
        check("at rest");
        let y = rect(bar).top;
        if (isTurned) {
          // For real: a value is read by the clock. The page is busy, so the clock is ahead of the picture.
          tab(to).click();
          await wait(60);
          for (const end = performance.now() + 30; performance.now() < end;);
          y = rect(bar).top;
          tab(from).click();
          await begin();
          // It goes on, by what these 30 ms and one picture are worth.
          expect(Math.abs(rect(bar).top - y), "turned: bar").toBeLessThan(38);
        } else {
          tab(to).click();
          await begin();
          expect(Math.abs(rect(bar).top - y), "first moment: bar").toBeLessThan(0.6);
        }
        for (const ms of [0, 20, 80, 160]) {
          at(ms);
          check(`${isTurned ? "turned, " : ""}${ms} ms`);
        }
        await rested();
        check("at the end");
      });
});

describe("what follows a panel whose height changes for real", () => {
  const CARD = "#stage { background: rgb(250, 250, 250); border: 1px solid rgb(200, 200, 200); padding: 8px; }";
  const LOOKS: Record<string, string> = {
    "in a card": CARD,
    "content with a margin at its end": `${CARD} #stage [data-panel] > div { margin-bottom: 18px; }`,
    "panel that is never low": `${CARD} #stage [data-panel=three] { min-height: 230px; }`,
    "tabs in a column that shares its room out": `${CARD} #stage > div { display: flex; flex-direction: column; } #stage [data-panel] { flex: 1 1 0%; }`,
  };
  for (const [name, css] of Object.entries(LOOKS))
    for (const [from, to] of [
      ["one", "three"],
      ["three", "one"],
    ] as const)
      it(`${name}: ${from} to ${to}`, async () => {
        sheet.textContent += css;
        await mount({ defaultSelectedKey: from, heights: { one: 48, two: 150, three: 210 } });
        const below = $("#below");
        const start = rect(below).top;
        tab(to).click();
        await begin();
        expect(Math.abs(rect(below).top - start), "first moment").toBeLessThan(0.6);
        let last = start;
        const sign = to === "three" ? 1 : -1;
        for (const ms of [0, 30, 60, 90, 120, 160, 5000]) {
          at(ms);
          const now = rect(below);
          expect((now.top - last) * sign, `${ms} ms: one way only`).toBeGreaterThan(-0.6);
          last = now.top;
          // Nothing of a panel lies over what follows.
          expect(document.elementFromPoint(now.left + 20, now.top + now.height / 2), `${ms} ms: a press below`).toBe(below);
        }
        await rested();
        expect(Math.abs(rect(below).top - last), "the last moment is the end").toBeLessThan(0.6);
        expect(Math.abs(last - start), "it moved").toBeGreaterThan(60);
      });

  for (const [name, css] of [
    ["in a card", CARD],
    ["on the page", ""],
  ] as const)
    it(`panels that stay in the document, turned round twice, are as before: ${name}`, async () => {
      sheet.textContent += `${css} #stage [data-panel] { margin: 5px 0 7px; } #stage [hidden] { display: none; }`;
      await mount({ force: true, heights: { one: 48, two: 150, three: 210 } });
      const start = rect($("#below")).top;
      for (const key of ["three", "one", "three", "one"]) {
        tab(key).click();
        await wait(70);
      }
      await until(() => !overlay() && !document.getAnimations().length);
      await until(() => !leftovers().length, 1000).catch(() => undefined);
      expect(rect($("#below")).top).toBeCloseTo(start, 0);
      for (const key of ["one", "two", "three"]) expect(panel(key).getAttribute("style") ?? "", key).not.toMatch(/margin|height|transform|position/);
    });

  it("tabs in tabs: the inner ones change, the outer ones stand still and make room", async () => {
    sheet.textContent += CARD;
    await mount({
      inner: (key) =>
        key === "one" ? (
          <Tabs motion={(tabs) => attachTabsMotion(tabs, options)}>
            <TabList aria-label="Inner">
              <Tab id="a" data-inner="a">
                a<SelectionIndicator />
              </Tab>
              <Tab id="b" data-inner="b">
                b<SelectionIndicator />
              </Tab>
            </TabList>
            <TabPanel id="a" data-inside="a">
              <div style={{ height: "40px" }}>inside a</div>
            </TabPanel>
            <TabPanel id="b" data-inside="b">
              <div style={{ height: "160px" }}>inside b</div>
            </TabPanel>
          </Tabs>
        ) : (
          <div style={{ height: "60px" }}>content {key}</div>
        ),
    });
    const [bar, innerBar] = $$("#stage [role=tablist]") as [HTMLElement, HTMLElement];
    const [was, inner, below] = [rect(bar).top, rect(innerBar).top, rect($("#below")).top];
    $("[data-inner=b]").click();
    await begin();
    let last = below;
    for (const ms of [0, 40, 80, 140]) {
      at(ms);
      expect([rect(bar).top, rect(innerBar).top], `${ms} ms`).toEqual([was, inner]);
      expect(bar.querySelector("[data-selection-mark]"), "the outer mark rests").toBeNull();
      const now = rect($("#below")).top;
      expect(now).toBeGreaterThan(last - 0.6);
      last = now;
      expect(rect($("[data-inside=b]").firstElementChild!).top).toBeCloseTo(rect(innerBar).bottom, 0);
    }
    play();
    await until(() => !overlay() && !document.getAnimations().length);
    expect(rect($("#below")).top).toBeCloseTo(below + 120, 0);
    tab("two").click();
    await rested();
    expect($$("[data-inner]")).toHaveLength(0);
  });

  it("content takes a press while its panel grows with transforms", async () => {
    await mount({
      defaultSelectedKey: "one",
      heights: { one: 48, two: 150, three: 210 },
      inner: (key) => <button style={{ height: `${key === "one" ? 48 : 150}px` }}>in {key}</button>,
    });
    tab("two").click();
    await begin();
    at(100);
    const button = panel("two").querySelector("button")!;
    const { left, top } = rect(button);
    expect(document.elementFromPoint(left + 10, top + 10)).toBe(button);
    await rested();
  });
});

describe("a finger on the content", () => {
  it("moves it one to one, with the next one beside it and the mark on its share of the way", async () => {
    await mount();
    const from = rect(tab("one")).left;
    const lift = await finger(panel("one"), -156);
    const way = rect(panel("one")).left - rect($("#stage")).left;
    // 26 px go to the first step, which starts the drag.
    expect(way).toBeCloseTo(-130, 0);
    expect(rect(panel("two")).left - rect(panel("one")).left).toBeCloseTo(300, 0);
    expect(panel("two").inert).toBe(true);
    expect((mark().left - from) / (rect(tab("two")).left - from)).toBeCloseTo(130 / 300, 1);
    expect(tab("one").getAttribute("aria-selected")).toBe("true");
    lift();
    await settle();
    expect(tab("two").getAttribute("aria-selected")).toBe("true");
    expect(rect(panel("two")).left - rect($("#stage")).left).toBeGreaterThan(100);
    await rested();
  });

  it("keeps a real finger that comes in at a slant: the page does not scroll", async () => {
    sheet.textContent += "#stage { margin-bottom: 3000px; } #stage [data-panel] { touch-action: pan-y pinch-zoom; }";
    await mount({ heights: { one: 200, two: 200 } });
    let cancels = 0;
    const count = () => cancels++;
    addEventListener("pointercancel", count, true);
    const { left, top } = rect(panel("one"));
    const [x, y] = [left + 250, top + 150];
    await hand("finger", "down", x, y);
    for (let i = 1; i <= 10; i++) await hand("finger", "move", x - i * 20, y - i * 9);
    const way = left - rect(panel("one")).left;
    await hand("finger", "up");
    await settle();
    removeEventListener("pointercancel", count, true);
    expect(cancels).toBe(0);
    expect(scrollY).toBe(0);
    // All of it but the first step, which starts the drag.
    expect(way).toBeCloseTo(180, 0);
    expect(tab("two").getAttribute("aria-selected")).toBe("true");
    await rested();
  });

  it("goes back after a short slow pull", async () => {
    await mount();
    (await finger(panel("one"), -60, { steps: 20, hold: 120 }))();
    await rested();
    expect(tab("one").getAttribute("aria-selected")).toBe("true");
  });

  it("resists at the end and shows nothing there", async () => {
    await mount();
    const lift = await finger(panel("one"), 120);
    expect(rect(panel("one")).left - rect($("#stage")).left).toBeCloseTo(30, 0);
    expect($$("#stage [data-panel]")).toHaveLength(1);
    lift();
    await rested();
  });

  it("another flick while it slides goes one further", async () => {
    await mount();
    (await finger(panel("one"), -150))();
    await wait(40);
    (await finger(panel("two"), -150))();
    await settle();
    expect(tab("three").getAttribute("aria-selected")).toBe("true");
    await rested();
  });

  it("leaves the page its scroll, a slider and a disabled tab alone", async () => {
    await mount({
      keys: signal(["one", "off", "two"]),
      inner: (key) => (
        <div style={{ height: "60px" }}>
          <i role="slider" style={{ display: "block", height: "20px" }} />
          {key}
        </div>
      ),
    });
    (await finger(panel("one"), -20, { dy: 150 }))();
    (await finger($("[role=slider]"), -150))();
    await settle();
    expect(tab("one").getAttribute("aria-selected")).toBe("true");
    (await finger(panel("one").firstElementChild as HTMLElement, -150))();
    await settle();
    expect(tab("two").getAttribute("aria-selected")).toBe("true");
    await rested();
  });

  it("an app that keeps its tab gets it back", async () => {
    await mount({ selectedKey: "one" });
    (await finger(panel("one"), -200))();
    await rested();
    expect(tab("one").getAttribute("aria-selected")).toBe("true");
    expect(panel("one")).not.toBeNull();
  });
});

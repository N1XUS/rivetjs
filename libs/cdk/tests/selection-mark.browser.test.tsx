// The gliding mark of a ToggleButtonGroup (`@rivetjs/cdk/selection-mark`), with real pointer events.
import { afterEach, beforeEach, expect, it } from "vitest";
import { cdp } from "vitest/browser";
import { signal, type Signal } from "@rivetjs/reactivity";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import type { Key } from "../collections/types.ts";
import { SelectionIndicator } from "../selection-indicator/index.tsx";
import { attachGroupMotion, type GroupMotionOptions } from "../selection-mark/index.ts";
import { ToggleButton } from "../toggle-button/index.tsx";
import { ToggleButtonGroup } from "../toggle-button-group/index.tsx";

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
const list = () => document.querySelector<HTMLElement>("[role=radiogroup]")!;
const item = (name: string) => document.querySelector<HTMLElement>(`[role=radio][data-name="${name}"]`)!;
const overlay = () => list().querySelector<HTMLElement>("[data-selection-mark]:last-of-type");
const rect = (element: Element) => element.getBoundingClientRect();
const mark = () => {
  const front = [...list().querySelectorAll("[data-selection-mark]")].find((element) => element.textContent)!.firstElementChild!;
  return { left: rect(front.firstElementChild!).left, right: rect(front).right };
};
const at = (ms: number) => {
  for (const animation of document.getAnimations()) {
    animation.pause();
    animation.currentTime = ms;
  }
};
/** Right after a choice: everything still looks as before it. */
const begin = async () => {
  await settle();
  at(0);
};
const rested = async () => {
  for (const animation of document.getAnimations()) if (animation.playState === "paused") animation.play();
  await until(() => !overlay());
  // `usePress` leaves its `touch-action` on what was pressed.
  const isLeft = (element: HTMLElement) => element.hasAttribute("style") && !/^touch-action: [\w -]+;$/.test(element.style.cssText);
  expect([list(), ...list().querySelectorAll<HTMLElement>("*")].filter(isLeft).map((element) => element.outerHTML)).toEqual([]);
};

const CSS_TEXT = `
#stage { width: 400px; font: 14px/20px sans-serif; text-align: center; }
#stage [role=radiogroup] { position: relative; isolation: isolate; display: inline-flex; padding: 4px; background: rgb(230, 230, 230); border-radius: 20px; }
#stage [role=radiogroup][data-orientation=vertical] { flex-direction: column; }
#stage button { position: relative; flex: none; height: 32px; padding: 0 14px; border: 0; background: none; font: inherit; color: rgb(120, 120, 120); touch-action: auto !important; }
#stage button[data-selected] { color: rgb(0, 0, 0); }
#stage .rv-SelectionIndicator { position: absolute; inset: 0; z-index: -1; background: rgba(255, 255, 255, 0.5); border-radius: 16px; transition: none; }
`;

let sheet: HTMLStyleElement;
let options: { -readonly [K in keyof GroupMotionOptions]: GroupMotionOptions[K] };
beforeEach(() => {
  sheet = document.head.appendChild(document.createElement("style"));
  sheet.textContent = CSS_TEXT;
  options = {};
});
afterEach(() => {
  cleanup();
  sheet.remove();
});

interface Session {
  send(method: string, params: Record<string, unknown>): Promise<unknown>;
}
/** A real finger, through the browser: the same events, targets and captures as on a phone. */
async function finger(type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0): Promise<void> {
  const box = window.frameElement?.getBoundingClientRect() ?? { left: 0, top: 0, width: innerWidth };
  const scale = box.width / innerWidth;
  const touchPoints = type === "touchEnd" ? [] : [{ x: box.left + x * scale, y: box.top + y * scale }];
  await (cdp() as unknown as Session).send("Input.dispatchTouchEvent", { type, touchPoints });
  await wait(20);
}

const NAMES = ["day", "week", "month"];
async function mount({
  grows,
  ...props
}: { grows?: boolean; orientation?: "vertical"; selectedKey?: Key | Signal<Key | null>; onSelectionChange?: (keys: Set<Key>) => void } = {}) {
  render(() => (
    <div id="stage">
      <ToggleButtonGroup
        aria-label="Range"
        defaultSelectedKey="day"
        disallowEmptySelection
        motion={(group) => attachGroupMotion(group, options)}
        {...(props as object)}
      >
        {NAMES.map((name) => (
          <ToggleButton id={name} data-name={name}>
            {({ isSelected }) => (
              <>
                <SelectionIndicator />
                <span>{() => (!grows ? name : isSelected() ? `* ${name} with words` : "*")}</span>
              </>
            )}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </div>
  ));
  await settle();
}

it("glides, covers the words with a solid copy, leaves nothing", async () => {
  await mount();
  const start = rect(item("day"));
  item("month").click();
  await begin();
  expect(mark().left).toBeCloseTo(start.left, 0);
  expect(mark().right).toBeCloseTo(start.right, 0);
  // The mark lets the track through: the words under it must not come through with it.
  const paint = getComputedStyle(overlay()!.firstElementChild!.firstElementChild!);
  expect(paint.backgroundColor).toBe("rgb(230, 230, 230)");
  expect(paint.backgroundImage).toContain("rgba(255, 255, 255, 0.5)");
  at(90);
  expect(mark().left).toBeGreaterThan(start.left + 10);
  expect(mark().right).toBeLessThan(rect(item("month")).right);
  await rested();
  expect(item("month").querySelector(".rv-SelectionIndicator")).not.toBeNull();
});

it("a label that shows up: items, mark and track are one movement", async () => {
  await mount({ grows: true });
  const [track, day, week, month] = [list(), item("day"), item("week"), item("month")].map(rect) as [DOMRect, DOMRect, DOMRect, DOMRect];
  item("week").click();
  await begin();
  // Nothing has jumped, although the layout is the new one already.
  const text = (name: string) => rect(item(name).querySelector("span")!).left;
  expect(rect(item("month")).left).toBeCloseTo(month.left, 0);
  expect(text("week") - week.left).toBeCloseTo(14, 0);
  // The track is the layer without words.
  const painted = [...list().querySelectorAll("[data-selection-mark]")].find((element) => !element.textContent)?.firstElementChild;
  if (Math.abs(rect(list()).width - track.width) > 0.5) expect(rect(painted!).right).toBeCloseTo(track.right, 0);
  expect(mark().left).toBeCloseTo(day.left, 0);
  const seen: number[] = [];
  for (let ms = 0; ms <= 240; ms += 20) {
    at(ms);
    seen.push(rect(item("month")).left);
  }
  const steps = seen.slice(1).map((left, i) => Math.sign(left - seen[i]!));
  expect(new Set(steps.filter(Boolean)).size).toBeLessThanOrEqual(1);
  await rested();
});

it("is pulled along the items; a press stays a press", async () => {
  const seen: Key[][] = [];
  await mount({ onSelectionChange: (keys) => seen.push([...keys]) });
  const box = rect(item("day"));
  const [x, y] = [box.left + box.width / 2, box.top + 16];
  await finger("touchStart", x, y);
  await finger("touchEnd");
  await wait(120);
  expect(overlay()).toBeNull();
  // The chosen one again, as without motion.
  expect(seen.splice(0)).toEqual([["day"]]);
  await finger("touchStart", x, y);
  const way = rect(item("week")).left + 20 - x;
  // At a slant, as a thumb goes.
  for (let i = 1; i <= 5; i++) await finger("touchMove", x + (way * i) / 5, y + i * 3);
  expect(overlay()).not.toBeNull();
  expect(seen).toEqual([]);
  await finger("touchEnd");
  await settle();
  expect(seen).toEqual([["week"]]);
  await rested();
  expect(item("week").getAttribute("aria-checked")).toBe("true");
});

it("follows a signal of the app, up and down too; isDisabled jumps", async () => {
  const key = signal<Key | null>("day");
  await mount({ selectedKey: key, orientation: "vertical" });
  const top = rect(item("day")).top;
  key.set("month");
  await begin();
  const front = overlay()!.firstElementChild!;
  expect(rect(front.firstElementChild!).top).toBeCloseTo(top, 0);
  await rested();
  options.isDisabled = true;
  key.set("day");
  await settle();
  expect(overlay()).toBeNull();
});

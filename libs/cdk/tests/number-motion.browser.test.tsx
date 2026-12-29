// The motion of a number field under a real finger and mouse (Chromium's own input): a held button counts on, faster and faster, with
// the number above the finger; a step rolls the digits, typing does not; a step without room nudges; the label can be pulled.
// Every finger path that has to hold the page is slanted, on a page that scrolls.
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cdp } from "vitest/browser";
import { signal } from "@rivetjs/reactivity";
import { cleanup, render } from "@rivetjs/runtime/testing";
import { Button } from "../button/index.tsx";
import { Group } from "../group/index.tsx";
import { I18nProvider } from "../i18n/i18n-provider.tsx";
import { Input } from "../input/index.tsx";
import { Label } from "../label/index.tsx";
import {
  heldStep,
  holdNumber,
  NumberField,
  nudgeInput,
  pullNumber,
  rollInput,
  settleInput,
  type NumberFieldMotion,
  type NumberFieldProps,
} from "../number-field/index.tsx";
import { parkMouse } from "./park-mouse.ts";

afterAll(parkMouse);

const MOTION: NumberFieldMotion = {
  hold: (press, button, number) => holdNumber(press, button, { ...number, turn: (n) => number.step(heldStep(n)) }),
  roll: rollInput,
  settle: settleInput,
  refuse: nudgeInput,
  pull: pullNumber,
};

const frames = (n = 2) =>
  new Promise<void>((resolve) => {
    const step = () => (n-- ? requestAnimationFrame(step) : resolve());
    step();
  });
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface Session {
  send(method: string, params: Record<string, unknown>): Promise<unknown>;
}
const send = async (method: string, x: number, y: number, params: Record<string, unknown>) => {
  const box = window.frameElement?.getBoundingClientRect() ?? { left: 0, top: 0, width: innerWidth };
  const scale = box.width / innerWidth;
  const at = { x: box.left + x * scale, y: box.top + y * scale };
  await (cdp() as unknown as Session).send(method, method.endsWith("TouchEvent") ? { ...params, touchPoints: params.isUp ? [] : [at] } : { ...params, ...at });
  await frames();
};
const finger = {
  down: (x: number, y: number) => send("Input.dispatchTouchEvent", x, y, { type: "touchStart" }),
  move: (x: number, y: number) => send("Input.dispatchTouchEvent", x, y, { type: "touchMove" }),
  up: () => send("Input.dispatchTouchEvent", 0, 0, { type: "touchEnd", isUp: true }),
};
const mouse = {
  down: (x: number, y: number) => send("Input.dispatchMouseEvent", x, y, { type: "mousePressed", button: "left", buttons: 1, clickCount: 1 }),
  move: (x: number, y: number) => send("Input.dispatchMouseEvent", x, y, { type: "mouseMoved", button: "left", buttons: 1 }),
  up: (x: number, y: number) => send("Input.dispatchMouseEvent", x, y, { type: "mouseReleased", button: "left", buttons: 0, clickCount: 1 }),
};

const middle = (element: Element): [number, number] => {
  const at = element.getBoundingClientRect();
  return [at.left + at.width / 2, at.top + at.height / 2];
};
const lifted = () => document.querySelector<HTMLElement>(".rv-NumberLift");
const isRolling = (root: ParentNode) => root.querySelector("[data-text-stage]") !== null;

function show(props: Partial<NumberFieldProps> = {}, locale = "en-US") {
  const { container } = render(() => (
    <I18nProvider locale={locale}>
      <div style={{ position: "relative", width: "1500px", height: "3000px" }}>
        <NumberField defaultValue={5} motion={MOTION} style={{ position: "absolute", left: "60px", top: "200px", width: "220px" }} {...props}>
          <Label style={{ display: "inline-block" }}>Width</Label>
          <Group style={{ position: "relative", display: "flex" }}>
            <Button slot="decrement" style={{ width: "40px", height: "40px" }}>
              -
            </Button>
            <Input style={{ width: "100px" }} />
            <Button slot="increment" style={{ width: "40px", height: "40px" }}>
              +
            </Button>
          </Group>
        </NumberField>
      </div>
    </I18nProvider>
  ));
  const root = container as HTMLElement;
  const [minus, plus] = root.querySelectorAll("button") as unknown as [HTMLButtonElement, HTMLButtonElement];
  return { root, minus, plus, input: root.querySelector("input")!, label: root.querySelector("label")! };
}

beforeEach(() => {
  document.body.style.margin = "0";
  scrollTo(0, 0);
});
afterEach(async () => {
  await finger.up().catch(() => {});
  await mouse.up(1, 1);
  cleanup();
  scrollTo(0, 0);
  await wait(200);
  lifted()?.parentElement?.remove();
});

describe("a held button", () => {
  it("steps once for a tap of a finger, when it lifts", async () => {
    const onChange = vi.fn();
    const { plus, input } = show({ onChange });
    const [x, y] = middle(plus);
    await finger.down(x, y);
    expect(input.value).toBe("5");
    await finger.up();
    await wait(120);
    expect(input.value).toBe("6");
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(lifted()).toBeNull();
  });

  it("counts on under a finger, with the number above it, and adds nothing when it lifts", async () => {
    const { plus, input } = show();
    const [x, y] = middle(plus);
    await finger.down(x, y);
    await wait(150);
    expect(input.value).toBe("5");
    await wait(650);
    const seen = Number(input.value);
    expect(seen).toBeGreaterThan(8);
    const number = lifted()!;
    expect(number).toHaveTextContent(input.value);
    expect(number.closest("[aria-hidden=true]")).not.toBeNull();
    expect(number.getBoundingClientRect().bottom).toBeLessThan(plus.getBoundingClientRect().top);
    await finger.up();
    const last = input.value;
    await wait(400);
    expect(input.value).toBe(last);
    expect(lifted()).toBeNull();
  });

  it("keeps the page still once it counts, however the finger drifts", async () => {
    const { plus, input } = show();
    const [x, y] = middle(plus);
    await finger.down(x, y);
    await wait(450);
    const seen = Number(input.value);
    for (let i = 1; i <= 10; i++) await finger.move(x - i * 4, y - i * 12);
    expect(scrollY).toBe(0);
    expect(Number(input.value)).toBeGreaterThan(seen + 1);
  });

  it("is a scroll when the finger moves on before it counts", async () => {
    const { plus, input } = show();
    const [x, y] = middle(plus);
    await finger.down(x, y);
    for (let i = 1; i <= 10; i++) await finger.move(x + i, y - i * 12);
    expect(scrollY).toBeGreaterThan(60);
    await wait(500);
    expect(input.value).toBe("5");
  });

  it("steps at once for a mouse and counts without a number above it", async () => {
    const { plus, input } = show();
    const [x, y] = middle(plus);
    await mouse.down(x, y);
    expect(input.value).toBe("6");
    await wait(700);
    expect(Number(input.value)).toBeGreaterThan(8);
    expect(lifted()).toBeNull();
    await mouse.up(x, y);
    const last = input.value;
    await wait(300);
    expect(input.value).toBe(last);
  });

  it("goes faster and takes longer steps in a long range, and stops exactly at its end", async () => {
    const seen: number[] = [];
    const { plus, input } = show({ defaultValue: 0, maxValue: 57, onChange: (value) => seen.push(value) });
    const [x, y] = middle(plus);
    await finger.down(x, y);
    await wait(2400);
    expect(input.value).toBe("57");
    expect(seen.slice(0, 11)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(seen.slice(11, 13)).toEqual([16, 21]);
    expect(lifted()).toHaveTextContent("57");
  });

  it.each<[string, (page: ReturnType<typeof show>, isDisabled: { set(value: boolean): void }) => void]>([
    ["the field is disabled", (_, isDisabled) => isDisabled.set(true)],
    ["the page scrolls", () => scrollTo(0, 40)],
    ["the window loses the focus", () => window.dispatchEvent(new Event("blur"))],
    ["the button leaves the page", ({ plus }) => plus.remove()],
  ])("ends when %s", async (_, act) => {
    const isDisabled = signal(false);
    const onChange = vi.fn();
    const page = show({ onChange, isDisabled });
    const [x, y] = middle(page.plus);
    await finger.down(x, y);
    await wait(600);
    act(page, isDisabled);
    await wait(150);
    const { length } = onChange.mock.calls;
    expect(length).toBeGreaterThan(1);
    await wait(400);
    expect(onChange.mock.calls.length).toBe(length);
    expect(lifted()).toBeNull();
  });

  it("keeps the number inside the screen", async () => {
    const { plus } = show({ style: { position: "absolute", left: "-150px", top: "4px", width: "220px" }, defaultValue: 100000 });
    const at = plus.getBoundingClientRect();
    await finger.down(Math.max(4, at.right - 6), at.top + 20);
    await wait(700);
    const number = lifted()!.getBoundingClientRect();
    expect(number.left).toBeGreaterThanOrEqual(7.5);
    expect(number.top).toBeGreaterThanOrEqual(7.5);
  });
});

describe("the digits", () => {
  it("roll on a step: the input keeps its text, its caret and its focus", async () => {
    const { root, input } = show({ defaultValue: 999 });
    await frames();
    input.focus();
    input.setSelectionRange(1, 1);
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }));
    await frames(1);
    expect(input.value).toBe("1,000");
    expect(isRolling(root)).toBe(true);
    expect(document.activeElement).toBe(input);
    expect(root.querySelector("[data-text-stage]")!.closest("[aria-hidden=true]")).not.toBeNull();
    await wait(900);
    expect(isRolling(root)).toBe(false);
    expect(input.style.getPropertyValue("-webkit-text-fill-color")).toBe("");
    expect(input.nextElementSibling?.localName).toBe("button");
  });

  it("roll for a number from outside, not for typing and what typing leaves behind", async () => {
    const value = signal<number | null>(5);
    const { root, input } = show({ value });
    await frames();
    value.set(8);
    await frames(1);
    expect(isRolling(root)).toBe(true);
    await wait(900);
    input.focus();
    input.select();
    document.execCommand("insertText", false, "1234");
    await frames(1);
    expect(input.value).toBe("1234");
    expect(isRolling(root)).toBe(false);
    input.blur();
    await frames(1);
    expect(input.value).toBe("1,234");
    expect(isRolling(root)).toBe(false);
    expect(value()).toBe(1234);
  });

  it("go away at once when somebody types while they roll", async () => {
    const { root, plus, input } = show();
    const [x, y] = middle(plus);
    await mouse.down(x, y);
    await mouse.up(x, y);
    expect(isRolling(root)).toBe(true);
    input.select();
    document.execCommand("insertText", false, "7");
    await frames(1);
    expect(isRolling(root)).toBe(false);
    expect(input.value).toBe("7");
  });

  it.each([
    ["de-DE", { style: "currency", currency: "EUR" }, 1234.5, "1.235,00\u00a0€"],
    ["ar-EG", {}, 41, "٤٢"],
    ["en-US", { style: "percent" }, 0.41, "42%"],
    ["en-US", { style: "unit", unit: "inch", unitDisplay: "long" }, -3, "-2 inches"],
  ] as [string, Intl.NumberFormatOptions, number, string][])("keep the format of %s %o", async (locale, formatOptions, start, end) => {
    const { root, input } = show({ defaultValue: start, formatOptions }, locale);
    input.focus();
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }));
    await wait(1000);
    expect(input.value).toBe(end);
    expect(isRolling(root)).toBe(false);
  });

  it("rest while a button counts: totals follow without rolling", async () => {
    const { root, plus } = show();
    const [x, y] = middle(plus);
    await finger.down(x, y);
    await wait(600);
    expect(isRolling(root)).toBe(false);
  });
});

describe("a step without room", () => {
  it("nudges the number, by key and by a press on the pale button", async () => {
    const { root, plus, input } = show({ maxValue: 5 });
    const moves = () => root.getAnimations({ subtree: true }).filter((animation) => !(animation instanceof CSSTransition)).length;
    input.focus();
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }));
    expect(moves()).toBe(1);
    await wait(260);
    expect(moves()).toBe(0);
    plus.style.pointerEvents = "none";
    const [x, y] = middle(plus);
    await mouse.down(x, y);
    expect(moves()).toBe(1);
    expect(input.value).toBe("5");
  });
});

describe("a pulled label", () => {
  it("changes the number one step for three pixels, the page stays when the finger slants", async () => {
    const { label, input } = show({ minValue: 0 });
    const [x, y] = middle(label);
    await finger.down(x, y);
    for (let i = 1; i <= 10; i++) await finger.move(x + i * 6, y + i * 3);
    expect(input.value).toBe("25");
    expect(label).toHaveAttribute("data-pulling");
    for (let i = 1; i <= 10; i++) await finger.move(x + 60 - i * 12, y + 30 + i * 8);
    expect(input.value).toBe("0");
    expect(scrollY).toBe(0);
    await finger.up();
    expect(label).not.toHaveAttribute("data-pulling");
  });

  it("scrolls the page from the label", async () => {
    const { label, input } = show();
    const [x, y] = middle(label);
    await finger.down(x, y);
    for (let i = 1; i <= 10; i++) await finger.move(x + i, y - i * 12);
    expect(scrollY).toBeGreaterThan(60);
    expect(input.value).toBe("5");
  });

  it("focuses the field on a click but not after a pull", async () => {
    const { label, input } = show();
    const [x, y] = middle(label);
    await mouse.down(x, y);
    await mouse.move(x + 9, y);
    await mouse.up(x + 9, y);
    expect(input.value).toBe("8");
    expect(document.activeElement).not.toBe(input);
    await wait(420);
    await mouse.down(x, y);
    await mouse.up(x, y);
    expect(document.activeElement).toBe(input);
  });
});

describe("words for a value", () => {
  it("are announced and describe the input, which keeps its number", async () => {
    const value = signal<number | null>(1);
    const { input } = show({ value, minValue: 0, valueLabel: (at) => (at === 0 ? "Off" : undefined) });
    await frames();
    expect(input).not.toHaveAttribute("aria-describedby");
    value.set(0);
    await frames();
    expect(input.value).toBe("0");
    expect(input).toHaveAttribute("aria-describedby");
  });
});

// A chosen value that changes inside its field (`@rivetjs/cdk/value-motion`), alone and in a Select whose list comes out of the field.
import { afterEach, describe, expect, it, vi } from "vitest";
import { signal } from "@rivetjs/reactivity";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { Button } from "../button/index.tsx";
import { ListBox, ListBoxItem } from "../listbox/index.tsx";
import { attachPanelMotion } from "../panel-motion/index.ts";
import { Popover } from "../popover/index.tsx";
import { attachRowMark } from "../row-mark/index.ts";
import { Select, SelectValue, type SelectPartsProps } from "../select/index.tsx";
import { attachValueMotion } from "../value-motion/index.ts";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (condition: () => unknown) => {
  const end = performance.now() + 3000;
  while (!condition()) {
    if (performance.now() > end) throw new Error(`not in time: ${condition}`);
    await wait(5);
  }
};
const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const running = (element: Element) => element.getAnimations({ subtree: true }).filter((animation) => !(animation instanceof CSSTransition));

let motion: { destroy(): void } | undefined;
afterEach(async () => {
  motion?.destroy();
  motion = undefined;
  cleanup();
  await flush();
  document.body.replaceChildren();
});

const field = (html: string, css = ""): HTMLElement => {
  document.body.innerHTML = `<style>${css}</style><button style="display:inline-flex;gap:8px;padding:8px 12px"><span id="v">${html}</span><i>x</i></button>`;
  motion = attachValueMotion($("#v"));
  return $("#v");
};
/** Another value, as a framework writes it: new nodes. */
const write = async (element: HTMLElement, html: string) => {
  const old = [...element.childNodes].filter((node) => !(node instanceof HTMLElement && node.dataset.textStage !== undefined));
  const box = document.createElement("template");
  box.innerHTML = html;
  element.prepend(box.content);
  for (const node of old) node.remove();
  await Promise.resolve();
};
const ends = async (element: HTMLElement) => {
  for (const animation of [...running(element.parentElement!)]) animation.finish();
  await until(() => running(element.parentElement!).length === 0);
  await wait(20);
};

describe("a value", () => {
  it("holds the new text at once, plays the change above it, and leaves plain text", async () => {
    const value = field("Florida");
    await write(value, "California");
    expect(value.firstChild!.nodeValue).toBe("California");
    expect(value.querySelector("[data-text-stage]")!.getAttribute("aria-hidden")).toBe("true");
    expect(running(value).length).toBeGreaterThan(0);
    // Safari would not begin them while script is busy.
    for (const { effect } of running(value)) if (effect!.getTiming().duration !== 0) expect((effect as KeyframeEffect).getTiming().delay).toBe(0);
    await ends(value);
    expect(value.innerHTML).toBe("California");
    expect(value.getAttribute("style")).toBeNull();
  });

  it("keeps digits and first letters that did not change in their place", async () => {
    const value = field("Table 12");
    const moved = () =>
      [...value.querySelectorAll<HTMLElement>("[data-text-stage] span span")].filter((unit) => unit.getAnimations().length).map((unit) => unit.textContent);
    await write(value, "Table 15");
    expect(moved()).toEqual(["2", "5"]);
    await ends(value);
    await write(value, "Tables");
    expect(moved().join("")).toBe(" 15s");
  });

  it("turns to a third value halfway", async () => {
    const value = field("Florida");
    await write(value, "Texas");
    await wait(60);
    await write(value, "Ohio");
    expect(value.firstChild!.nodeValue).toBe("Ohio");
    await ends(value);
    expect(value.innerHTML).toBe("Ohio");
  });

  it("moves a list of values that other elements hold, and gives them back untouched", async () => {
    const item = (text: string) => `<span data-slot="value-item">${text}</span>`;
    const value = field(item("Milk"));
    const next = `${item("Milk")} and ${item("Bread")}`;
    await write(value, next);
    const moved = [...value.querySelectorAll<HTMLElement>("[data-text-stage] span")].filter((unit) => !unit.childElementCount && unit.getAnimations().length);
    expect(moved.map((unit) => unit.textContent).join("")).toBe(" and Bread");
    await write(value, `${item("Milk")}, ${item("Bread")}, and ${item("Tea")}`);
    await ends(value);
    expect(value.textContent).toBe("Milk, Bread, and Tea");
    expect(value.querySelector("[data-text-stage]")).toBeNull();
    expect(value.getAttribute("style")).toBeNull();
  });

  it("moves a value with a picture as a whole; the old one is gone from the page after it", async () => {
    const value = field(`<svg id="a" width="16" height="16"></svg> Ana`);
    const button = value.parentElement!;
    await write(value, `<svg id="b" width="16" height="16"></svg> Ben`);
    const copy = value.nextElementSibling as HTMLElement;
    expect(copy.textContent).toBe(" Ana");
    expect(copy.getAttribute("aria-hidden")).toBe("true");
    expect(copy.querySelector("[id]") ?? copy.id).toBe("");
    const [a, b] = [copy.getBoundingClientRect(), value.getBoundingClientRect()];
    // The old one is still where it was, the new one comes from below it.
    expect(a.left).toBeCloseTo(b.left, 0);
    expect(b.top).toBeGreaterThan(a.top + 4);
    expect(getComputedStyle(value).opacity).toBe("0");
    await ends(value);
    expect(button.children).toHaveLength(2);
    expect(getComputedStyle(value).opacity).toBe("1");
  });

  it("leaves things to press where they are when one more comes", async () => {
    const tag = (text: string) => `<b>${text} <i tabindex="0">x</i></b>`;
    const value = field(tag("Milk"));
    await write(value, tag("Milk") + tag("Tea"));
    expect(running(value.parentElement!)).toHaveLength(0);
    expect(value.parentElement!.children).toHaveLength(2);
  });

  it("does nothing for the same value, and nothing at all when less motion is wanted", async () => {
    const value = field("Florida");
    await write(value, "Florida");
    expect(running(value)).toHaveLength(0);
    const own = window.matchMedia;
    const spy = vi
      .spyOn(window, "matchMedia")
      .mockImplementation((query) => (query.includes("reduce") ? ({ matches: true } as MediaQueryList) : own.call(window, query)));
    await write(value, "Texas");
    expect(running(value)).toHaveLength(0);
    expect(value.innerHTML).toBe("Texas");
    await write(value, `<svg width="16" height="16"></svg> Ana`);
    await write(value, `<svg width="16" height="16"></svg> Ben`);
    expect(running(value.parentElement!)).toHaveLength(0);
    spy.mockRestore();
  });
});

const STYLES: Record<string, string> = {
  plain: "",
  Georgia: "* { font-family: Georgia, serif }",
  "24 bold": "* { font-size: 24px; font-weight: 700 }",
  "wide letters": "* { letter-spacing: 0.2em; line-height: 2 }",
  "large padding": "button { padding: 30px 9px 14px !important }",
  "to the left": ":root { direction: rtl }",
  zoomed: ":root { zoom: 1.25 }",
  "at the end": "#v { flex: 1; text-align: end } button { width: 300px }",
  narrow: "button { width: 90px } #v { flex: 1; min-width: 0 }",
  "half seen": "#v { opacity: 0.6 }",
};
describe.each(Object.entries(STYLES))("%s", (_name, css) => {
  it.each([
    ["words", "New York", "New Orleans"],
    ["a picture and words", `<svg width="16" height="16"></svg> Ana`, `<svg width="16" height="16"></svg> Benjamin`],
  ])("%s end where they stay", async (_kind, from, to) => {
    const value = field(from, css);
    await write(value, to);
    const parts = () => {
      const stage = value.querySelector("[data-text-stage]");
      // The words that come: the last layer.
      const walker = document.createTreeWalker(stage ? stage.lastElementChild! : value, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      const letters: DOMRect[] = [];
      while (walker.nextNode()) {
        range.selectNodeContents(walker.currentNode);
        letters.push(...range.getClientRects());
      }
      const left = Math.min(...letters.map((letter) => letter.left));
      const right = Math.max(...letters.map((letter) => letter.right));
      return [
        left,
        right,
        letters[0]!.top,
        letters.at(-1)!.bottom,
        Number(getComputedStyle(value).opacity) * 100,
        value.parentElement!.getBoundingClientRect().width,
      ];
    };
    for (const animation of running(value.parentElement!)) {
      animation.pause();
      animation.currentTime = Number(animation.effect!.getComputedTiming().endTime) - 0.01;
    }
    const last = parts();
    await ends(value);
    const rest = parts();
    expect(value.querySelector("[data-text-stage]")).toBeNull();
    rest.forEach((number, i) => expect(Math.abs(number - last[i]!), `${i}: ${last} / ${rest}`).toBeLessThan(0.75));
  });
});

describe("a Select", () => {
  const chosen = vi.fn();
  const City = (props: Partial<SelectPartsProps<"single">>) => (
    <div style={{ position: "absolute", left: "40px", top: "40px" }}>
      <Select aria-label="City" defaultValue="rome" onChange={(key) => chosen(key)} {...(props as {})}>
        <Button>
          <SelectValue motion={attachValueMotion} />
        </Button>
        <Popover motion={attachPanelMotion}>
          <ListBox rowMark={attachRowMark}>
            <ListBoxItem id="rome">Rome</ListBoxItem>
            <ListBoxItem id="riga">Riga</ListBoxItem>
            <ListBoxItem id="oslo">Oslo</ListBoxItem>
          </ListBox>
        </Popover>
      </Select>
    </div>
  );
  const start = async (props: Partial<SelectPartsProps<"single">> = {}) => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `<style>.rv-Popover { background: white; border-radius: 24px; min-width: var(--trigger-width) } [role=listbox] { position: relative; padding: 6px }
        [role=option] { display: block; padding: 8px 10px } .rv-Button { width: 220px; height: 36px }</style>`,
    );
    render(() => <City {...props} />);
    await flush();
  };
  const button = () => $<HTMLButtonElement>(".rv-Button");
  const panel = () => document.querySelector<HTMLElement>(".rv-Popover:not([data-panel-front])");
  const value = () => $(".rv-SelectValue");
  const isOpen = () => panel()?.dataset.placement && !panel()!.getAnimations().length && panel()!.dataset.entering === undefined;
  const press = (element: Element, pointerType = "mouse") => {
    const { left, top, width, height } = element.getBoundingClientRect();
    const at = { bubbles: true, cancelable: true, composed: true, pointerType, button: 0, clientX: left + width / 2, clientY: top + height / 2, detail: 1 };
    element.dispatchEvent(new PointerEvent("pointerdown", { ...at, buttons: 1 }));
    element.dispatchEvent(new PointerEvent("pointerup", at));
    element.dispatchEvent(new MouseEvent("click", at));
  };
  const key = (name: string) => {
    const target = document.activeElement!;
    target.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
    target.dispatchEvent(new KeyboardEvent("keyup", { key: name, bubbles: true, cancelable: true }));
  };
  const option = (text: string) => [...document.querySelectorAll<HTMLElement>("[role=option]")].find((row) => row.textContent === text)!;
  const face = () => {
    const { left, top, width, height } = button().getBoundingClientRect();
    const { opacity, visibility, transform } = getComputedStyle(button());
    return [left, top, width, height, opacity, visibility, transform].join();
  };

  it("lets its list come out of the field, which stays as it is; a choice closes it and changes the value with motion", async () => {
    await start();
    const before = face();
    press(button());
    await until(() => panel()?.getAnimations({ subtree: false }).length || running(document.body).length);
    expect(face()).toBe(before);
    await until(isOpen);
    expect(panel()!.dataset.motion).toBe("true");
    expect(panel()!.getBoundingClientRect().left).toBeCloseTo(button().getBoundingClientRect().left, 0);
    press(option("Riga"));
    await until(() => value().firstChild && value().textContent!.includes("Riga"));
    expect(chosen).toHaveBeenLastCalledWith("riga");
    expect(running(value()).length).toBeGreaterThan(0);
    expect(face()).toBe(before);
    // The focus is back, a frame later, while the list is still on its way.
    await until(() => document.activeElement === button());
    expect(panel()).toBeTruthy();
    await until(() => !panel());
    await ends(value());
    expect(value().textContent).toBe("Riga");
    expect(face()).toBe(before);
  });

  it("opens and chooses with keys without waiting for the motion", async () => {
    chosen.mockClear();
    await start();
    button().focus();
    key("Enter");
    await until(() => document.activeElement?.getAttribute("role") === "option" || document.activeElement?.getAttribute("role") === "listbox");
    expect(isOpen()).toBeFalsy();
    key("ArrowDown");
    key("Enter");
    await flush();
    expect(chosen).toHaveBeenLastCalledWith("riga");
    await until(() => !panel());
    expect(document.activeElement).toBe(button());
  });

  it("shows the chosen option of a long list from the first moment, and does not scroll the page", async () => {
    await start();
    cleanup();
    render(() => (
      <Select aria-label="Number" defaultValue="n50" class="long">
        <Button>
          <SelectValue motion={attachValueMotion} />
        </Button>
        <Popover motion={attachPanelMotion} maxHeight={200} style={{ overflow: "auto" }}>
          <ListBox>{Array.from({ length: 80 }, (_, i) => <ListBoxItem id={`n${i}`}>{`Number ${i}`}</ListBoxItem>) as never}</ListBox>
        </Popover>
      </Select>
    ));
    await flush();
    expect(value().textContent).toBe("Number 50");
    press(button());
    await until(() => running(document.body).length);
    const isSeen = () => {
      const [row, box] = [option("Number 50").getBoundingClientRect(), panel()!.getBoundingClientRect()];
      return row.top >= box.top - 1 && row.bottom <= box.bottom + 1;
    };
    await until(isSeen);
    expect(isOpen()).toBeFalsy();
    await until(isOpen);
    expect(isSeen()).toBe(true);
    expect(scrollY).toBe(0);
  });

  it("follows a value that is changed from outside, and stops with the Select", async () => {
    const city = signal("rome");
    await start({ value: city as never });
    button().focus();
    key("Shift");
    await flush();
    city.set("oslo");
    await flush();
    expect(value().textContent!.startsWith("Oslo")).toBe(true);
    expect(running(value()).length).toBeGreaterThan(0);
    cleanup();
    await flush();
    expect(document.querySelector("[data-text-stage]")).toBeNull();
  });
});

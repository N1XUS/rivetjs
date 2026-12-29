// The styled Autocomplete, InlineSelect and CellSelect of `@rivetjs/ui`: the panel comes out of the field, the chosen value changes in it.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { Autocomplete } from "../../ui/src/components/autocomplete/index.ts";
import { CellSelect } from "../../ui/src/components/cell-select/index.ts";
import { InlineSelect } from "../../ui/src/components/inline-select/index.ts";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (condition: () => unknown) => {
  const end = performance.now() + 3000;
  while (!condition()) {
    if (performance.now() > end) throw new Error(`not in time: ${condition}, still moving: ${moving(document.body).map(told).join("; ")}`);
    await wait(5);
  }
};
const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)!;
/** What plays by itself and ends. A change of colour does not count, nor what follows the scrolling, nor the spinner that waits. */
const moving = (element: Element) =>
  element
    .getAnimations({ subtree: true })
    .filter((animation) => !(animation instanceof CSSTransition) && animation.timeline instanceof DocumentTimeline && animation.playState === "running");
const told = ({ effect, playState }: Animation) => {
  const { target } = effect as KeyframeEffect;
  return `${(target as HTMLElement | null)?.outerHTML.slice(0, 120)} ${playState} ${effect!.getTiming().duration}`;
};
const moves = (element: Element) => moving(element).length > 0;
const isStill = (panel: HTMLElement | null) => !!panel?.dataset.placement && !panel.dataset.entering && !moves(panel);
const option = (text: string) => [...document.querySelectorAll<HTMLElement>("[role=option]")].find((row) => row.textContent!.includes(text))!;
const press = (element: Element) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  const at = {
    bubbles: true,
    cancelable: true,
    composed: true,
    pointerType: "mouse",
    button: 0,
    detail: 1,
    clientX: left + width / 2,
    clientY: top + height / 2,
  };
  element.dispatchEvent(new PointerEvent("pointerdown", { ...at, buttons: 1 }));
  element.dispatchEvent(new PointerEvent("pointerup", at));
  element.dispatchEvent(new MouseEvent("click", at));
};
const box = (element: Element) => {
  const { left, top, height } = element.getBoundingClientRect();
  return [left, top, height, getComputedStyle(element).opacity, getComputedStyle(element).visibility].join();
};

afterEach(async () => {
  cleanup();
  await flush();
  document.body.replaceChildren();
});

const CITIES = ["Rome", "Riga", "Oslo"].map((name) => ({ id: name.toLowerCase(), name }));
type City = (typeof CITIES)[number];
const FIELDS = {
  autocomplete: (props: object) => (
    <Autocomplete aria-label="City" items={CITIES} defaultValue="rome" {...props}>
      {(city: City) => <Autocomplete.Item id={city.id}>{city.name}</Autocomplete.Item>}
    </Autocomplete>
  ),
  "inline-select": (props: object) => (
    <InlineSelect aria-label="City" items={CITIES} defaultValue="rome" {...props}>
      {(city: City) => <InlineSelect.Item id={city.id}>{city.name}</InlineSelect.Item>}
    </InlineSelect>
  ),
  "cell-select": (props: object) => (
    <CellSelect label="City" items={CITIES} defaultValue="rome" {...props}>
      {(city: City) => <CellSelect.Item id={city.id}>{city.name}</CellSelect.Item>}
    </CellSelect>
  ),
};
const start = async (name: keyof typeof FIELDS, props: object = {}, css = "") => {
  document.body.insertAdjacentHTML(
    "beforeend",
    `<style>.autocomplete__popover { display: flex; flex-direction: column; overflow: hidden; padding-top: 8px; width: var(--trigger-width) }
      .autocomplete__popover, .select__popover { background: white; border-radius: 24px } .autocomplete__popover [role=listbox] { overflow: auto; min-height: 0; max-height: 320px }
      .autocomplete__trigger, .cell-select__trigger { display: flex; width: 260px; min-height: 36px; padding: 8px 12px } [role=listbox] { padding: 6px }
      [role=option] { display: block; padding: 8px } [data-slot$=select-label] { margin-right: auto } ${css}</style>`,
  );
  render(() => <div style={{ position: "absolute", left: "80px", top: "40px" }}>{FIELDS[name](props) as never}</div>);
  await flush();
};

describe.each(Object.keys(FIELDS) as (keyof typeof FIELDS)[])("%s", (name) => {
  it.each([
    ["plain", ""],
    ["large text, wide padding, to the left", ":root { direction: rtl } * { font: 22px Georgia } [role=option] { padding: 14px 20px !important }"],
    ["zoomed", ":root { zoom: 1.25 }"],
  ])("opens out of the field and changes the value in it: %s", async (_style, css) => {
    await start(name, {}, css);
    const trigger = slot(`${name}-trigger`);
    const value = slot(`${name}-value`);
    const before = box(trigger);
    press(trigger.matches("button") ? trigger : (trigger.querySelector("button") ?? trigger));
    await until(() => slot(`${name}-popover`) && moves(slot(`${name}-popover`)));
    expect(slot(`${name}-popover`).dataset.motion).toBe("true");
    expect(box(trigger)).toBe(before);
    await until(() => isStill(slot(`${name}-popover`)));
    // At rest nothing is left on the panel, and all of the list can be seen.
    const panel = slot(`${name}-popover`).getBoundingClientRect();
    const last = option("Oslo").getBoundingClientRect();
    expect(last.bottom).toBeLessThanOrEqual(panel.bottom + 0.5);
    expect(last.height).toBeGreaterThan(20);
    press(option("Riga"));
    await until(() => value.textContent!.includes("Riga"));
    expect(moves(value)).toBe(true);
    await until(() => !slot(`${name}-popover`));
    await until(() => !moves(value) && !value.querySelector("[data-text-stage]"));
    expect(value.textContent).toBe("Riga");
    const [, top, height] = box(trigger).split(",");
    expect([top, height]).toEqual(before.split(",").slice(1, 3));
  });

  it("has no motion with `isAnimated={false}`", async () => {
    await start(name, { isAnimated: false });
    const trigger = slot(`${name}-trigger`);
    press(trigger.matches("button") ? trigger : (trigger.querySelector("button") ?? trigger));
    await until(() => slot(`${name}-popover`)?.dataset.placement);
    expect(slot(`${name}-popover`).dataset.motion).toBeUndefined();
    press(option("Riga"));
    await until(() => slot(`${name}-value`).textContent!.includes("Riga"));
    expect(moves(slot(`${name}-value`))).toBe(false);
  });
});

// @vitest-environment happy-dom
import { signal } from "@rivetjs/reactivity";
import { afterEach, expect, it, vi } from "vitest";
import { createBehavior, pricesOf } from "../src/components/price-ticker/behavior.ts";
import type { PriceTickerItem } from "../src/components/price-ticker/root-props.ts";

type Behavior = ReturnType<typeof createBehavior>;
let behavior: Behavior | undefined;
afterEach(() => {
  behavior?.destroy();
  document.body.replaceChildren();
});

const ITEMS: PriceTickerItem[] = [
  { id: "fern", name: "Fern", price: 48.12, open: 47.27 },
  { id: "moss", name: "Alder Moss", price: 17.2, open: 16.37 },
];

/** A list whose page order is Fern first, while Moss has risen more. */
function mount() {
  document.body.innerHTML = `<div id="list">${ITEMS.map(({ id }) => `<div data-price-row="${id}"><b data-price-value>1.00</b><button>${id}</button></div>`).join("")}</div>
<button id="next">Next</button>`;
  const list = document.querySelector<HTMLElement>("#list")!;
  const order = signal<readonly string[]>(["fern", "moss"]);
  const seen = signal<readonly string[]>(["fern", "moss"]);
  const words = { locale: () => "en-US", price: String, change: String } as never;
  behavior = createBehavior({ items: ITEMS, sort: "move" }, { words, isPaused: () => false, order, seen, shown: signal(pricesOf(ITEMS)) });
  behavior.setList(list);
  return { list, order, seen, focus: (selector: string) => document.querySelector<HTMLElement>(selector)!.focus() };
}

it("puts the rows in order at once when the focus is somewhere else", () => {
  const { order } = mount();
  behavior!.update();
  expect(order()).toEqual(["moss", "fern"]);
});

it("waits while a row has the focus, and catches up when it leaves the list", async () => {
  const { order, seen, focus } = mount();
  focus("[data-price-row=fern] button");
  behavior!.update();
  expect(seen()).toEqual(["moss", "fern"]);
  expect(order()).toEqual(["fern", "moss"]);
  focus("[data-price-row=moss] button");
  expect(order()).toEqual(["fern", "moss"]);
  focus("#next");
  await vi.waitFor(() => expect(order()).toEqual(["moss", "fern"]));
});

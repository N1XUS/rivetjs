// `@rivetjs/cdk/transaction-row` in Chromium: a row that opens to its receipt, turned around on the way, one of a list at a time.
import { afterEach, describe, expect, it } from "vitest";
import { attachTransactionRow } from "../transaction-row/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void)[] = [];
afterEach(() => {
  for (const destroy of detach) destroy();
  detach = [];
  host?.remove();
});

const CSS = `
[data-transaction-list]{display:flex;flex-direction:column;gap:4px;overflow:clip;margin:0;padding:0}
[data-transaction-row]{position:relative;flex:none;list-style:none;container-type:inline-size;overflow:clip}
[data-transaction-head]{display:block;position:relative;width:100%;height:68px;border:0;padding:0}[data-open]>[data-transaction-head]{height:106px}
[data-transaction-more]{display:none}[data-open]>[data-transaction-more]{display:block}
[data-transaction-more] p{margin:0;height:47px}
[data-transaction-amount]{position:absolute;right:12px;top:22px;width:60px;height:24px;transform-origin:100% 0}
[data-open]>[data-transaction-head]>[data-transaction-amount]{transform:translate(calc(170% + 112px - 100cqi),37px) scale(1.7)}`;

function mount(count = 3, attributes = "") {
  host = document.createElement("div");
  host.innerHTML = `<style>${CSS}</style><ul data-transaction-list ${attributes} style="width:400px">${Array.from(
    { length: count },
    () => `<li data-transaction-row><button data-transaction-head aria-expanded="false"><b data-transaction-amount></b></button>
<div data-transaction-more><p></p><p></p></div></li>`,
  ).join("")}</ul><footer>after</footer>`;
  document.body.append(host);
  const list = host.querySelector("ul")!;
  const elements = [...list.children] as HTMLElement[];
  const changes: string[] = [];
  const rows = elements.map((element, i) => {
    const row = attachTransactionRow(element, { onOpenChange: (isOpen) => changes.push(`${i} ${isOpen}`) });
    detach.push(() => row.destroy());
    element.addEventListener("click", (event) => row.press(event));
    element.addEventListener("keydown", (event) => row.key(event));
    return row;
  });
  const head = (i: number) => elements[i]!.querySelector("button")!;
  const height = (i: number) => elements[i]!.getBoundingClientRect().height;
  const top = (element: Element) => element.getBoundingClientRect().top - list.getBoundingClientRect().top;
  return { list, elements, rows, changes, head, height, top, footer: host.querySelector("footer")! };
}

describe("transaction row", () => {
  it("opens, takes everything after it along, and leaves no styles behind", async () => {
    const { elements, head, height, top, footer, changes } = mount();
    expect(elements[0]!.querySelector(`#${head(0).getAttribute("aria-controls")}`)?.hasAttribute("data-transaction-more")).toBe(true);
    expect(head(1).getAttribute("aria-controls")).not.toBe(head(0).getAttribute("aria-controls"));
    head(0).click();
    expect(head(0).getAttribute("aria-expanded")).toBe("true");
    expect(height(0)).toBeCloseTo(68, 0);
    await sleep(120);
    const half = height(0);
    expect(half).toBeGreaterThan(80);
    expect(half).toBeLessThan(195);
    expect(top(elements[1]!)).toBeCloseTo(height(0) + 4, 0);
    expect(top(footer)).toBeCloseTo(height(0) + 144, 0);
    const amount = elements[0]!.querySelector("b")!;
    await sleep(900);
    expect(height(0)).toBe(200);
    // The style sheet and the script agree about where the way ends.
    expect(amount.getBoundingClientRect().left - elements[0]!.getBoundingClientRect().left).toBeCloseTo(100, 0);
    expect(amount.getAttribute("style") ?? "").toBe("");
    expect(elements[0]!.style.height).toBe("");
    expect(changes).toEqual(["0 true"]);
  });

  it("turns around on the way without a jump", async () => {
    const { elements, head, height } = mount();
    head(0).click();
    await sleep(110);
    const before = height(0);
    head(0).click();
    // It turns at the place of the next picture: one frame at this speed is about 20 px. Either end is more than 50 px away.
    expect(Math.abs(height(0) - before)).toBeLessThan(35);
    expect(elements[0]!.hasAttribute("data-open")).toBe(true);
    expect(elements[0]!.querySelector("[data-transaction-more]")!.hasAttribute("inert")).toBe(true);
    await sleep(900);
    expect(height(0)).toBe(68);
    expect(elements[0]!.hasAttribute("data-open")).toBe(false);
  });

  it("closes the other one, also when nobody touched that one yet", async () => {
    const { rows, elements, head, changes } = mount();
    head(0).click();
    head(2).click();
    expect(rows.map((row) => row.isOpen)).toEqual([false, false, true]);
    expect(changes).toEqual(["0 true", "0 false", "2 true"]);
    await sleep(800);
    // Open since the server, no controller: it gets a click.
    rows[1]!.destroy();
    let clicks = 0;
    elements[1]!.setAttribute("data-open", "");
    head(1).addEventListener("click", () => clicks++);
    head(0).click();
    expect(clicks).toBe(1);
  });

  it("lets several stay open in a list that says so", () => {
    const { rows, head } = mount(2, "data-multiple");
    head(0).click();
    head(1).click();
    expect(rows.map((row) => row.isOpen)).toEqual([true, true]);
  });

  it("closes with Escape and gives the focus back to the button", async () => {
    const { rows, elements, head } = mount();
    rows[0]!.toggle(true);
    const inside = elements[0]!.querySelector("p")!;
    inside.tabIndex = 0;
    inside.focus();
    inside.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect(rows[0]!.isOpen).toBe(false);
    expect(document.activeElement).toBe(head(0));
  });

  it("comes in from above and pushes the others down", async () => {
    const { rows, elements, top } = mount();
    rows[0]!.arrive();
    expect(top(elements[1]!)).toBeCloseTo(4, 0);
    await sleep(100);
    expect(top(elements[1]!)).toBeGreaterThan(10);
    await sleep(800);
    expect(top(elements[1]!)).toBe(72);
    expect(elements[0]!.style.marginBlockStart).toBe("");
  });

  it("brings an amount that rests higher to the same place in the receipt", async () => {
    const { elements, head } = mount();
    const amount = elements[0]!.querySelector<HTMLElement>("[data-transaction-amount]")!;
    elements[0]!.style.setProperty("--transaction-row-amount-top", "4px");
    head(0).click();
    const frames = (amount.getAnimations()[0]!.effect as KeyframeEffect).getKeyframes();
    expect(String(frames.at(-1)!.transform)).toContain("45px");
    await sleep(900);
  });

  it("has room for an amount of two lines in the open head, and forgets it when it is closed", async () => {
    const { elements, head } = mount();
    const amount = elements[0]!.querySelector<HTMLElement>("[data-transaction-amount]")!;
    amount.style.height = "44px";
    head(0).click();
    expect(elements[0]!.style.getPropertyValue("--transaction-row-amount-height")).toBe("44px");
    await sleep(1000);
    expect(elements[0]!.style.getPropertyValue("--transaction-row-amount-height")).toBe("44px");
    head(0).click();
    await sleep(1000);
    expect(elements[0]!.getAttribute("style") ?? "").toBe("");
  });

  it("opens a receipt that came after it was attached, and lives without a picture, a name and an amount", async () => {
    const { elements, rows, head, changes } = mount(1);
    const more = elements[0]!.querySelector("[data-transaction-more]")!;
    rows[0]!.destroy();
    more.remove();
    const row = attachTransactionRow(elements[0]!, { onOpenChange: (isOpen) => changes.push(`late ${isOpen}`) });
    detach.push(() => row.destroy());
    row.toggle(true);
    expect([row.isOpen, changes.length]).toEqual([false, 0]);
    const button = document.createElement("button");
    button.setAttribute("data-transaction-head", "");
    head(0).replaceWith(button);
    elements[0]!.append(more);
    row.toggle(true);
    expect(changes).toEqual(["late true"]);
    expect([button.getAttribute("aria-expanded"), button.getAttribute("aria-controls") === more.id]).toEqual(["true", true]);
    await sleep(1000);
    more.querySelector("p")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    row.key(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(changes).toEqual(["late true", "late false"]);
    expect(document.activeElement).toBe(button);
  });
});

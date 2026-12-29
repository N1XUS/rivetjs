// `@rivetjs/cdk/transaction-row` in Chromium where its files meet: a part drawn again on the way, a row that goes away halfway, right to left.
import { afterEach, expect, it } from "vitest";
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

it("moves a part that the app draws again while the row opens, and leaves no styles on it", async () => {
  const { elements, head } = mount(1);
  head(0).click();
  const amount = elements[0]!.querySelector("b")!;
  const other = amount.cloneNode() as HTMLElement;
  other.removeAttribute("style");
  amount.replaceWith(other);
  // Turned around halfway: the new one is on the way too.
  await sleep(120);
  head(0).click();
  await sleep(40);
  expect(other.getAnimations().length + Number(other.style.transform !== "")).toBeGreaterThan(0);
  await sleep(900);
  expect(other.style.transform).toBe("");
  expect(elements[0]!.getAttribute("style") ?? "").toBe("");
});

it("takes everything off when it goes away halfway, open or closed", async () => {
  const { elements, rows, head, height } = mount(2);
  head(0).click();
  await sleep(100);
  rows[0]!.destroy();
  expect(elements[0]!.hasAttribute("data-open")).toBe(true);
  expect(elements[0]!.style.height).toBe("");
  expect(height(0)).toBe(200);
  rows[1]!.toggle(true);
  await sleep(100);
  rows[1]!.toggle(false);
  rows[1]!.destroy();
  expect(elements[1]!.hasAttribute("data-open")).toBe(false);
  expect(elements[1]!.getAttribute("style") ?? "").toBe("");
  expect([...elements[1]!.querySelectorAll<HTMLElement>("p")].map((line) => line.getAttribute("style") ?? "")).toEqual(["", ""]);
  expect(height(1)).toBe(68);
});

it("goes the other way in a page that reads right to left", async () => {
  const { list, elements, head } = mount(1);
  list.dir = "rtl";
  const name = document.createElement("i");
  name.setAttribute("data-transaction-name", "");
  head(0).append(name);
  head(0).click();
  const frames = (element: Element) => (element.getAnimations()[0]!.effect as KeyframeEffect).getKeyframes();
  expect(String(frames(name).at(-1)!.transform)).toContain("-30px");
  expect(String(frames(elements[0]!.querySelector("b")!).at(-1)!.transform)).toContain("calc(-1 *");
  await sleep(900);
  expect(name.getAttribute("style") ?? "").toBe("");
});

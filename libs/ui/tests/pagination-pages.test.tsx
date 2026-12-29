// `Pagination` with `total`: an app that refuses or answers late, live props of every kind, who gets the focus after a jump.
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { Pagination } = await import("../src/components/pagination/index.ts");

const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));
const W = window as unknown as { PointerEvent: typeof PointerEvent; MouseEvent: typeof MouseEvent };
function press(el: Element) {
  const o = { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", button: 0, buttons: 1, width: 1, height: 1, isPrimary: true };
  el.dispatchEvent(new W.PointerEvent("pointerdown", o));
  el.dispatchEvent(new W.PointerEvent("pointerup", o));
  el.dispatchEvent(new W.MouseEvent("click", { bubbles: true, cancelable: true, button: 0, detail: 1 }));
}
const button = (name: string) =>
  [...document.querySelectorAll("button")].find((b) => b.textContent!.trim() === name || b.getAttribute("aria-label") === name) as HTMLButtonElement;
const current = () => [...document.querySelectorAll('[aria-current="page"]')].map((el) => el.textContent!.trim());
const slot = (name: string) => document.querySelector(`[data-slot="pagination-${name}"]`) as HTMLElement;

let unmount: (() => void) | undefined;
const mount = (fn: () => unknown) => {
  unmount = render(fn as never).unmount;
};
afterEach(() => {
  unmount?.();
  unmount = undefined;
  document.body.innerHTML = "";
});

test("a page the app refuses: asked for each time, the mark and the numbers stay", async () => {
  const asked: number[] = [];
  mount(() => <Pagination total={12} page={6} onPageChange={(page: number) => asked.push(page)} />);
  for (const name of ["Next", "7", "Five pages forward", "Previous"]) {
    press(button(name));
    await wait();
    assert.deepEqual(current(), ["6"], name);
  }
  assert.deepEqual(asked, [7, 7, 11, 5]);
});

test("a page the app gives late, as a plain live value; fewer pages than before", async () => {
  const page = signal(9);
  const total = signal(12);
  mount(() => <Pagination total={total()} page={page()} onPageChange={(next: number) => setTimeout(() => page.set(next), 30)} />);
  press(button("Next"));
  await wait(5);
  assert.deepEqual(current(), ["9"]);
  await wait(60);
  assert.deepEqual(current(), ["10"]);
  total.set(4);
  await wait();
  assert.deepEqual(current(), ["4"]);
  assert.ok(slot("next").hasAttribute("data-disabled"));
  assert.ok(!button("5"));
  // The next step goes from the page that is shown, not from the one that is gone.
  press(button("Previous"));
  await wait(60);
  assert.equal(page(), 3);
  assert.deepEqual(current(), ["3"]);
});

test("words, names and the gaps follow live props", async () => {
  const words = signal({ back: "Back", on: "On", gap: "Jump back" });
  mount(() => <Pagination total={12} defaultPage={12} previousLabel={words().back} nextLabel={words().on} jumpBackLabel={words().gap} />);
  const gap = button("Jump back");
  const previous = slot("previous");
  words.set({ back: "Zurück", on: "Weiter", gap: "Fünf zurück" });
  await wait();
  assert.equal(previous.textContent!.trim(), "Zurück");
  assert.equal(slot("next").textContent!.trim(), "Weiter");
  assert.equal(gap.getAttribute("aria-label"), "Fünf zurück");
  assert.equal(slot("previous"), previous);
});

test("the focus that has moved on is left where it is after a jump", async () => {
  mount(() => (
    <>
      <Pagination total={12} defaultPage={6} />
      <input id="elsewhere" />
    </>
  ));
  const gap = button("Five pages back");
  gap.focus();
  press(gap);
  const elsewhere = document.getElementById("elsewhere")!;
  elsewhere.focus();
  await wait(90);
  assert.deepEqual(current(), ["1"]);
  assert.equal(document.activeElement, elsewhere);
});

test("previous, next and a link: a live class, also a function, and live isDisabled, on the same element", async () => {
  const off = signal(false);
  const cls = signal("one");
  mount(() => (
    <Pagination>
      <Pagination.Content>
        <Pagination.Previous class={cls()} isDisabled={off()}>
          back
        </Pagination.Previous>
        <Pagination.Link class={({ isDisabled }: { isDisabled: () => boolean }) => (isDisabled() ? "off" : "on")} isDisabled={off()}>
          1
        </Pagination.Link>
        <Pagination.Next class={cls()} isDisabled={off()}>
          on
        </Pagination.Next>
      </Pagination.Content>
    </Pagination>
  ));
  const parts = ["previous", "link", "next"].map(slot);
  const classes = () => parts.map((part) => part.className);
  assert.deepEqual(classes(), ["pagination__link pagination__link--nav one", "pagination__link on", "pagination__link pagination__link--nav one"]);
  off.set(true);
  cls.set("two");
  await wait();
  assert.deepEqual(classes(), ["pagination__link pagination__link--nav two", "pagination__link off", "pagination__link pagination__link--nav two"]);
  assert.ok(parts.every((part) => part.hasAttribute("data-disabled")));
  assert.deepEqual(["previous", "link", "next"].map(slot), parts);
});

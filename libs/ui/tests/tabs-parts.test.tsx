// `Tabs`: tabs that come and go while one is chosen, indicators made late, props of the box around the strip, scroll buttons at both
// ends and from right to left, live classes of every part.
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { For, Show } = await import("@rivetjs/runtime/dom");
const { Tabs } = await import("../src/components/tabs/index.ts");

const flush = () => new Promise((resolve) => setTimeout(resolve, 20));
const W = window as unknown as { PointerEvent: typeof PointerEvent; MouseEvent: typeof MouseEvent; KeyboardEvent: typeof KeyboardEvent };
function press(el: Element) {
  const o = { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", button: 0, buttons: 1, width: 1, height: 1, isPrimary: true };
  el.dispatchEvent(new W.PointerEvent("pointerdown", o));
  el.dispatchEvent(new W.PointerEvent("pointerup", o));
  el.dispatchEvent(new W.MouseEvent("click", { bubbles: true, cancelable: true, button: 0, detail: 1 }));
}
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="tabs-${name}"]`)!;
const tab = (name: string) => all("[role=tab]").find((el) => el.textContent!.trim() === name)!;
const chosen = () => all('[role=tab][aria-selected="true"]').map((el) => el.textContent!.trim());
const marks = () => all('[data-slot="tabs-indicator"]').map((el) => `${el.closest("[role=tab]")!.textContent!.trim()}:${el.className}`);

let unmount: (() => void) | undefined;
const mount = async (fn: () => unknown) => {
  const { container, unmount: end } = render(fn as never);
  if (!(container as HTMLElement).isConnected) document.body.append(container as HTMLElement);
  unmount = end;
  await flush();
};
afterEach(() => {
  unmount?.();
  unmount = undefined;
  document.body.innerHTML = "";
});

test("tabs added and the chosen one taken away: the others keep their element, the next press chooses with one mark", async () => {
  const names = signal(["a", "b", "c"]);
  await mount(() => (
    <Tabs defaultSelectedKey="b">
      <Tabs.List aria-label="Letters">
        <For each={names} by={(name: string) => name}>
          {(name: () => string) => <Tabs.Tab id={name()}>{name()}</Tabs.Tab>}
        </For>
      </Tabs.List>
      <Tabs.Panel id="a">{() => "A panel"}</Tabs.Panel>
      <Tabs.Panel id="b">{() => "B panel"}</Tabs.Panel>
      <Tabs.Panel id="c">{() => "C panel"}</Tabs.Panel>
      <Tabs.Panel id="d">{() => "D panel"}</Tabs.Panel>
    </Tabs>
  ));
  assert.deepEqual(chosen(), ["b"]);
  const kept = tab("c");
  names.set(["a", "b", "c", "d"]);
  await flush();
  assert.deepEqual(chosen(), ["b"]);
  names.set(["a", "c", "d"]);
  await flush();
  assert.equal(tab("c"), kept);
  press(tab("d"));
  await flush();
  assert.deepEqual(chosen(), ["d"]);
  assert.deepEqual(marks(), ["d:tabs__indicator"]);
  assert.equal(slot("panel").textContent, "D panel");
});

test("a mark of the app that comes later takes the place of ours, there are never two", async () => {
  const isOwn = signal(false);
  await mount(() => (
    <Tabs>
      <Tabs.List aria-label="Marks">
        <Tabs.Tab id="a">
          a
          <Show when={isOwn()}>
            <Tabs.Indicator class="own" />
          </Show>
        </Tabs.Tab>
        <Tabs.Tab id="b">b</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel id="a">a</Tabs.Panel>
      <Tabs.Panel id="b">{() => "b"}</Tabs.Panel>
    </Tabs>
  ));
  assert.deepEqual(marks(), ["a:tabs__indicator"]);
  isOwn.set(true);
  await flush();
  assert.deepEqual(marks(), ["a:tabs__indicator own"]);
  press(tab("b"));
  await flush();
  assert.deepEqual(marks(), ["b:tabs__indicator"]);
});

test("ListContainer: its class, attributes and render go to the box around the strip; container={false} does not take it away", async () => {
  await mount(() => (
    <Tabs>
      <Tabs.ListContainer class="box" id="strip" data-mine="1" render={(props: Record<string, any>) => <section {...props} />}>
        <Tabs.List aria-label="Boxed" container={false}>
          <Tabs.Tab id="a">a</Tabs.Tab>
        </Tabs.List>
      </Tabs.ListContainer>
      <Tabs.Panel id="a">a</Tabs.Panel>
    </Tabs>
  ));
  const box = slot("list-container");
  assert.equal(box.tagName, "SECTION");
  assert.equal(box.className, "tabs__list-container box");
  assert.equal(box.id, "strip");
  assert.equal(box.dataset.mine, "1");
  assert.ok(box.contains(slot("list")));
});

for (const { orientation, direction, at, expected } of [
  { orientation: "horizontal", direction: "ltr", at: 90, expected: [{ left: 10 }, { left: 100 }] },
  { orientation: "horizontal", direction: "rtl", at: -50, expected: [{ left: 0 }, { left: -100 }] },
  { orientation: "vertical", direction: "rtl", at: 50, expected: [{ top: 0 }, { top: 100 }] },
] as const) {
  test(`scroll buttons ${orientation} ${direction}: most of what is seen, never past an end`, async () => {
    await mount(() => (
      <Tabs orientation={orientation}>
        <Tabs.List aria-label="Long">
          <Tabs.Tab id="a">a</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel id="a">a</Tabs.Panel>
      </Tabs>
    ));
    const [scroller, back, on] = [...slot("list-container").children] as HTMLElement[];
    const isVertical = orientation === "vertical";
    const calls: ScrollToOptions[] = [];
    scroller!.style.direction = direction;
    for (const [name, value] of Object.entries({
      [isVertical ? "clientHeight" : "clientWidth"]: 100,
      [isVertical ? "scrollHeight" : "scrollWidth"]: 200,
      [isVertical ? "scrollTop" : "scrollLeft"]: at,
    }))
      Object.defineProperty(scroller!, name, { value, configurable: true });
    scroller!.scrollTo = ((options: ScrollToOptions) => calls.push(options)) as never;
    back!.click();
    on!.click();
    assert.deepEqual(
      calls.map((call) => ({ ...call })),
      expected.map((place) => ({ behavior: "smooth", ...place })),
    );
  });
}

test("live classes of root, list, tab and panel, also as functions of the state, on the same elements", async () => {
  const name = signal("one");
  const align = signal<"start" | "end">("start");
  await mount(() => (
    <Tabs align={align()} class={name()}>
      <Tabs.List aria-label="Live" class={name()}>
        <Tabs.Tab id="a" class={name()}>
          a
        </Tabs.Tab>
        <Tabs.Tab id="b" class={({ isSelected }: { isSelected: () => boolean }) => (isSelected() ? "yes" : "no")}>
          b
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel id="a" class={name()}>
        a
      </Tabs.Panel>
      <Tabs.Panel id="b">{() => "b"}</Tabs.Panel>
    </Tabs>
  ));
  const parts = [document.querySelector<HTMLElement>('[data-slot="tabs"]')!, slot("list"), tab("a"), tab("b"), slot("panel")];
  const classes = () => parts.map((part) => part.className);
  assert.deepEqual(classes(), ["tabs tabs--align-start one", "tabs__list one", "tabs__tab one", "tabs__tab no", "tabs__panel one"]);
  name.set("two");
  align.set("end");
  await flush();
  assert.deepEqual(classes(), ["tabs tabs--align-end two", "tabs__list two", "tabs__tab two", "tabs__tab no", "tabs__panel two"]);
  press(tab("b"));
  await flush();
  assert.equal(parts[3]!.className, "tabs__tab yes");
});

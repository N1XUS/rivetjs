// `Drawer`: what holds its parts together (happy-dom). The drag on every side, one that is taken away or not allowed, classes that
// change while it is open, a side that comes from the root.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { Drawer } = await import("../src/components/drawer/index.ts");

type Side = "top" | "bottom" | "left" | "right";

const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const part = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)!;
const Pointer = (window as unknown as { PointerEvent: typeof PointerEvent }).PointerEvent;
const send = (target: Element, type: string, x: number, y: number) =>
  target.dispatchEvent(new Pointer(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: "touch", button: 0, clientX: x, clientY: y }));
const until = async (check: () => boolean) => {
  for (let i = 0; i < 120 && !check(); i++) await wait(16);
  return check();
};
const makeSize = (element: HTMLElement, size: number) => {
  Object.defineProperty(element, "offsetHeight", { configurable: true, value: size });
  Object.defineProperty(element, "offsetWidth", { configurable: true, value: size });
};

const WAYS: [Side, number, number, RegExp][] = [
  ["bottom", 0, 1, /^translateY\(\d/],
  ["top", 0, -1, /^translateY\(-/],
  ["right", 1, 0, /^translateX\(\d/],
  ["left", -1, 0, /^translateX\(-/],
];

for (const [side, x, y, moved] of WAYS) {
  test(`drawer drag: ${side} moves out over its own side only, and a cancelled drag goes back`, async () => {
    const calls: boolean[] = [];
    const r = render(() => (
      <Drawer defaultOpen placement={side} onOpenChange={(open) => calls.push(open)}>
        <Drawer.Content aria-label="Drag">
          <Drawer.Handle />
        </Drawer.Content>
      </Drawer>
    ));
    await wait();
    const dialog = part("drawer-dialog");
    assert.equal(dialog.dataset.placement, side);
    makeSize(dialog, 400);
    const handle = part("drawer-handle");
    send(handle, "pointerdown", 200, 200);
    send(dialog, "pointermove", 200 - x * 60, 200 - y * 60);
    await wait(60);
    assert.equal(dialog.style.transform, "", "never further into the window");
    send(dialog, "pointermove", 200 + x * 250, 200 + y * 250);
    await until(() => dialog.style.transform !== "");
    assert.match(dialog.style.transform, moved);
    send(dialog, "pointercancel", 200 + x * 250, 200 + y * 250);
    assert.ok(await until(() => dialog.style.transform === "" && dialog.style.transition === ""), "back at its place");
    assert.deepEqual(calls, []);
    // The next press works as the first one did.
    send(handle, "pointerdown", 200, 200);
    send(dialog, "pointermove", 200 + x * 20, 200 + y * 20);
    await wait(30);
    send(dialog, "pointermove", 200 + x * 200, 200 + y * 200);
    send(dialog, "pointerup", 200 + x * 200, 200 + y * 200);
    await wait();
    assert.deepEqual(calls, [false]);
    r.unmount();
  });
}

/** An open drawer of 400 px at the bottom, with what `onOpenChange` said. */
const bottomDrawer = async () => {
  const calls: boolean[] = [];
  const r = render(() => (
    <Drawer defaultOpen onOpenChange={(open) => calls.push(open)}>
      <Drawer.Content aria-label="Finger">
        <Drawer.Handle />
      </Drawer.Content>
    </Drawer>
  ));
  await wait();
  const dialog = part("drawer-dialog");
  makeSize(dialog, 400);
  const far = () => Number(/translateY\(([-\d.]+)px\)/.exec(dialog.style.transform)?.[1] ?? 0);
  return { calls, r, dialog, handle: part("drawer-handle"), far };
};

test("drawer drag: the pressed element losing the finger to the drawer does not end the drag", async () => {
  const { calls, r, dialog, handle, far } = await bottomDrawer();
  send(handle, "pointerdown", 0, 100);
  send(dialog, "pointermove", 0, 120);
  // What browsers send for a finger once the drawer has captured it.
  send(handle, "lostpointercapture", 0, 120);
  send(dialog, "pointermove", 0, 260);
  assert.ok(await until(() => far() > 150), `follows, at ${far()}`);
  send(dialog, "pointerup", 0, 260);
  await wait();
  assert.deepEqual(calls, [false]);
  r.unmount();
});

test("drawer drag: caught on its way back, it goes on from where it is", async () => {
  const { calls, r, dialog, handle, far } = await bottomDrawer();
  send(handle, "pointerdown", 0, 100);
  for (let y = 110; y <= 200; y += 5) {
    send(dialog, "pointermove", 0, y);
    await wait(12);
  }
  await until(() => far() > 90);
  send(dialog, "pointercancel", 0, 200);
  await until(() => far() < 85);
  const caught = far();
  assert.ok(caught > 30, `still on its way, at ${caught}`);
  send(handle, "pointerdown", 0, 180);
  send(dialog, "pointermove", 0, 190);
  await wait(60);
  assert.ok(Math.abs(far() - caught - 10) < 15, `caught at ${caught}, now at ${far()}`);
  send(dialog, "pointercancel", 0, 190);
  assert.ok(await until(() => dialog.style.transition === ""));
  assert.deepEqual(calls, []);
  r.unmount();
});

test("drawer drag: a flick into the window does not close it", async () => {
  const { calls, r, dialog, handle } = await bottomDrawer();
  send(handle, "pointerdown", 0, 300);
  for (const y of [260, 200, 120]) {
    await wait(8);
    send(dialog, "pointermove", 0, y);
  }
  send(dialog, "pointerup", 0, 120);
  await wait(40);
  assert.deepEqual(calls, []);
  r.unmount();
});

test("drawer drag: a second finger neither moves the drawer nor lets it go", async () => {
  const { calls, r, dialog, handle, far } = await bottomDrawer();
  const second = (type: string, y: number) =>
    handle.dispatchEvent(new Pointer(type, { bubbles: true, pointerId: 2, pointerType: "touch", button: 0, clientX: 60, clientY: y }));
  send(handle, "pointerdown", 0, 100);
  send(dialog, "pointermove", 0, 160);
  await until(() => far() > 55);
  second("pointerdown", 100);
  second("pointermove", 115);
  second("pointerup", 115);
  await wait(60);
  assert.ok(Math.abs(far() - 60) < 2, `still under the first finger, at ${far()}`);
  send(dialog, "pointermove", 0, 260);
  send(dialog, "pointerup", 0, 260);
  await wait();
  assert.deepEqual(calls, [false]);
  r.unmount();
});

test("drawer drag: closed by the app under the finger, nothing moves or closes a second time", async () => {
  const isOpen = signal(true);
  const calls: boolean[] = [];
  const r = render(() => (
    <Drawer isOpen={isOpen} onOpenChange={(open) => calls.push(open)}>
      <Drawer.Content aria-label="Gone">
        <Drawer.Handle />
      </Drawer.Content>
    </Drawer>
  ));
  await wait();
  const dialog = part("drawer-dialog");
  makeSize(dialog, 400);
  send(part("drawer-handle"), "pointerdown", 0, 100);
  send(dialog, "pointermove", 0, 150);
  await until(() => dialog.style.transform !== "");
  isOpen.set(false);
  await until(() => !document.querySelector("[role=dialog]"));
  const left = dialog.style.transform;
  send(dialog, "pointermove", 0, 390);
  send(dialog, "pointerup", 0, 390);
  await wait(60);
  assert.equal(dialog.style.transform, left);
  assert.deepEqual(calls, []);
  r.unmount();
});

test("drawer: not dismissable has no drag; controls and a second mouse button do not start one", async () => {
  const r = render(() => (
    <Drawer defaultOpen>
      <Drawer.Content isDismissable={false} aria-label="Fixed">
        <Drawer.Handle />
      </Drawer.Content>
    </Drawer>
  ));
  await wait();
  const dialog = part("drawer-dialog");
  assert.equal(dialog.style.touchAction, "");
  send(part("drawer-handle"), "pointerdown", 0, 100);
  send(dialog, "pointermove", 0, 300);
  await wait(60);
  assert.equal(dialog.style.transition, "");
  assert.equal(dialog.style.transform, "");
  r.unmount();

  const r2 = render(() => (
    <Drawer defaultOpen>
      <Drawer.Content aria-label="Controls">
        <Drawer.Header>
          <a href="#x" id="link">
            link
          </a>
        </Drawer.Header>
      </Drawer.Content>
    </Drawer>
  ));
  await wait();
  for (const from of [part("drawer-close-trigger"), document.getElementById("link")!]) {
    send(from, "pointerdown", 0, 100);
    send(part("drawer-dialog"), "pointermove", 0, 300);
    await wait(30);
    assert.equal(part("drawer-dialog").style.transition, "");
  }
  r2.unmount();
});

test("drawer: class, side and variant can change while it is open, and no element is made anew", async () => {
  const mark = signal("one");
  const side = signal<Side>("left");
  const variant = signal<"opaque" | "blur">("opaque");
  const r = render(() => (
    <Drawer defaultOpen placement="top">
      <Drawer.Backdrop variant={variant()} class={mark()}>
        <Drawer.Container placement={side()} class={mark()}>
          <Drawer.Dialog class={mark()} aria-label="Live">
            <Drawer.CloseTrigger class={mark()} />
          </Drawer.Dialog>
        </Drawer.Container>
      </Drawer.Backdrop>
    </Drawer>
  ));
  await wait();
  const names = ["drawer-backdrop", "drawer-content", "drawer-dialog", "drawer-close-trigger"];
  const before = names.map((name) => part(name));
  assert.equal(before[1]!.className, "drawer__content drawer__content--left one");
  assert.equal(before[2]!.className, "drawer__dialog drawer__dialog--left one");
  mark.set("two");
  side.set("right");
  variant.set("blur");
  await wait();
  assert.deepEqual(
    names.map((name) => part(name)),
    before,
  );
  assert.match(before[0]!.className, /drawer__backdrop--blur two$/);
  assert.equal(before[1]!.className, "drawer__content drawer__content--right two");
  // The dialog takes its side once, from the container it is made in.
  assert.equal(before[2]!.className, "drawer__dialog drawer__dialog--left two");
  assert.match(before[3]!.className, / two$/);
  r.unmount();
});

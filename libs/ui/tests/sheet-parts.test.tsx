// `Sheet`: what holds its parts together (happy-dom). The way out, snap points chosen from outside, the handle, the focus, the form
// without a backdrop, classes that change while it is open.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { Sheet } = await import("../src/components/sheet/index.ts");

type Snap = number | string;

const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const part = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)!;
const pressEscape = (target: Element) => {
  const Key = (window as unknown as { KeyboardEvent: typeof KeyboardEvent }).KeyboardEvent;
  target.dispatchEvent(new Key("keydown", { key: "Escape", bubbles: true, cancelable: true }));
};

test("sheet: on the way out the backdrop gets its transitions back, then the `onExit` of the app is called", async () => {
  const seen: string[] = [];
  const isOpen = signal(true);
  const r = render(() => (
    <Sheet isOpen={isOpen}>
      <Sheet.Backdrop onExit={(element: HTMLElement) => void seen.push(`${element.dataset.slot} ${element.style.transition}|`)}>
        <Sheet.Content>
          <Sheet.Dialog aria-label="Out">x</Sheet.Dialog>
        </Sheet.Content>
      </Sheet.Backdrop>
    </Sheet>
  ));
  await wait();
  const dialog = part("sheet-dialog");
  dialog.style.transition = "none";
  part("sheet-backdrop").style.transition = "none";
  isOpen.set(false);
  await wait(60);
  assert.deepEqual(seen, ["sheet-backdrop |"]);
  assert.equal(dialog.style.transition, "");
  r.unmount();
});

test("sheet: `onAnimationEnd` is not called for a way that was given up", async () => {
  const ends: boolean[] = [];
  const isOpen = signal(false);
  const r = render(() => (
    <Sheet isOpen={isOpen} onAnimationEnd={(open) => ends.push(open)}>
      <Sheet.Backdrop>
        <Sheet.Content>
          <Sheet.Dialog aria-label="Ends">x</Sheet.Dialog>
        </Sheet.Content>
      </Sheet.Backdrop>
    </Sheet>
  ));
  isOpen.set(true);
  await Promise.resolve();
  isOpen.set(false);
  await wait(80);
  assert.ok(!ends.includes(true), "opening was given up");
  ends.length = 0;
  isOpen.set(true);
  await wait(80);
  assert.deepEqual(ends, [true]);
  r.unmount();
});

test("sheet: the handle starts over where the sheet may not close, and `preventCycle` turns it off", async () => {
  const snap = signal<Snap | null>(0.3);
  const r = render(() => (
    <Sheet defaultOpen isDismissable={false} snapPoints={[0.3, 0.6, 1]} activeSnapPoint={snap}>
      <Sheet.Backdrop>
        <Sheet.Content>
          <Sheet.Dialog aria-label="Cycle">
            <Sheet.Handle />
            <Sheet.Handle preventCycle id="still" />
          </Sheet.Dialog>
        </Sheet.Content>
      </Sheet.Backdrop>
    </Sheet>
  ));
  await wait();
  const seen: unknown[] = [];
  for (let i = 0; i < 4; i++) {
    part("sheet-handle").click();
    await wait();
    seen.push(snap());
  }
  assert.deepEqual(seen, [0.6, 1, 0.3, 0.6]);
  document.getElementById("still")!.click();
  await wait();
  assert.equal(snap(), 0.6);
  assert.ok(part("sheet-dialog"));
  r.unmount();
});

test("sheet: `shouldAutoFocus` goes to the first control, otherwise the dialog has the focus", async () => {
  for (const shouldAutoFocus of [true, false]) {
    const r = render(() => (
      <Sheet defaultOpen shouldAutoFocus={shouldAutoFocus}>
        <Sheet.Backdrop>
          <Sheet.Content>
            <Sheet.Dialog aria-label="Focus">
              <button disabled>no</button>
              <input id="first" />
              <button>later</button>
            </Sheet.Dialog>
          </Sheet.Content>
        </Sheet.Backdrop>
      </Sheet>
    ));
    await wait(80);
    assert.equal(document.activeElement?.id === "first", shouldAutoFocus);
    r.unmount();
  }
});

test("sheet without a backdrop: function child, live class, kept open by `isDismissable={false}`, closed by its button", async () => {
  const mark = signal("one");
  const calls: string[] = [];
  let layer: Record<string, unknown> = {};
  const r = render(() => (
    <Sheet defaultOpen isModal={false} isDetached placement="right" isDismissable={false} onClose={() => calls.push("closed")}>
      <Sheet.Backdrop>
        <Sheet.Content class={mark()}>
          {(state) => {
            layer = state as never;
            return (
              <Sheet.Dialog aria-label="Free">
                <Sheet.CloseTrigger />
              </Sheet.Dialog>
            );
          }}
        </Sheet.Content>
      </Sheet.Backdrop>
    </Sheet>
  ));
  await wait();
  const box = part("sheet-content");
  assert.equal(box.className, "sheet__content sheet__content--detached sheet__content--right one");
  assert.equal(box.dataset.sheetDetached, "true");
  assert.equal(typeof layer.isExiting, "function");
  mark.set("two");
  await wait();
  assert.equal(part("sheet-content"), box);
  assert.match(box.className, / two$/);
  pressEscape(part("sheet-dialog"));
  await wait(60);
  assert.deepEqual(calls, []);
  part("sheet-close-trigger").click();
  await wait(80);
  assert.deepEqual(calls, ["closed"]);
  assert.equal(part("sheet-content"), null);
  r.unmount();
});

test("sheet: class and variant can change while it is open, and no element is made anew", async () => {
  const mark = signal("one");
  const variant = signal<"opaque" | "blur">("opaque");
  const r = render(() => (
    <Sheet defaultOpen>
      <Sheet.Backdrop variant={variant()} class={mark()}>
        <Sheet.Content class={mark()}>
          <Sheet.Dialog class={mark()} aria-label="Live">
            <Sheet.CloseTrigger class={mark()} />
            <Sheet.Close class={mark()}>c</Sheet.Close>
          </Sheet.Dialog>
        </Sheet.Content>
      </Sheet.Backdrop>
    </Sheet>
  ));
  await wait();
  const names = ["sheet-backdrop", "sheet-content", "sheet-dialog", "sheet-close-trigger", "sheet-close"];
  const before = names.map((name) => part(name));
  assert.match(before[0]!.className, /sheet__backdrop--opaque one$/);
  mark.set("two");
  variant.set("blur");
  await wait();
  assert.deepEqual(
    names.map((name) => part(name)),
    before,
  );
  for (const element of before) assert.match(element.className, / two$/, element.dataset.slot ?? "");
  assert.match(before[0]!.className, /sheet__backdrop--blur two$/);
  r.unmount();
});

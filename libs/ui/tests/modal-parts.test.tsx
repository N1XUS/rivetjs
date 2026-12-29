// `Modal`: what holds its parts together (happy-dom). Classes that change while it is open, the press on the backdrop, function
// children, one modal inside another.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { Modal } = await import("../src/components/modal/index.ts");

const flush = () => new Promise((r) => setTimeout(r, 20));
const part = (name: string, inside: ParentNode = document) => inside.querySelector<HTMLElement>(`[data-slot="${name}"]`)!;

test("modal: class, scroll, size and variant can change while it is open, and no element is made anew", async () => {
  const mark = signal("one");
  const size = signal<"sm" | "lg">("sm");
  const scroll = signal<"inside" | "outside">("inside");
  const variant = signal<"opaque" | "blur">("opaque");
  const r = render(() => (
    <Modal defaultOpen>
      <Modal.Backdrop variant={variant()} class={mark()}>
        <Modal.Container size={size()} scroll={scroll()} class={mark()}>
          <Modal.Dialog class={mark()} aria-label="Live">
            <Modal.CloseTrigger class={mark()} />
            <Modal.Footer class={mark()}>f</Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  ));
  await flush();
  const names = ["modal-backdrop", "modal-container", "modal-dialog", "modal-close-trigger", "modal-footer"];
  const before = names.map((name) => part(name));
  assert.match(before[0]!.className, /modal__backdrop--opaque one$/);
  assert.equal(before[1]!.className, "modal__container one");
  mark.set("two");
  size.set("lg");
  scroll.set("outside");
  variant.set("blur");
  await flush();
  assert.deepEqual(
    names.map((name) => part(name)),
    before,
  );
  for (const element of before) assert.match(element.className, / two$/, element.dataset.slot ?? "");
  assert.match(before[0]!.className, /modal__backdrop--blur two$/);
  assert.equal(before[1]!.className, "modal__container modal__container--scroll-outside two");
  // The dialog takes size and scroll once, from the container it is made in.
  assert.match(before[2]!.className, /modal__dialog--sm/);
  r.unmount();
});

test("modal: a click on the backdrop reaches the handler of the app and goes no further", async () => {
  const calls: string[] = [];
  const r = render(() => (
    <Modal defaultOpen>
      <Modal.Backdrop isDismissable={false} onClick={() => calls.push("app")}>
        <Modal.Container>
          <Modal.Dialog aria-label="Click">x</Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  ));
  await flush();
  const outer = () => calls.push("document");
  document.addEventListener("click", outer);
  part("modal-backdrop").click();
  document.removeEventListener("click", outer);
  assert.deepEqual(calls, ["app"]);
  r.unmount();
});

test("modal: function children of container and content get the state, and `close` closes", async () => {
  let seen: Record<string, unknown> = {};
  const r = render(() => (
    <Modal defaultOpen>
      <Modal.Backdrop>
        <Modal.Container>
          {(state) => {
            seen = state as never;
            return <Modal.Dialog aria-label="Function">inside</Modal.Dialog>;
          }}
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  ));
  await flush();
  assert.equal(part("modal-dialog").textContent, "inside");
  assert.equal(typeof seen.isEntering, "function");
  assert.equal(typeof seen.isExiting, "function");
  r.unmount();

  const r2 = render(() => (
    <Modal defaultOpen>
      <Modal.Content closeButton={false} aria-label="Content">
        {({ close }) => (
          <button id="done" onClick={() => close()}>
            Done
          </button>
        )}
      </Modal.Content>
    </Modal>
  ));
  await flush();
  document.getElementById("done")!.click();
  await flush();
  await flush();
  assert.equal(document.querySelector("[role=dialog]"), null);
  r2.unmount();
});

test("modal: one inside another keeps its own size and scroll, and closing it leaves the outer one", async () => {
  const inner = signal(true);
  const r = render(() => (
    <Modal defaultOpen>
      <Modal.Content size="lg" scroll="outside" placement="top" aria-label="Outer">
        <Modal.Body id="outer-body">outer</Modal.Body>
        <Modal.Backdrop isOpen={inner}>
          <Modal.Container size="xs">
            <Modal.Dialog aria-label="Inner">
              <Modal.Body id="inner-body">inner</Modal.Body>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal.Content>
    </Modal>
  ));
  await flush();
  const dialogOf = (name: string) => document.querySelector<HTMLElement>(`[aria-label="${name}"]`);
  assert.match(dialogOf("Outer")!.className, /modal__dialog--scroll-outside modal__dialog--lg/);
  assert.equal(dialogOf("Outer")!.dataset.placement, "top");
  assert.match(dialogOf("Inner")!.className, /modal__dialog--scroll-inside modal__dialog--xs/);
  assert.equal(dialogOf("Inner")!.dataset.placement, "auto");
  assert.match(document.getElementById("outer-body")!.className, /scroll-outside/);
  assert.match(document.getElementById("inner-body")!.className, /scroll-inside/);
  inner.set(false);
  await flush();
  await flush();
  assert.equal(dialogOf("Inner"), null);
  assert.ok(dialogOf("Outer"));
  r.unmount();
});

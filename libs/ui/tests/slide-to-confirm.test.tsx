// DOM-target suite (happy-dom): `SlideToConfirm` with words and content of the app, and its state from outside.
// Fingers and motion: `libs/cdk/tests/slide-to-confirm.browser.test.tsx` and the ui-docs examples.
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { SlideToConfirm, useSlideToConfirm } = await import("../src/components/slide-to-confirm/index.ts");
type SlideToConfirmState = import("../src/components/slide-to-confirm/index.ts").SlideToConfirmState;

// Nothing flies here: a reduced motion page.
Object.assign(window, {
  matchMedia: (query: string) => ({ matches: query.includes("reduce"), media: query, addEventListener() {}, removeEventListener() {} }),
});
globalThis.matchMedia = (window as unknown as { matchMedia: typeof matchMedia }).matchMedia;

const wait = (ms = 40) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector: string) => document.querySelector(selector) as HTMLElement | null;
const words = (selector: string) => q(selector)?.textContent?.trim();
const thumb = () => q("[data-slide-thumb]")!;
const key = (name: string, target: HTMLElement = thumb()) =>
  target.dispatchEvent(
    new (window as unknown as { KeyboardEvent: typeof KeyboardEvent }).KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }),
  );

let shown: { unmount(): void } | undefined;
afterEach(() => {
  shown?.unmount();
  shown = undefined;
});

test("every word in another language, also those for the keys", async () => {
  shown = render(() => (
    <SlideToConfirm
      label="Zum Bezahlen schieben"
      labels={{
        action: "Bezahlen",
        done: "Bezahlt",
        error: (error) => `Fehler: ${(error as Error).message}`,
        waiting: "Bitte warten",
        value: (percent, isReady) => (isReady ? "Eingabetaste bestätigt" : `${percent} Prozent`),
      }}
      onConfirm={() => Promise.reject(new Error("offline"))}
    />
  ));
  assert.equal(thumb().getAttribute("aria-valuetext"), "0 Prozent");
  key("End");
  assert.equal(thumb().getAttribute("aria-valuetext"), "Eingabetaste bestätigt");
  key("Enter");
  assert.equal(words("[role=status]"), "Bitte warten");
  await wait(600);
  assert.equal(words("[role=status]"), "Fehler: offline");
  assert.equal(thumb().getAttribute("aria-label"), "Fehler: offline");
});

test("own content in the label, the action and the answer: it stays, a failure shows its words", async () => {
  let isBroken = true;
  const Percent = () => {
    const slide = useSlideToConfirm();
    return <output>{Math.round(slide.progress() * 100)}</output>;
  };
  let root: HTMLElement | undefined;
  shown = render(() => (
    <SlideToConfirm
      label="Slide to pay $48"
      hintIcon={null}
      doneIcon={<i class="stamp" />}
      ref={(element: HTMLElement) => (root = element)}
      onConfirm={() => (isBroken ? Promise.reject(new Error("no")) : undefined)}
    >
      <SlideToConfirm.Content>
        <SlideToConfirm.Label class="mine">
          Slide to pay <b>$48</b>
        </SlideToConfirm.Label>
        <SlideToConfirm.Action>
          <i class="logo" /> <Percent />
        </SlideToConfirm.Action>
        <SlideToConfirm.Thumb>{(slide) => <span>{slide.state()}</span>}</SlideToConfirm.Thumb>
      </SlideToConfirm.Content>
      <SlideToConfirm.Result>
        Thank <b>you</b>
      </SlideToConfirm.Result>
    </SlideToConfirm>
  ));
  assert.equal(root, q("[data-slide-to-confirm]"));
  assert.equal(q("[data-slide-hint]"), null);
  assert.equal(q("[data-slide-text]"), null);
  assert.equal(thumb().getAttribute("aria-label"), "Slide to pay $48");
  assert.ok(q("[data-slide-result] .stamp"));
  const bold = q(".mine b");
  key("End");
  assert.equal(words("output"), "100");
  assert.equal(q("[data-slide-letters]"), null);
  assert.equal(q(".mine b"), bold);
  key("Enter");
  await wait(600);
  assert.equal(words("[data-slide-text]"), "Failed. Slide to retry");
  assert.equal(words("[data-slide-thumb]"), "idle");
  isBroken = false;
  key("End");
  key("Enter");
  await wait(600);
  assert.equal(root!.dataset["state"], "done");
  assert.equal(words("[data-slide-result-label]"), "Thank you");
  assert.equal(words("[data-slide-thumb]"), "done");
});

test("a signal holds the state: the bar writes it, another choice starts it again, somebody else can finish it", async () => {
  const state = signal<SlideToConfirmState>("idle");
  const log: string[] = [];
  let calls = 0;
  shown = render(() => <SlideToConfirm label="Pay" state={state} onConfirm={() => calls++} onStateChange={(next) => log.push(next)} />);
  key("End");
  key("Enter");
  assert.equal(state(), "waiting");
  await wait(600);
  assert.equal(state(), "done");
  state.set("idle");
  await wait();
  assert.equal(q("[data-state]"), null);
  assert.equal(thumb().getAttribute("aria-valuenow"), "0");
  state.set("waiting");
  await wait();
  assert.equal(q("[data-slide-to-confirm]")!.dataset["state"], "waiting");
  state.set("done");
  await wait();
  assert.equal(words("[role=status]"), "Done");
  assert.deepEqual([log, calls], [["waiting", "done"], 1]);
});

test("done from the start, and buttons of the app in the answer keep their keys", async () => {
  const state = signal<SlideToConfirmState>("done");
  const Again = () => {
    const slide = useSlideToConfirm();
    return (
      <button type="button" id="again" onClick={slide.reset}>
        Again
      </button>
    );
  };
  shown = render(() => (
    <SlideToConfirm label="Pay" state={state}>
      <SlideToConfirm.Content />
      <SlideToConfirm.Result />
      <Again />
    </SlideToConfirm>
  ));
  await wait();
  assert.equal(q("[data-slide-to-confirm]")!.dataset["state"], "done");
  q("#again")!.click();
  assert.equal(state(), "idle");
  const isFree = key("Enter", q("#again")!);
  assert.equal(isFree, true);
});

test("a part outside says its name", () => {
  assert.throws(() => render(() => <SlideToConfirm.Thumb />), /SlideToConfirm\.Thumb outside SlideToConfirm/);
});

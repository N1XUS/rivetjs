// DOM-target suite: GeneratingFrame on the real engine: first render as on the server, progress, done, back to work, error
// and retry, one drawing kept in place, nothing scheduled at rest, cleanup. The clock is driven by hand (effect-clock.ts).
import { afterEach, expect, test } from "vitest";
import { installEffectClock } from "./effect-clock.ts";
import { FIRST_RENDER, partsOf } from "./generating-frame.markup.ts";
import { installOverlayDom } from "./install-overlay-dom.ts";

const win = installOverlayDom();
const clock = installEffectClock(win);
const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { GeneratingFrame, GeneratingFrameRoot, generatingFrameVariants } = await import("../src/components/generating-frame/index.ts");

const settle = async () => {
  for (let i = 0; i < 5; i++) await new Promise((resolve) => setTimeout(resolve, 0));
};
const part = (name: string) => document.querySelector<HTMLElement>(`[data-slot=generating-frame${name && `-${name}`}]`)!;
const bar = () => document.querySelector<HTMLElement>("[role=progressbar]");

let unmount: (() => void) | undefined;
const mount = async (view: () => unknown) => {
  unmount = render(view as never).unmount;
  await settle();
};
afterEach(() => {
  unmount?.();
  unmount = undefined;
  clock.isReduced = false;
});

test("exports and classes", () => {
  expect(GeneratingFrame.Root).toBe(GeneratingFrameRoot);
  expect(generatingFrameVariants().base()).toBe("generating-frame");
});

test("live props: the first render has the parts the server rendered, in every state", async () => {
  for (const state of ["generating", "done", "error"] as const) {
    const isDone = signal(state === "done");
    const status = signal<"active" | "error">(state === "error" ? "error" : "active");
    await mount(() => (
      <GeneratingFrame isDone={isDone()} status={status()}>
        <img src="/lake.jpg" alt="A lake" />
      </GeneratingFrame>
    ));
    expect(partsOf(document.body.innerHTML)).toEqual(FIRST_RENDER[state]);
    unmount!();
    unmount = undefined;
  }
});

test("progress moves the bar and the text; the drawing stays the same one", async () => {
  const progress = signal<number | undefined>(undefined);
  await mount(() => <GeneratingFrame progress={progress()}>x</GeneratingFrame>);
  expect(bar()!.hasAttribute("aria-valuenow")).toBe(false);
  expect(part("chip").textContent!.trim()).toBe("Drawing");
  clock.run(100);
  const canvas = part("field").querySelector("canvas");
  expect(canvas).not.toBe(null);
  progress.set(45);
  await settle();
  expect(bar()!.getAttribute("aria-valuenow")).toBe("45");
  expect(part("chip").textContent).toMatch(/Drawing 45\s?%/);
  expect(part("field").querySelector("canvas")).toBe(canvas);
});

test("label as a function gets the progress and names the bar", async () => {
  await mount(() => (
    <GeneratingFrame label={(progress) => (progress === undefined ? "Rendering" : `${progress} of 100 frames`)} progress={12}>
      x
    </GeneratingFrame>
  ));
  expect(part("chip").textContent).toContain("12 of 100 frames");
  expect(bar()!.getAttribute("aria-label")).toBe("Rendering");
});

test("done: announced once, content usable, then nothing is scheduled; back to work brings the field back", async () => {
  const isDone = signal(false);
  await mount(() => (
    <GeneratingFrame isDone={isDone()} doneLabel="Ready">
      x
    </GeneratingFrame>
  ));
  clock.run(200);
  expect(part("status").textContent).toBe("");
  expect(part("content").hasAttribute("inert")).toBe(true);
  isDone.set(true);
  await settle();
  expect(part("status").textContent).toBe("Ready");
  expect(part("content").hasAttribute("inert")).toBe(false);
  expect(bar()).toBe(null);
  clock.run(2500);
  expect(clock.pending).toBe(0);
  isDone.set(false);
  await settle();
  expect(clock.pending).toBe(1);
  expect(part("status").textContent).toBe("");
  expect(bar()).not.toBe(null);
});

test("finished from the start: no drawing until it works again", async () => {
  const isDone = signal(true);
  await mount(() => <GeneratingFrame isDone={isDone()}>x</GeneratingFrame>);
  expect(clock.pending).toBe(0);
  expect(part("field")).toBe(null);
  isDone.set(false);
  await settle();
  expect(part("field")).not.toBe(null);
  expect(clock.pending).toBe(1);
  expect(part("").hasAttribute("data-revealed")).toBe(true);
  clock.run(1500);
  expect(part("").hasAttribute("data-revealed")).toBe(false);
});

test("error: alert with the retry, the field comes to rest; retry goes on", async () => {
  const status = signal<"active" | "error">("active");
  await mount(() => (
    <GeneratingFrame
      progress={40}
      status={status()}
      retry={
        <button type="button" onClick={() => status.set("active")}>
          Again
        </button>
      }
    >
      x
    </GeneratingFrame>
  ));
  clock.run(200);
  status.set("error");
  await settle();
  expect(part("error").getAttribute("role")).toBe("alert");
  expect(part("error").textContent).toContain("This did not work");
  clock.run(5000);
  expect(clock.pending).toBe(0);
  part("error").querySelector("button")!.click();
  await settle();
  expect(part("error")).toBe(null);
  expect(clock.pending).toBe(1);
});

test("reduced motion: one still picture", async () => {
  clock.isReduced = true;
  await mount(() => <GeneratingFrame progress={40}>x</GeneratingFrame>);
  clock.run(100);
  expect(clock.pending).toBe(0);
  expect(part("field").querySelector("canvas")).not.toBe(null);
});

test("unmount stops the drawing", async () => {
  await mount(() => <GeneratingFrame>x</GeneratingFrame>);
  clock.run(100);
  expect(clock.pending).toBe(1);
  unmount!();
  unmount = undefined;
  expect(clock.pending).toBe(0);
});

test("label is live, as text and as a function", async () => {
  const label = signal<string | (() => string)>("Drawing");
  await mount(() => <GeneratingFrame label={label()}>x</GeneratingFrame>);
  label.set("Painting");
  await settle();
  expect(part("chip").textContent!.trim()).toBe("Painting");
  expect(bar()!.getAttribute("aria-label")).toBe("Painting");
});

test("the frame takes the focus when the retry button leaves with it, and leaves it alone elsewhere", async () => {
  const status = signal<"active" | "error">("error");
  await mount(() => (
    <div>
      <GeneratingFrame status={status()} retry={<button id="retry">Retry</button>}>
        x
      </GeneratingFrame>
      <button id="other">Other</button>
    </div>
  ));
  document.getElementById("retry")!.focus();
  status.set("active");
  await settle();
  expect(document.activeElement).toBe(part(""));
  status.set("error");
  await settle();
  document.getElementById("other")!.focus();
  status.set("active");
  await settle();
  expect(document.activeElement!.id).toBe("other");
});

test("own chip: a button beside our progress, or no chip; the end is still announced", async () => {
  const progress = signal(20);
  const isDone = signal(false);
  const cancelled: string[] = [];
  await mount(() => (
    <GeneratingFrame
      progress={progress()}
      isDone={isDone()}
      chip={(state) => (
        <>
          {state.defaultChildren()}
          <b>{`${state.progress()} ${state.isDone()}`}</b>
          <button type="button" onClick={() => cancelled.push("cancel")}>
            Cancel
          </button>
        </>
      )}
    />
  ));
  expect(bar()!.getAttribute("aria-valuenow")).toBe("20");
  progress.set(60);
  await settle();
  expect(bar()!.getAttribute("aria-valuenow")).toBe("60");
  expect(part("chip").querySelector("b")!.textContent).toBe("60 false");
  part("chip").querySelector("button")!.click();
  expect(cancelled).toEqual(["cancel"]);
  isDone.set(true);
  await settle();
  expect(part("status").textContent).toBe("Done");
  unmount!();
  await mount(() => <GeneratingFrame chip={null} progress={20} />);
  expect(part("chip")).toBe(null);
  expect(part("status")).not.toBe(null);
});

test("own error icon, or none", async () => {
  await mount(() => <GeneratingFrame status="error" errorIcon={<i id="own" />} />);
  expect(part("error").querySelector("[aria-hidden] > #own")).not.toBe(null);
  expect(part("error").querySelector("svg")).toBe(null);
  unmount!();
  await mount(() => <GeneratingFrame status="error" errorIcon={null} />);
  expect(part("error").querySelector("[aria-hidden]")).toBe(null);
});

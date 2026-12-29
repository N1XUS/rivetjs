// DOM suite: a button that starts in the middle of its work, and a status that turns round.
import { expect, test, vi } from "vitest";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
(window as unknown as { matchMedia: unknown }).matchMedia = (query: string) => ({ matches: query.includes("reduce") });
(globalThis as unknown as { matchMedia: unknown }).matchMedia = (window as unknown as { matchMedia: unknown }).matchMedia;
vi.mock("@rivetjs/cdk/live-announcer", { spy: true });
const announce = vi.mocked((await import("@rivetjs/cdk/live-announcer")).announce);
const { render, flush } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { ActionButton } = await import("../src/components/action-button/index.ts");
type Status = import("../src/components/action-button/index.ts").ActionButtonStatus;

const settle = async () => {
  for (let i = 0; i < 6; i++) await flush();
  await new Promise((done) => setTimeout(done, 20));
};

test("the first status is drawn at once, without an announcement", async () => {
  for (const [status, line, word] of [
    ["idle", null, "Save"],
    ["pending", "spin", "Working"],
    ["done", "check", "Done"],
    ["failed", null, "Try again"],
  ] as const) {
    const r = render(() => <ActionButton status={status}>Save</ActionButton>);
    await settle();
    expect(r.container.querySelector("svg")!.getAttribute("data-loader-line")).toBe(line);
    expect(r.container.querySelector("[data-slot=text-swap]")!.firstChild!.textContent).toBe(word);
    r.unmount();
  }
  expect(announce.mock.calls.filter(([text]) => text === "Done")).toEqual([]);
});

test("taken back while it works, then done: the line leaves and comes again, the end is said once in the words of now", async () => {
  const status = signal<Status>("pending");
  const doneLabel = signal("Saved");
  const r = render(() => (
    <ActionButton status={status()} doneLabel={doneLabel()}>
      Save
    </ActionButton>
  ));
  const line = () => r.container.querySelector("svg")!.getAttribute("data-loader-line");
  await settle();
  status.set("idle");
  await settle();
  expect(line()).toBe(null);
  status.set("pending");
  await settle();
  expect(line()).toBe("spin");
  doneLabel.set("All saved");
  status.set("done");
  await settle();
  expect(line()).toBe("check");
  doneLabel.set("Saved again");
  await settle();
  expect(announce.mock.calls.filter(([text]) => /saved/i.test(String(text)))).toEqual([["All saved", "polite"]]);
  r.unmount();
});

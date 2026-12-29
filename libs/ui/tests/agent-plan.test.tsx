// AgentPlan in the DOM (happy-dom): live steps keep their nodes, what is spoken, retry with focus, collapse.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();

const { signal } = await import("@rivetjs/reactivity");
const { render } = await import("@rivetjs/runtime/testing");
const { AgentPlan } = await import("../src/components/agent-plan/index.ts");
type Step = import("../src/components/agent-plan/index.ts").AgentPlanStep;

const W = window as unknown as { PointerEvent: typeof PointerEvent; MouseEvent: typeof MouseEvent };
const press = (el: Element) => {
  const init = { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", button: 0, width: 1, height: 1, isPrimary: true };
  el.dispatchEvent(new W.PointerEvent("pointerdown", init));
  el.dispatchEvent(new W.PointerEvent("pointerup", init));
  el.dispatchEvent(new W.MouseEvent("click", { bubbles: true, cancelable: true, button: 0, detail: 1 }));
};
const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));

const steps = (move: Partial<Step>, test: Step["status"] = "pending"): Step[] => [
  { id: "read", title: "Read the login code", status: "done" },
  { id: "move", title: "Move users", status: "running", steps: [{ id: "copy", title: "Copy rows", status: "running" }], ...move },
  { id: "test", title: "Run the tests", status: test },
];

test("agent-plan: a run updates in place, fails, is tried again and finishes", async () => {
  const list = signal<Step[]>(steps({}));
  const retried: string[] = [];
  const r = render(() => (
    <AgentPlan
      title="Move login to sessions"
      steps={list()}
      onRetry={(step) => {
        retried.push(step.id);
        list.set(steps({ status: "running" }));
      }}
    />
  ));
  const root = r.container.querySelector<HTMLElement>("[data-slot=agent-plan]")!;
  const items = [...root.querySelectorAll<HTMLElement>("[data-slot=agent-plan-item]:not([data-nested])")];
  const move = items[1]!;
  const count = () => root.querySelector("[data-slot=agent-plan-count]")!.querySelector<HTMLElement>("[data-words]")!.dataset.words;
  const live = move.querySelector<HTMLElement>("[aria-live=polite]")!;
  const mark = () => move.querySelector(".run-mark")!.getAttribute("data-status");
  const words = () => move.querySelector<HTMLElement>(".agent-plan__detail [data-words]")!.dataset.words;
  assert.equal(items.length, 3);
  assert.equal(count(), "1 of 3");
  assert.equal(live.textContent, "Move users Running");
  assert.equal(root.querySelectorAll("[aria-live]").length, 3, "sub-steps are not spoken");

  list.set(steps({ status: "failed", detail: "Lost connection after 8,200 rows" }));
  await wait();
  assert.equal(root.dataset.status, "failed");
  assert.equal(count(), "Needs you");
  assert.equal(live.textContent, "Move users Failed", "the detail is not part of the spoken text");
  assert.equal(root.querySelectorAll("[data-slot=agent-plan-item]:not([data-nested])")[1], move, "same node");
  assert.equal(mark(), "failed");
  const retry = [...move.querySelectorAll("button")].find((el) => el.textContent!.includes("Retry"))!;
  assert.equal(retry.closest("[inert]"), null);
  retry.focus();
  press(retry);
  await wait();
  assert.deepEqual(retried, ["move"]);
  assert.equal(document.activeElement, move);
  assert.ok(retry.closest("[inert]"), "Retry leaves with the failure");
  assert.equal(words(), "Lost connection after 8,200 rows", "the detail keeps its text while it folds away");

  list.set(steps({ status: "done" }, "done"));
  await wait();
  assert.equal(count(), "Done");
  assert.equal(root.querySelector("[role=progressbar]")!.getAttribute("aria-valuenow"), "3");
  assert.ok(move.querySelector("[data-nested]")!.closest("[inert]"), "sub-steps fold when the step is done");
  r.unmount();
});

test("agent-plan: the header folds the list", async () => {
  const r = render(() => <AgentPlan title="Plan" steps={steps({})} />);
  const header = r.container.querySelector<HTMLButtonElement>("button[aria-expanded]")!;
  assert.equal(header.getAttribute("aria-expanded"), "true");
  press(header);
  await wait();
  assert.equal(header.getAttribute("aria-expanded"), "false");
  r.unmount();
});

test("agent-plan: one step drawn by the app, the others as they were; a sub-step is tried again; bars fill by themselves", async () => {
  const list = signal<Step[]>([
    { id: "read", title: "Read the file", status: "done" },
    { id: "copy", title: "Copy the rows", status: "running", progress: 0.25 },
    {
      id: "check",
      title: "Check",
      status: "failed",
      steps: [
        { id: "a", title: "Left", status: "done" },
        { id: "b", title: "Right", status: "failed" },
      ],
    },
  ]);
  const retried: string[] = [];
  let stopped = 0;
  const r = render(() => (
    <AgentPlan.Root title="Import" steps={list()} onRetry={(step) => retried.push(step.id)}>
      <AgentPlan.Header
        action={
          <button type="button" id="stop" onClick={() => stopped++}>
            Stop
          </button>
        }
      />
      <AgentPlan.Progress />
      <AgentPlan.Content>
        <AgentPlan.List>
          {(step) =>
            step().id === "copy" ? (
              <AgentPlan.Item step={step()} marker={({ status, defaultChildren }) => <i data-mine={status()}>{defaultChildren()}</i>} action={<em>Slow</em>} />
            ) : (
              <AgentPlan.Item step={step()} />
            )
          }
        </AgentPlan.List>
      </AgentPlan.Content>
    </AgentPlan.Root>
  ));
  const root = r.container.querySelector<HTMLElement>("[data-slot=agent-plan]")!;
  const shares = () => [...root.querySelectorAll<HTMLElement>(".agent-plan__segment")].map((el) => el.style.getPropertyValue("--agent-plan-share"));
  assert.deepEqual(shares(), ["1", "0.25", "0.5"]);
  assert.equal(root.querySelector("[data-mine]")!.getAttribute("data-mine"), "running");
  assert.equal(root.querySelector("[data-mine] .run-mark")!.getAttribute("data-status"), "running");
  assert.equal(root.querySelectorAll("em").length, 1);
  const header = root.querySelector("button[aria-expanded]")!;
  assert.equal(header.querySelector("button"), null, "no button in a button");
  root.querySelector<HTMLElement>("#stop")!.click();
  assert.equal(stopped, 1);
  assert.equal(header.getAttribute("aria-expanded"), "true");
  const nested = [...root.querySelectorAll<HTMLElement>("[data-nested]")].find((el) => el.dataset.status === "failed")!;
  press(nested.querySelector("button")!);
  await wait();
  assert.deepEqual(retried, ["b"]);
  list.update((steps) => steps.map((step) => (step.id === "copy" ? { ...step, status: "done" } : step)));
  await wait();
  assert.deepEqual(shares(), ["1", "1", "0.5"]);
  assert.equal(root.querySelector("[data-mine]")!.getAttribute("data-mine"), "done");
  r.unmount();
});

test("agent-plan: sub-steps keep their elements while the plan goes on", async () => {
  const list = signal<Step[]>(steps({}));
  const r = render(() => <AgentPlan title="Move login to sessions" steps={list()} />);
  const copy = r.container.querySelector("[data-nested]")!;
  assert.equal(copy.getAttribute("data-status"), "running");
  list.set(
    steps({
      steps: [
        { id: "copy", title: "Copy rows", status: "done" },
        { id: "check", title: "Check the counts", status: "running" },
      ],
    }),
  );
  await wait();
  assert.ok(r.container.querySelector("[data-nested]") === copy, "the same element");
  assert.equal(copy.getAttribute("data-status"), "done");
  assert.equal(r.container.querySelectorAll("[data-nested]").length, 2);
  r.unmount();
});

// `ChatTool` and `ChatToolGroup` in happy-dom: asking, answering, live state, parts.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const { ChatTool, ChatToolRoot, ChatToolGroup, ChatToolGroupRoot } = await import("../src/components/chat-tool/index.ts");
const W = window as unknown as {
  PointerEvent: typeof PointerEvent;
  MouseEvent: typeof MouseEvent;
  KeyboardEvent: typeof KeyboardEvent;
  Event: typeof Event;
  InputEvent: typeof InputEvent;
};
const press = (el: Element) => {
  const o = { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", button: 0, width: 1, height: 1, isPrimary: true };
  el.dispatchEvent(new W.PointerEvent("pointerdown", o));
  el.dispatchEvent(new W.PointerEvent("pointerup", o));
  el.dispatchEvent(new W.MouseEvent("click", { bubbles: true, cancelable: true, button: 0, detail: 1 }));
};
const flush = () => new Promise((r) => setTimeout(r, 20));

test("chat-tool: exports", () => {
  assert.equal(ChatTool, ChatToolRoot);
  assert.equal(ChatToolGroup, ChatToolGroupRoot);
});

test("chat-tool: approval", () => {
  const calls: string[] = [];
  const r = render(() => (
    <ChatTool
      toolName="deploy"
      state="requires-action"
      argsText='{"env": "prod"'
      onApprove={() => calls.push("approve")}
      onReject={() => calls.push("reject")}
    />
  ));
  assert.match(r.container.querySelector(".chat-tool__args code")!.textContent!, /"env": "prod"/);
  const buttons = [...r.container.querySelectorAll(".chat-tool__approval-actions button")];
  press(buttons[0]!);
  press(buttons[1]!);
  assert.deepEqual(calls, ["reject", "approve"]);
  r.unmount();
});

test("chat-tool: Approval isDisabled / isPending, value or accessor, live", async () => {
  const { signal } = await import("@rivetjs/reactivity");
  const offline = signal(true);
  const pending = signal(false);
  const calls: string[] = [];
  const r = render(() => (
    <ChatTool.Approval isDisabled={offline} isPending={pending()} onApprove={() => calls.push("approve")} onReject={() => calls.push("reject")} />
  ));
  const [reject, approve] = [...r.container.querySelectorAll("button")] as [HTMLButtonElement, HTMLButtonElement];
  press(reject);
  press(approve);
  assert.deepEqual(calls, []);
  offline.set(false);
  await flush();
  pending.set(true);
  await flush();
  press(reject);
  press(approve);
  assert.deepEqual(calls, []);
  pending.set(false);
  await flush();
  press(approve);
  assert.deepEqual(calls, ["approve"]);
  r.unmount();
});

test("chat-tool: composable", () => {
  const r = render(() => (
    <ChatTool state="output-error" toolName="x" defaultExpanded>
      <ChatTool.Trigger>
        <ChatTool.StatusIcon />
        Custom
      </ChatTool.Trigger>
      <ChatTool.Content>
        <ChatTool.Error>Nope</ChatTool.Error>
      </ChatTool.Content>
    </ChatTool>
  ));
  assert.equal(r.container.querySelector("[data-slot=chat-tool-status-icon]")!.getAttribute("aria-label"), "Failed");
  assert.equal(r.container.querySelector("[role=alert]")!.textContent, "Nope");
  r.unmount();
});

test("chat-tool: asks, folds with the answer and goes on in its line", async () => {
  const { signal } = await import("@rivetjs/reactivity");
  type State = "requires-action" | "input-available" | "output-available" | "output-error" | "output-denied";
  const state = signal<State>("input-available");
  const count = signal(0);
  const changes: boolean[] = [];
  const r = render(() => (
    <ChatTool
      state={state()}
      title={state() === "requires-action" ? "Delete old exports?" : `Deleted ${count()} of 214`}
      detail={`${count()} MB`}
      facts={[{ label: "From", value: "/tmp/exports" }]}
      errorText="Disk is locked."
      isDestructive
      labels={{ approve: "Delete", reject: "Keep them", denied: "Kept" }}
      onExpandedChange={(isOpen) => changes.push(isOpen)}
      onApprove={() => state.set("input-available")}
      onReject={() => state.set("output-denied")}
    />
  ));
  document.body.append(r.container);
  const trigger = r.container.querySelector("[data-slot=chat-tool-trigger]") as HTMLElement;
  const buttons = () => [...r.container.querySelectorAll<HTMLButtonElement>("[data-slot=chat-tool-approval] button")];
  const isOpen = () => trigger.getAttribute("aria-expanded");
  assert.equal(isOpen(), "false");
  assert.equal(buttons().length, 0, "nothing to answer yet");
  state.set("requires-action");
  await flush();
  assert.equal(isOpen(), "true");
  assert.deepEqual(
    buttons().map((button) => button.textContent),
    ["Keep them", "Delete"],
  );
  assert.match(r.container.querySelector("dl")!.textContent!, /From.*\/tmp\/exports/s);
  const first = buttons()[1]!;
  first.focus();
  press(first);
  await flush();
  assert.equal(isOpen(), "false");
  assert.equal(document.activeElement === trigger, true, "focus does not go away with the buttons");
  assert.equal(first.isConnected && first.closest("[inert]") !== null, true, "the buttons fold, they are not taken away");
  count.set(23);
  await flush();
  assert.equal(r.container.querySelector("[data-slot=chat-tool-title] [data-words]")!.getAttribute("data-words"), "Deleted 23 of 214");
  assert.equal(r.container.querySelector("[data-slot=chat-tool-detail]")!.getAttribute("data-words"), "23 MB");
  state.set("output-error");
  await flush();
  assert.equal(r.container.querySelector("[role=alert]")!.textContent, "Disk is locked.");
  state.set("requires-action");
  await flush();
  press(buttons()[0]!);
  await flush();
  assert.equal(r.container.querySelector("[role=img]")!.getAttribute("aria-label"), "Kept");
  assert.equal(r.container.querySelector(".run-mark")!.getAttribute("data-status"), "stopped");
  assert.deepEqual(changes, [true, false, true, false]);
  r.unmount();
  (r.container as HTMLElement).remove();
});

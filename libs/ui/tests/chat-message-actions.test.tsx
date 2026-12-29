// DOM-target suite (happy-dom): `ChatMessageActions` (Rivet-authored; feature set inspired by HeroUI Pro's public
// ChatMessageActions docs): group, icon-only action defaults + onPress, Copy writes the clipboard (text value / accessor),
// shows the check (`data-copied`) with the copied label, resets after the timeout, `onCopy` result.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const { ChatMessageActions, ChatMessageActionsRoot } = await import("../src/components/chat-message-actions/index.ts");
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

const written: string[] = [];
Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t: string) => void written.push(t) } });

test("chat-message-actions: exports", () => {
  assert.equal(ChatMessageActions, ChatMessageActionsRoot);
  assert.equal(ChatMessageActions.Root, ChatMessageActionsRoot);
});

test("chat-message-actions: action press + copy feedback", async () => {
  let retried = 0;
  const copied: boolean[] = [];
  let text = "first";
  const r = render(() => (
    <ChatMessageActions aria-label="Answer actions">
      <ChatMessageActions.Copy text={() => text} onCopy={(ok) => copied.push(ok)} />
      <ChatMessageActions.Action aria-label="Retry" onPress={() => retried++}>
        r
      </ChatMessageActions.Action>
    </ChatMessageActions>
  ));
  const group = r.container.querySelector("[role=group]")!;
  assert.equal(group.getAttribute("aria-label"), "Answer actions");
  const retry = r.container.querySelector("[aria-label=Retry]") as HTMLElement;
  assert.match(retry.className, /button--ghost/);
  assert.match(retry.className, /button--icon-only/);
  press(retry);
  assert.equal(retried, 1);
  const copy = r.container.querySelector("[data-copy-button]") as HTMLElement;
  text = "second";
  press(copy);
  await flush();
  assert.deepEqual(written, ["second"]);
  assert.deepEqual(copied, [true]);
  assert.equal(copy.getAttribute("data-copied"), "true");
  assert.equal(copy.getAttribute("aria-label"), "Copied");
  r.unmount();
  void window;
});

test("chat-message-actions: a refused copy shows it and selects the message", async () => {
  const { ChatMessage } = await import("../src/components/chat-message/index.ts");
  const copied: boolean[] = [];
  const clipboard = navigator.clipboard;
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => Promise.reject(new Error("refused")) } });
  document.execCommand = (() => false) as never;
  const r = render(() => (
    <ChatMessage.Assistant>
      <ChatMessage.Content>The answer</ChatMessage.Content>
      <ChatMessageActions>
        <ChatMessageActions.Copy text="The answer" onCopy={(ok) => copied.push(ok)} />
      </ChatMessageActions>
    </ChatMessage.Assistant>
  ));
  document.body.append(r.container);
  const copy = r.container.querySelector("[data-copy-button]") as HTMLElement;
  press(copy);
  await new Promise((done) => setTimeout(done, 90));
  assert.deepEqual(copied, [false]);
  assert.equal(copy.getAttribute("data-copy-failed"), "true");
  assert.equal(copy.hasAttribute("data-copied"), false);
  assert.equal(copy.querySelectorAll("svg[data-copy-alert]").length, 1);
  assert.equal(document.getSelection()!.toString(), "The answer");
  assert.equal(document.querySelector('[data-rv-announcer="polite"]')!.textContent, "Couldn’t copy, text selected");
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: clipboard });
  // The next copy works and takes the alert away.
  press(copy);
  await flush();
  assert.equal(copy.getAttribute("data-copied"), "true");
  assert.equal(copy.hasAttribute("data-copy-failed"), false);
  assert.equal(copy.querySelector("[data-copy-alert]"), null);
  r.unmount();
  (r.container as Element).remove();
});

test("chat-message-actions: feedback says up or down, a second press takes it back", async () => {
  const said: unknown[] = [];
  const r = render(() => (
    <ChatMessageActions>
      <ChatMessageActions.Feedback onChange={(value) => said.push(value)} labels={{ up: "Helped" }} />
    </ChatMessageActions>
  ));
  const group = r.container.querySelector("[data-slot=chat-message-feedback]")!;
  const [up, down] = group.querySelectorAll("button");
  assert.equal(up!.getAttribute("aria-label"), "Helped");
  assert.equal(down!.getAttribute("aria-label"), "Bad answer");
  press(up!);
  await flush();
  assert.equal(group.getAttribute("data-value"), "up");
  assert.equal(up!.getAttribute("aria-pressed"), "true");
  assert.equal(down!.getAttribute("aria-pressed"), "false");
  press(up!);
  await flush();
  assert.equal(group.hasAttribute("data-value"), false);
  press(down!);
  await flush();
  assert.equal(JSON.stringify(said), '["up",null,"down"]');
  r.unmount();
});

test("chat-message-actions: feedback follows a signal of the app both ways", async () => {
  const { signal } = await import("@rivetjs/reactivity");
  const value = signal<"up" | "down" | null>("down");
  const r = render(() => <ChatMessageActions.Feedback value={value} />);
  const group = r.container.querySelector("[data-slot=chat-message-feedback]")!;
  assert.equal(group.getAttribute("data-value"), "down");
  value.set(null);
  await flush();
  assert.equal(group.hasAttribute("data-value"), false);
  press(group.querySelector("button")!);
  await flush();
  assert.equal(value(), "up");
  r.unmount();
});

// DOM-target suite (happy-dom): `PromptInput` (Rivet-authored; feature set inspired by HeroUI Pro's public PromptInput
// docs): exports + nested Queue parts, typing writes the value (onValueChange), Send enables with text, Enter submits the
// text and clears an uncontrolled composer, Shift+Enter does not submit, IME Enter ignored, status accessor → stop label
// + onStop, lockInputOnRun disables the textarea while streaming.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { PromptInput, PromptInputRoot } = await import("../src/components/prompt-input/index.ts");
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

const type = (el: HTMLTextAreaElement, value: string) => {
  el.value = value;
  el.dispatchEvent(new W.Event("input", { bubbles: true }));
};
const key = (el: Element, k: string, init: KeyboardEventInit = {}) => {
  const event = new W.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(event);
  return event;
};

test("prompt-input: exports", () => {
  assert.equal(PromptInput, PromptInputRoot);
  assert.equal(typeof PromptInput.Queue.Item.Remove, "function");
  assert.equal(typeof PromptInput.Queue.List, "function");
});

test("prompt-input: PromptInputQueueReorder drag list; Alt+Arrow keys reorder, focus stays (PRO-LAST)", async () => {
  const { For } = await import("@rivetjs/runtime/dom");
  const { PromptInputQueueReorder } = await import("../src/components/prompt-input-queue-reorder/index.ts");
  const queue = signal([
    { id: 1, text: "one" },
    { id: 2, text: "two" },
    { id: 3, text: "three" },
  ]);
  const seen: number[][] = [];
  const { container, unmount } = render(() => (
    <PromptInput>
      <PromptInput.Queue>
        <PromptInputQueueReorder.List
          values={queue()}
          onReorder={(next) => {
            seen.push(next.map((q) => q.id));
            queue.set(next);
          }}
        >
          <For each={queue} by={(q: { id: number; text: string }) => q.id}>
            {(item: () => { id: number; text: string }) => (
              <PromptInputQueueReorder.Item value={item()}>
                <PromptInput.Queue.Item.Content>{item().text}</PromptInput.Queue.Item.Content>
              </PromptInputQueueReorder.Item>
            )}
          </For>
        </PromptInputQueueReorder.List>
      </PromptInput.Queue>
    </PromptInput>
  ));
  await flush();
  const list = container.querySelector('[data-slot="prompt-input-queue-list"]')!;
  assert.equal(list.getAttribute("data-reorderable"), "true");
  assert.match(list.className, /cdk-drop-list/);
  const texts = () => [...container.querySelectorAll('[data-slot="prompt-input-queue-item"]')].map((el) => el.textContent);
  assert.deepEqual(texts(), ["one", "two", "three"]);
  const first = container.querySelector<HTMLElement>('[data-slot="prompt-input-queue-item"]')!;
  assert.match(first.className, /cdk-drag/);
  assert.equal(first.getAttribute("tabindex"), "0");
  first.focus();
  const key = (el: Element, k: string, altKey = true) => el.dispatchEvent(new W.KeyboardEvent("keydown", { key: k, altKey, bubbles: true, cancelable: true }));
  key(first, "ArrowDown", false);
  await flush();
  assert.deepEqual(seen, []);
  key(first, "ArrowDown");
  await flush();
  assert.deepEqual(seen, [[2, 1, 3]]);
  assert.deepEqual(texts(), ["two", "one", "three"]);
  assert.equal(document.activeElement, first);
  key(first, "ArrowUp");
  await flush();
  key(container.querySelector('[data-slot="prompt-input-queue-item"]')!, "ArrowUp");
  await flush();
  assert.deepEqual(seen, [
    [2, 1, 3],
    [1, 2, 3],
  ]);
  assert.deepEqual(texts(), ["one", "two", "three"]);
  unmount();
});

test("prompt-input: plain Queue.List has no drag markup", async () => {
  const { container, unmount } = render(() => (
    <PromptInput.Queue>
      <PromptInput.Queue.List>
        <PromptInput.Queue.Item>
          <PromptInput.Queue.Item.Content>one</PromptInput.Queue.Item.Content>
        </PromptInput.Queue.Item>
      </PromptInput.Queue.List>
    </PromptInput.Queue>
  ));
  await flush();
  const list = container.querySelector('[data-slot="prompt-input-queue-list"]')!;
  assert.equal(list.getAttribute("class"), "prompt-input__queue-list");
  assert.equal(list.hasAttribute("data-reorderable"), false);
  assert.equal(container.querySelector('[data-slot="prompt-input-queue-item"]')!.hasAttribute("tabindex"), false);
  unmount();
});

test("prompt-input: type, Enter submits, clears", async () => {
  const values: string[] = [];
  const submitted: string[] = [];
  const r = render(() => (
    <PromptInput onValueChange={(v) => values.push(v)} onSubmit={(v) => submitted.push(v)}>
      <PromptInput.Shell>
        <PromptInput.TextArea />
        <PromptInput.Send />
      </PromptInput.Shell>
    </PromptInput>
  ));
  const textarea = r.container.querySelector("textarea")!;
  const send = r.container.querySelector("[data-slot=prompt-input-send]") as HTMLButtonElement;
  assert.equal(send.disabled, true);
  type(textarea, "Hello");
  await flush();
  assert.deepEqual(values, ["Hello"]);
  assert.equal(send.disabled, false);
  assert.equal(key(textarea, "Enter", { shiftKey: true }).defaultPrevented, false);
  assert.equal(key(textarea, "Enter", { isComposing: true }).defaultPrevented, false);
  assert.deepEqual(submitted, []);
  assert.equal(key(textarea, "Enter").defaultPrevented, true);
  await flush();
  assert.deepEqual(submitted, ["Hello"]);
  assert.equal(textarea.value, "");
  assert.equal(send.disabled, true);
  r.unmount();
});

test("prompt-input: run status → stop", async () => {
  const status = signal<"ready" | "streaming">("ready");
  let stopped = 0;
  const submitted: string[] = [];
  const r = render(() => (
    <PromptInput status={() => status()} defaultValue="Go" onSubmit={(v) => submitted.push(v)} onStop={() => stopped++}>
      <PromptInput.TextArea />
      <PromptInput.Send />
    </PromptInput>
  ));
  const textarea = r.container.querySelector("textarea")!;
  const send = r.container.querySelector("[data-slot=prompt-input-send]") as HTMLElement;
  assert.equal(send.getAttribute("aria-label"), "Send message");
  status.set("streaming");
  await flush();
  assert.equal(send.getAttribute("aria-label"), "Stop generating");
  assert.equal(send.getAttribute("data-status"), "streaming");
  assert.equal(textarea.disabled, true);
  press(send);
  assert.equal(stopped, 1);
  assert.deepEqual(submitted, []);
  status.set("ready");
  await flush();
  assert.equal(textarea.disabled, false);
  press(send);
  assert.deepEqual(submitted, ["Go"]);
  r.unmount();
});

test("prompt-input: Send honours isDisabled as a value and as an accessor; a disabled composer disables its Action, not other toolbar items", async () => {
  const off = signal(true);
  const a = render(() => (
    <PromptInput value="hello">
      <PromptInput.Send isDisabled={off} />
    </PromptInput>
  ));
  const send = () => a.container.querySelector<HTMLButtonElement>('[data-slot="prompt-input-send"]')!;
  assert.equal(send().disabled, true);
  off.set(false);
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(send().disabled, false);
  a.unmount();
  const b = render(() => (
    <PromptInput isDisabled>
      <PromptInput.Toolbar>
        <PromptInput.Action aria-label="Add" />
        <button id="chip" />
      </PromptInput.Toolbar>
    </PromptInput>
  ));
  assert.equal(b.container.querySelector<HTMLButtonElement>('[data-slot="prompt-input-action"]')!.disabled, true);
  assert.equal(b.container.querySelector<HTMLButtonElement>("#chip")!.disabled, false);
  b.unmount();
});

test("prompt-input: a live placeholder follows its signal, in the field and in the default name", async () => {
  const listening = signal(false);
  const r = render(() => (
    <PromptInput>
      <PromptInput.TextArea placeholder={listening() ? "Listening…" : "Ask anything"} />
    </PromptInput>
  ));
  const field = r.container.querySelector("textarea")!;
  assert.equal(field.getAttribute("placeholder"), "Ask anything");
  listening.set(true);
  await flush();
  assert.equal(field.getAttribute("placeholder"), "Listening…");
  assert.equal(field.getAttribute("aria-label"), "Listening…");
  r.unmount();
});

test("prompt-input: flight gets the composer before onSubmit, from Enter and from Send; a compact composer goes back to one row", async () => {
  const seen: string[] = [];
  const { container, unmount } = render(() => (
    <PromptInput
      layout="compact"
      flight={(composer) => seen.push(`flight ${(composer as HTMLElement).dataset.slot} ${composer.querySelector("textarea")!.value}`)}
      onSubmit={(text) => seen.push(text)}
    >
      <PromptInput.Shell>
        <PromptInput.TextArea />
        <PromptInput.Send />
      </PromptInput.Shell>
    </PromptInput>
  ));
  const root = container.querySelector("[data-slot=prompt-input]")!;
  const field = container.querySelector("textarea")!;
  type(field, "a\nb");
  await flush();
  assert.equal(root.hasAttribute("data-expanded"), true);
  key(field, "Enter");
  await flush();
  assert.equal(root.hasAttribute("data-expanded"), false);
  type(field, "c");
  await flush();
  press(container.querySelector("[data-slot=prompt-input-send]")!);
  await flush();
  key(field, "Enter");
  assert.deepEqual(seen, ["flight prompt-input a\nb", "a\nb", "flight prompt-input c", "c"]);
  unmount();
});

test("prompt-input: handlers of the app run first and can refuse a key", async () => {
  const seen: string[] = [];
  const submitted: string[] = [];
  const r = render(() => (
    <PromptInput defaultValue="Go" onSubmit={(v) => submitted.push(v)} style={{ color: "red" }}>
      <PromptInput.TextArea
        onKeyDown={(event: KeyboardEvent) => {
          seen.push(event.key);
          if (seen.length === 1) event.preventDefault();
        }}
      />
    </PromptInput>
  ));
  const root = r.container.querySelector("[data-slot=prompt-input]") as HTMLElement;
  assert.equal(root.style.getPropertyValue("--prompt-input-max-height"), "240px");
  assert.equal(root.style.color, "red");
  const field = r.container.querySelector("textarea")!;
  key(field, "Enter");
  assert.equal(submitted.length, 0);
  key(field, "Enter");
  assert.equal(submitted.join(), "Go");
  r.unmount();
});

test("prompt-input: files in the row", async () => {
  const files = signal([{ id: 1, name: "a.pdf" }]);
  const r = render(() => (
    <PromptInput>
      <PromptInput.Attachments items={files()}>{(file: { name: string }) => <span>{file.name}</span>}</PromptInput.Attachments>
    </PromptInput>
  ));
  const list = r.container.querySelector("[data-attachment-list]")!;
  const first = list.firstElementChild;
  files.set([...files(), { id: 2, name: "b.png" }]);
  await flush();
  assert.equal(list.textContent, "a.pdfb.png");
  assert.ok(list.firstElementChild === first);
  r.unmount();
});

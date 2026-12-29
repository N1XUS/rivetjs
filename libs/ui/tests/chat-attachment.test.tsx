// DOM-target suite (happy-dom): `ChatAttachment` / `ChatAttachmentInput` (Rivet-authored; feature set inspired by HeroUI
// Pro's public ChatAttachment docs): helpers, remove press, file input change → onFilesSelected (accept filter), trigger
// opens the input, drag over a dropzone marks it, drop delivers the files.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const mod = await import("../src/components/chat-attachment/index.ts");
const { ChatAttachment, ChatAttachmentInput, inferChatAttachmentFileKind, formatChatAttachmentSize } = mod;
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

test("chat-attachment: helpers", () => {
  assert.equal(inferChatAttachmentFileKind("application/pdf"), "pdf");
  assert.equal(inferChatAttachmentFileKind(undefined, "data.csv"), "spreadsheet");
  assert.equal(inferChatAttachmentFileKind("", "a.tsx"), "code");
  assert.equal(inferChatAttachmentFileKind("image/png"), "image");
  assert.equal(inferChatAttachmentFileKind(undefined, "x.bin"), "generic");
  assert.equal(formatChatAttachmentSize(512), "512 B");
  assert.equal(formatChatAttachmentSize(1536), "1.5 KB");
  assert.equal(formatChatAttachmentSize(25 * 1024 * 1024), "25 MB");
  assert.equal(formatChatAttachmentSize(undefined), "");
});

test("chat-attachment: remove", () => {
  let removed = 0;
  const r = render(() => <ChatAttachment name="a.txt" size={10} onRemove={() => removed++} />);
  press(r.container.querySelector("[aria-label='Remove a.txt']")!);
  assert.equal(removed, 1);
  r.unmount();
});

test("chat-attachment-input: pick + drop", () => {
  const got: string[][] = [];
  const r = render(() => (
    <ChatAttachmentInput accept="image/*" onFilesSelected={(files) => got.push(files.map((f) => f.name))}>
      <ChatAttachmentInput.Dropzone>
        <ChatAttachmentInput.Trigger />
      </ChatAttachmentInput.Dropzone>
    </ChatAttachmentInput>
  ));
  const input = r.container.querySelector("input[type=file]") as HTMLInputElement;
  let clicked = 0;
  input.click = () => void clicked++;
  press(r.container.querySelector("[aria-label='Attach files']")!);
  assert.equal(clicked, 1);
  const F = (window as unknown as { File: typeof File }).File;
  const files = [new F(["x"], "a.png", { type: "image/png" }), new F(["y"], "b.pdf", { type: "application/pdf" })];
  Object.defineProperty(input, "files", { configurable: true, value: files });
  input.dispatchEvent(new W.Event("change", { bubbles: true }));
  assert.deepEqual(got, [["a.png"]]);
  const zone = r.container.querySelector("[data-chat-dropzone]")!;
  const drag = (type: string) => {
    const event = new W.Event(type, { bubbles: true, cancelable: true }) as DragEvent;
    Object.defineProperty(event, "dataTransfer", { value: { types: ["Files"], files, dropEffect: "none" } });
    zone.dispatchEvent(event);
    return event;
  };
  assert.equal(drag("dragover").defaultPrevented, true);
  assert.equal(zone.getAttribute("data-drop-target"), "true");
  drag("drop");
  assert.equal(zone.getAttribute("data-drop-target"), null);
  assert.deepEqual(got, [["a.png"], ["a.png"]]);
  r.unmount();
});

test("chat-attachment-input: a live isDisabled follows the value (drop, picker, data-disabled)", async () => {
  const { signal } = await import("@rivetjs/reactivity");
  const busy = signal(false);
  const got: string[][] = [];
  const r = render(() => (
    <ChatAttachmentInput isDisabled={busy()} onFilesSelected={(files) => got.push(files.map((f) => f.name))}>
      <ChatAttachmentInput.Dropzone>
        <ChatAttachmentInput.Trigger />
      </ChatAttachmentInput.Dropzone>
    </ChatAttachmentInput>
  ));
  const root = r.container.querySelector("[data-chat-attachment-input]")!;
  const input = r.container.querySelector("input[type=file]") as HTMLInputElement;
  const zone = r.container.querySelector("[data-chat-dropzone]")!;
  const F = (window as unknown as { File: typeof File }).File;
  const files = [new F(["x"], "a.png", { type: "image/png" })];
  const drop = () => {
    const event = new W.Event("drop", { bubbles: true, cancelable: true }) as DragEvent;
    Object.defineProperty(event, "dataTransfer", { value: { types: ["Files"], files, dropEffect: "none" } });
    zone.dispatchEvent(event);
  };
  drop();
  assert.deepEqual(got, [["a.png"]]);
  busy.set(true);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(root.getAttribute("data-disabled"), "true");
  assert.equal(input.disabled, true);
  drop();
  assert.deepEqual(got, [["a.png"]], "a disabled input ignores the drop");
  busy.set(false);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(root.hasAttribute("data-disabled"), false);
  drop();
  assert.deepEqual(got, [["a.png"], ["a.png"]]);
  r.unmount();
});

test("chat-attachment-group: files from items keep their elements when one goes", async () => {
  const { signal } = await import("@rivetjs/reactivity");
  const { ChatAttachmentGroup } = mod;
  const files = signal([{ name: "a.pdf" }, { name: "b.png" }, { name: "c.csv" }]);
  const r = render(() => (
    <ChatAttachmentGroup items={files()}>{(file: { name: string }) => <ChatAttachment name={file.name} size={10} />}</ChatAttachmentGroup>
  ));
  const names = () => [...r.container.querySelectorAll("[data-slot=chat-attachment]")].map((el) => el.textContent);
  assert.equal(names().join(), "a.pdf,b.png,c.csv");
  const last = r.container.querySelectorAll("[data-slot=chat-attachment]")[2]!;
  files.set([files()[0]!, files()[2]!]);
  await flush();
  assert.equal(names().join(), "a.pdf,c.csv");
  assert.ok(r.container.querySelectorAll("[data-slot=chat-attachment]")[1] === last);
  assert.equal(last.getAttribute("data-flight-piece"), "c.csv");
  r.unmount();
});

test("chat-attachment-group: with the keyboard the next file takes the focus of the one that goes, then the field does", async () => {
  const { signal } = await import("@rivetjs/reactivity");
  const { PromptInput } = await import("../src/components/prompt-input/index.ts");
  const files = signal(["a.pdf", "b.png", "c.csv"].map((name) => ({ name })));
  const drop = (name: string) => files.set(files().filter((file) => file.name !== name));
  const r = render(() => (
    <PromptInput>
      <PromptInput.Attachments items={files()}>
        {(file: { name: string }) => <ChatAttachment name={file.name} onRemove={() => drop(file.name)} />}
      </PromptInput.Attachments>
      <PromptInput.TextArea />
    </PromptInput>
  ));
  const button = (name: string) => r.container.querySelector<HTMLElement>(`[aria-label="Remove ${name}"]`)!;
  const held = () => document.activeElement?.getAttribute("aria-label");
  for (const [gone, next] of [
    ["b.png", "Remove c.csv"],
    ["c.csv", "Remove a.pdf"],
  ] as const) {
    button(gone).focus();
    drop(gone);
    await flush();
    assert.equal(held(), next);
  }
  drop("a.pdf");
  await flush();
  assert.equal(document.activeElement?.tagName, "TEXTAREA");
  r.unmount();
});

test("chat-attachment: a card shows the size, a chip does not", () => {
  const r = render(() => (
    <>
      <ChatAttachment name="a.pdf" size={1536} />
      <ChatAttachment name="b.pdf" size={1536} layout="card" />
    </>
  ));
  const [chip, card] = r.container.querySelectorAll("[data-slot=chat-attachment]");
  assert.equal(chip!.textContent, "a.pdf");
  assert.equal(card!.textContent, "b.pdf1.5 KB");
  r.unmount();
});

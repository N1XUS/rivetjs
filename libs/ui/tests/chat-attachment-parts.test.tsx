// `ChatAttachment` parts in happy-dom: what a file is drawn as, an upload that goes on, files dragged over a field that is switched off.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { ChatAttachment, ChatAttachmentGroup, ChatAttachmentInput, inferChatAttachmentFileKind, formatChatAttachmentSize } =
  await import("../src/components/chat-attachment/index.ts");
const W = window as unknown as { Event: typeof Event; File: typeof File };
const flush = () => new Promise((r) => setTimeout(r, 20));

test("chat-attachment: every type by MIME type first, then by the ending", () => {
  const cases: [string | undefined, string | undefined, string][] = [
    ["VIDEO/mp4", "a.pdf", "video"],
    ["audio/mpeg", undefined, "audio"],
    ["application/zip", undefined, "archive"],
    ["application/vnd.ms-excel", undefined, "spreadsheet"],
    ["text/csv", "a.txt", "spreadsheet"],
    ["application/json", undefined, "code"],
    ["text/plain", "a.ts", "document"],
    ["application/octet-stream", "A.TAR", "archive"],
    [undefined, "a.MOV", "video"],
    [undefined, "a.heic", "image"],
    [undefined, "a.yml", "code"],
    [undefined, "a.key", "document"],
    [undefined, "a.opus", "audio"],
    [undefined, undefined, "generic"],
  ];
  for (const [type, name, kind] of cases) assert.equal(inferChatAttachmentFileKind(type, name), kind, `${type} ${name}`);
  assert.deepEqual([0, 1023, 10240, -1, NaN, 5 * 1024 ** 4].map(formatChatAttachmentSize), ["0 B", "1023 B", "10 KB", "", "", "5120 GB"]);
});

test("chat-attachment: picture, film and file, as chip and as card", () => {
  const { container, unmount } = render(() => (
    <>
      <ChatAttachment name="a.png" src="/a.png" size={2048} layout="card" />
      <ChatAttachment name="b.mp4" src="/b.mp4" />
      <ChatAttachment name="c.png" layout="card" />
      <ChatAttachment name="d.bin" mediaType="audio" />
      <ChatAttachment onRemove={() => {}} removeLabel="Take it out" />
      <ChatAttachment name="e.txt" onRemove={() => {}}>
        <ChatAttachment.Size>huge</ChatAttachment.Size>
      </ChatAttachment>
    </>
  ));
  const files = [...container.querySelectorAll<HTMLElement>("[data-slot=chat-attachment]")];
  const seen = files.map((file) => {
    const { layout, variant, mediaType } = file.dataset;
    const inside = file.querySelector("img, video, [data-kind]");
    return [layout, variant, mediaType, inside?.getAttribute("data-kind") ?? inside?.tagName, file.textContent].join(" ");
  });
  assert.deepEqual(seen, [
    "card media image IMG a.png2.0 KB",
    "chip file video VIDEO b.mp4",
    "card file image image c.png",
    "chip file audio audio d.bin",
    "chip file unknown generic ",
    "chip file document  huge",
  ]);
  assert.equal(files[4]!.querySelector("button")!.getAttribute("aria-label"), "Take it out");
  assert.equal(files[5]!.querySelector("button"), null);
  unmount();
});

test("chat-attachment-group: an upload that goes on draws its own file again and no other", async () => {
  const files = signal([
    { id: 1, name: "a.pdf", state: "0 %" },
    { id: 2, name: "b.pdf", state: "0 %" },
  ]);
  const taken: string[] = [];
  const { container, unmount } = render(() => (
    <ChatAttachmentGroup items={files()}>
      {(file: { id: number; name: string; state: string }) => (
        <ChatAttachment name={file.name} data-state={file.state}>
          <ChatAttachment.Preview />
          <ChatAttachment.Info>{file.state}</ChatAttachment.Info>
          <ChatAttachment.Remove aria-label={`Drop ${file.name}`} onPress={() => taken.push(`${file.name} ${file.state}`)} />
        </ChatAttachment>
      )}
    </ChatAttachmentGroup>
  ));
  const all = () => [...container.querySelectorAll<HTMLElement>("[data-slot=chat-attachment]")];
  const other = all()[1];
  for (const state of ["50 %", "failed", "again", "done"]) {
    files.set([{ ...files()[0]!, state }, files()[1]!]);
    await flush();
    assert.equal(all()[0]!.textContent, state);
    assert.ok(all()[1] === other);
  }
  all()[0]!.querySelector("button")!.click();
  assert.deepEqual(taken, ["a.pdf done"]);
  files.set([]);
  await flush();
  assert.equal(all().length, 0);
  unmount();
});

test("chat-attachment-input: files over the field, off it, and a field that is switched off in the middle", async () => {
  const isOff = signal(false);
  const got: string[] = [];
  const { container, unmount } = render(() => (
    <ChatAttachmentInput multiple={false} isDisabled={isOff()} onFilesSelected={(files) => got.push(files.map(({ name }) => name).join())}>
      <ChatAttachmentInput.Dropzone
        render={(attrs) => (
          <section {...attrs}>
            <i />
          </section>
        )}
      />
      <u />
    </ChatAttachmentInput>
  ));
  const zone = container.querySelector<HTMLElement>("[data-chat-dropzone]")!;
  const files = ["a.png", "b.png"].map((name) => new W.File(["x"], name, { type: "image/png" }));
  const drag = (type: string, target: Element, { related, types = ["Files"] }: { related?: Element; types?: string[] } = {}) => {
    const event = new W.Event(type, { bubbles: true, cancelable: true }) as DragEvent;
    Object.defineProperty(event, "dataTransfer", { value: { types, files, dropEffect: "none" } });
    Object.defineProperty(event, "relatedTarget", { value: related ?? null });
    target.dispatchEvent(event);
    return event;
  };
  const isMarked = () => zone.hasAttribute("data-drop-target");
  assert.equal(drag("dragover", zone, { types: ["text/plain"] }).defaultPrevented, false);
  assert.equal(drag("dragover", container.querySelector("u")!).defaultPrevented, false);
  assert.equal(isMarked(), false);
  const over = drag("dragover", zone.firstElementChild!);
  assert.equal(over.dataTransfer!.dropEffect, "copy");
  drag("dragleave", zone, { related: zone.firstElementChild! });
  assert.equal(isMarked(), true, "still over the field");
  drag("dragleave", zone);
  assert.equal(isMarked(), false);
  drag("dragover", zone);
  isOff.set(true);
  await flush();
  assert.equal(drag("drop", zone).defaultPrevented, false);
  assert.equal(isMarked(), false);
  assert.deepEqual(got, []);
  isOff.set(false);
  await flush();
  assert.equal(drag("drop", zone).defaultPrevented, true);
  assert.deepEqual(got, ["a.png"], "one file at a time");
  unmount();
});

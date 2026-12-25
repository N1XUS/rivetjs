// `copyWithStatus`: result, reset, selection of the source after a refusal, repeated presses, cleanup (Chromium).
import { afterEach, expect, test, vi } from "vitest";

import { clearCopyStatus, copyWithStatus, selectText } from "../clipboard/index.ts";
import type { CopyStatus } from "../clipboard/index.ts";

const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));
const written: string[] = [];
let accepts = true;
Object.defineProperty(navigator, "clipboard", {
  configurable: true,
  value: { writeText: async (text: string) => (accepts ? void written.push(text) : Promise.reject(new Error("refused"))) },
});

/** The clipboard refuses both ways. */
const refuse = (): void => {
  accepts = false;
  vi.spyOn(document, "execCommand").mockReturnValue(false);
};

afterEach(() => {
  vi.restoreAllMocks();
  accepts = true;
  written.length = 0;
  document.body.replaceChildren();
  getSelection()!.removeAllRanges();
});

const make = (html: string): HTMLElement => {
  document.body.innerHTML = html;
  return document.body.firstElementChild as HTMLElement;
};

test("copied, then back to rest", async () => {
  const seen: [CopyStatus | undefined, boolean][] = [];
  const done = await copyWithStatus({}, { text: "npm i", copiedFor: 30, onStatus: (...state) => seen.push(state) });
  expect(done).toBe(true);
  expect(written).toEqual(["npm i"]);
  expect(seen).toEqual([["copied", false]]);
  await wait(60);
  expect(seen.at(-1)).toEqual([undefined, false]);
});

test("without `text` the text of the source is copied", async () => {
  await copyWithStatus({}, { source: make("<code>npm <b>run</b> build</code>"), onStatus: () => {} });
  await copyWithStatus({}, { source: make(`<input value="sk_test_1">`), onStatus: () => {} });
  await copyWithStatus({}, { text: () => "late", onStatus: () => {} });
  expect(written).toEqual(["npm run build", "sk_test_1", "late"]);
});

test("refused: the source text is selected", async () => {
  refuse();
  const seen: [CopyStatus | undefined, boolean][] = [];
  const source = make("<code>npm run build</code>");
  expect(await copyWithStatus({}, { source, refusedFor: 30, onStatus: (...state) => seen.push(state) })).toBe(false);
  expect(seen).toEqual([["refused", true]]);
  expect(getSelection()!.toString()).toBe("npm run build");
  await wait(60);
  expect(seen.at(-1)).toEqual([undefined, false]);

  const field = make(`<input value="sk_test_1">`) as HTMLInputElement;
  await copyWithStatus({}, { source: field, onStatus: () => {} });
  expect(document.activeElement).toBe(field);
  expect([field.selectionStart, field.selectionEnd]).toEqual([0, 9]);
});

test("refused without a source, and an empty text", async () => {
  refuse();
  const seen: unknown[] = [];
  await copyWithStatus({}, { text: "a", onStatus: (...state) => seen.push(state) });
  accepts = true;
  expect(await copyWithStatus({}, { source: make("<p></p>"), onStatus: (...state) => seen.push(state) })).toBe(false);
  // Given on purpose: that is a copy.
  expect(await copyWithStatus({}, { text: "", onStatus: () => {} })).toBe(true);
  expect(seen).toEqual([
    ["refused", false],
    ["refused", false],
  ]);
  expect(selectText(make("<p></p>"))).toBe(false);
});

test("a second press replaces the first one's reset; clearing ends it", async () => {
  const owner = {};
  const seen: (CopyStatus | undefined)[] = [];
  const press = () => copyWithStatus(owner, { text: "a", copiedFor: 60, onStatus: (status) => seen.push(status) });
  await press();
  await wait(40);
  await press();
  await wait(40);
  expect(seen).toEqual(["copied", "copied"]);
  clearCopyStatus(owner);
  await wait(60);
  expect(seen).toEqual(["copied", "copied"]);
});

test("what the last copy shows ends in its time when the clipboard does not answer the next one", async () => {
  const owner = {};
  const seen: (CopyStatus | undefined)[] = [];
  const onStatus = (status?: CopyStatus) => void seen.push(status);
  await copyWithStatus(owner, { text: "a", copiedFor: 40, onStatus });
  vi.spyOn(navigator.clipboard, "writeText").mockReturnValue(new Promise(() => {}));
  void copyWithStatus(owner, { text: "b", copiedFor: 40, onStatus });
  await wait(80);
  expect(seen).toEqual(["copied", undefined]);
  clearCopyStatus(owner);
});

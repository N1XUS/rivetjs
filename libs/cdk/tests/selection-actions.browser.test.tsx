// `@rivetjs/cdk/selection-actions` in Chromium: which sentence is picked, where the bar stands, and that the text stays as it was.
import { afterEach, describe, expect, it } from "vitest";
import { attachSelectionActions, type PickedText } from "../selection-actions/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let undo: (() => void)[] = [];
afterEach(() => {
  for (const run of undo.reverse()) run();
  undo = [];
});

const FIRST = "Vis lies far out.";
const SECOND = "That is why there are few hotels.";
function mount(content = `<p>${FIRST} That is <b>why</b> there are few hotels.</p><p>Ferries leave at 9. <a href="#x">Book one.</a></p>`) {
  const root = document.createElement("div");
  root.style.cssText = "position:relative;width:320px;font:16px/24px sans-serif";
  root.dataset.selectionActions = "";
  root.tabIndex = 0;
  root.innerHTML = `<div id="text">${content}</div><div data-selection-bar style="position:absolute;top:0;left:0"><button>Ask</button></div>`;
  document.body.append(root);
  const seen: (PickedText | undefined)[] = [];
  const actions = attachSelectionActions(root, { onChange: (picked) => seen.push(picked) });
  undo.push(
    () => root.remove(),
    () => actions.destroy(),
  );
  const bar = root.querySelector<HTMLElement>("[data-selection-bar]")!;
  return { root, bar, actions, seen, text: root.querySelector<HTMLElement>("#text")! };
}
/** A press on a word, the way a mouse does it. */
function pressWord(root: HTMLElement, word: string) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const start = node.data.indexOf(word);
    if (start < 0) continue;
    const range = document.createRange();
    range.setStart(node, start);
    range.setEnd(node, start + word.length);
    const { left, top, width, height } = range.getBoundingClientRect();
    const how = { bubbles: true, cancelable: true, clientX: left + width / 2, clientY: top + height / 2, detail: 1 };
    for (const [type, Kind] of [
      ["pointerdown", PointerEvent],
      ["pointerup", PointerEvent],
      ["click", MouseEvent],
    ] as const)
      node.parentElement!.dispatchEvent(new Kind(type, how));
    return;
  }
  throw new Error(`no ${word}`);
}

describe("selection actions", () => {
  it("a press picks the sentence, also over other elements, and changes nothing in the text", () => {
    const { root, bar, actions, text } = mount();
    const before = text.innerHTML;
    pressWord(root, "hotels");
    expect(actions.picked?.text).toBe(SECOND);
    expect(actions.picked?.isSentence).toBe(true);
    expect(CSS.highlights.get("rv-picked")?.size).toBe(1);
    expect(bar.dataset.state).toBe("open");
    expect(bar.getBoundingClientRect().top).toBeGreaterThan(actions.picked!.range.getBoundingClientRect().bottom);
    expect(text.innerHTML).toBe(before);
    pressWord(root, "hotels");
    expect(actions.picked).toBeUndefined();
    expect(CSS.highlights.get("rv-picked")?.size).toBe(0);
    expect(bar.inert).toBe(true);
  });

  it("links keep their press", () => {
    const { root, actions } = mount();
    pressWord(root, "Book");
    expect(actions.picked).toBeUndefined();
  });

  it("selected text counts as it is", async () => {
    const { text, actions } = mount();
    const node = text.querySelector("p")!.firstChild!;
    getSelection()!.setBaseAndExtent(node, 4, node, 12);
    await sleep(50);
    expect(actions.picked).toMatchObject({ text: "lies far", isSentence: false });
    getSelection()!.removeAllRanges();
    await sleep(50);
    expect(actions.picked).toBeUndefined();
  });

  it("arrows go through the sentences, Escape lets go", () => {
    const { root, actions } = mount();
    const key = (name: string) => root.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
    key("ArrowDown");
    expect(actions.picked?.text).toBe(FIRST);
    key("ArrowDown");
    expect(actions.picked?.text).toBe(SECOND);
    key("ArrowUp");
    expect(actions.picked?.text).toBe(FIRST);
    key("Escape");
    expect(actions.picked).toBeUndefined();
  });

  it("keeps the same sentence when the app changes its words", async () => {
    const { root, actions, text } = mount(`<p><span id="s">Vis lies far out and was closed for years.</span> Go in May.</p>`);
    pressWord(root, "closed");
    text.querySelector("#s")!.textContent = "Vis is far.";
    await sleep(60);
    expect(actions.picked?.text).toBe("Vis is far.");
  });
});

// A sentence of a text is picked with one press, any other piece by selecting it, and a bar of actions stands under it.
// Spec: docs/design/specs/2026-12-26-ai-parts-design.md.
//
// - The text belongs to whoever renders it: nothing is put into it. A picked sentence is a `Range`, painted by the browser as the custom
//   highlight `rv-picked` (`::highlight(rv-picked)`). A browser without custom highlights selects it as text instead.
// - Parts: `[data-selection-bar]` inside the root, positioned against it. `data-state="open"` while there is something to act on.
// - Keys, on the root: arrows go from sentence to sentence, Escape lets go. The bar comes next in the tab order.
import { clamp, controlIn, isEditable, moveFocus, ownPart, pairValue, reducesMotion } from "../gestures/index.tsx";

export interface PickedText {
  text: string;
  range: Range;
  /** One press picked a whole sentence; otherwise a piece somebody selected. */
  isSentence: boolean;
}
export interface SelectionActionsOptions {
  /** `false`: one press picks nothing, only selected text counts. @default true */
  picksSentences?: boolean;
  onChange?: (picked: PickedText | undefined) => void;
}
export interface SelectionActionsController {
  readonly picked: PickedText | undefined;
  clear(): void;
  destroy(): void;
}

const NAME = "rv-picked";
const GAP = 8;
const BLOCK = "p, li, h1, h2, h3, h4, h5, h6, blockquote, td, th, dd, dt, pre, figcaption, div, section, article";

interface Sentence {
  block: Element;
  start: number;
  end: number;
}

const highlight = (): Highlight | undefined => {
  if (typeof Highlight !== "function" || !globalThis.CSS?.highlights) return undefined;
  let all = CSS.highlights.get(NAME);
  if (!all) CSS.highlights.set(NAME, (all = new Highlight()));
  return all;
};

/** The text nodes of a block, without those of blocks inside it. */
function textsOf(block: Element): Text[] {
  const walker = block.ownerDocument.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) if (node.parentElement!.closest(BLOCK) === block) texts.push(node as Text);
  return texts;
}

function sentencesOf(block: Element): Sentence[] {
  const text = textsOf(block)
    .map(({ data }) => data)
    .join("");
  if (!text.trim()) return [];
  const language = block.closest<HTMLElement>("[lang]")?.lang || undefined;
  return [...new Intl.Segmenter(language, { granularity: "sentence" }).segment(text)].flatMap(({ segment, index }) => {
    const start = index + segment.length - segment.trimStart().length;
    const end = index + segment.trimEnd().length;
    return end > start ? [{ block, start, end }] : [];
  });
}

function rangeOf({ block, start, end }: Sentence): Range {
  const range = block.ownerDocument.createRange();
  let at = 0;
  for (const text of textsOf(block)) {
    const next = at + text.data.length;
    if (start >= at && start < next) range.setStart(text, start - at);
    if (end > at && end <= next) range.setEnd(text, end - at);
    at = next;
  }
  return range;
}

export function attachSelectionActions(root: HTMLElement, options: SelectionActionsOptions = {}): SelectionActionsController {
  const page = root.ownerDocument;
  const bar = (): HTMLElement | null => ownPart(root, "[data-selection-actions]", "[data-selection-bar]");
  let picked: PickedText | undefined;
  /** Which sentence it is, in all of them: a text that changes under it keeps its place. */
  let index = -1;
  let isSelecting = false;
  let frame = 0;
  /** Where the next click must not count: the pointer has selected something. */
  let isDragged = false;
  let down: { x: number; y: number } | undefined;

  const place = pairValue([0, 0], {
    precision: () => 0.25,
    pose: (x, y) => {
      const element = bar();
      return element ? [[element, { transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)` }]] : [];
    },
  });
  const isInBar = (node: Node | null): boolean => !!node && !!bar()?.contains(node);
  const blocks = (): Element[] =>
    [root, ...root.querySelectorAll(BLOCK)].filter((block) => !isInBar(block) && !block.closest("[aria-hidden=true], [data-text-stage]"));
  const sentences = (): Sentence[] => blocks().flatMap(sentencesOf);

  const paint = (range: Range | undefined): void => {
    const all = highlight();
    if (!all) {
      if (range) page.getSelection()?.setBaseAndExtent(range.startContainer, range.startOffset, range.endContainer, range.endOffset);
      return;
    }
    if (painted) all.delete(painted);
    painted = range;
    if (range) all.add(range);
  };
  let painted: Range | undefined;

  /** Under the last line, in the middle of the first; over the first where there is no room below. */
  const stand = (): void => {
    const element = bar();
    if (!element || !picked) return;
    const lines = [...picked.range.getClientRects()].filter(({ width }) => width > 0);
    if (!lines.length) return;
    const room = root.getBoundingClientRect();
    const [first, last] = [lines[0]!, lines.at(-1)!];
    const { offsetWidth: width, offsetHeight: height } = element;
    const isBelow = last.bottom + GAP + height <= page.documentElement.clientHeight || first.top - GAP - height < 0;
    const x = clamp((first.left + first.right) / 2 - room.left - width / 2, 0, Math.max(0, room.width - width));
    const y = isBelow ? last.bottom - room.top + GAP : first.top - room.top - GAP - height;
    element.dataset.side = isBelow ? "bottom" : "top";
    const wasOpen = element.dataset.state === "open";
    element.inert = false;
    if (wasOpen && !reducesMotion()) place.to([x, y], { stiffness: 420, damping: 38 });
    else place.set(x, y);
    element.dataset.state = "open";
  };
  const change = (next: PickedText | undefined): void => {
    const isSame = !next && !picked;
    picked = next;
    paint(next?.isSentence ? next.range : undefined);
    if (next) {
      root.dataset.picked = "";
      stand();
    } else {
      delete root.dataset.picked;
      index = -1;
      const element = bar();
      if (element) {
        element.dataset.state = "closed";
        element.inert = true;
      }
    }
    if (!isSame) options.onChange?.(next);
  };
  const pick = (next: number): void => {
    const sentence = sentences()[next];
    if (!sentence) return;
    index = next;
    const range = rangeOf(sentence);
    change({ text: range.toString(), range, isSentence: true });
  };
  const clear = (): void => {
    if (!picked) return;
    if (!picked.isSentence) page.getSelection()?.removeAllRanges();
    change(undefined);
  };

  const onDown = (event: PointerEvent): void => {
    if (isInBar(event.target as Node)) return;
    isSelecting = true;
    isDragged = false;
    down = { x: event.clientX, y: event.clientY };
  };
  const onUp = (event: PointerEvent): void => {
    if (!isSelecting) return;
    isSelecting = false;
    isDragged = !!down && Math.hypot(event.clientX - down.x, event.clientY - down.y) > 6;
    onSelection();
  };
  const onClick = (event: MouseEvent): void => {
    if (options.picksSentences === false || isDragged || event.detail > 1 || isInBar(event.target as Node)) return;
    if (controlIn(event.target, root) || isEditable(event.target)) return;
    const selection = page.getSelection();
    if (selection && !selection.isCollapsed) return;
    const at = page.caretPositionFromPoint?.(event.clientX, event.clientY);
    const old = at ? undefined : page.caretRangeFromPoint?.(event.clientX, event.clientY);
    const node = at?.offsetNode ?? old?.startContainer;
    const offset = at?.offset ?? old?.startOffset ?? 0;
    if (!node || node.nodeType !== Node.TEXT_NODE || !root.contains(node)) return clear();
    const spot = page.createRange();
    spot.setStart(node, offset);
    // Lines stand apart: between two of them counts as on them, the empty end of the last one does not.
    const reach = Math.max(4, spot.getBoundingClientRect().height / 2);
    const next = sentences().findIndex((sentence) => {
      if (!sentence.block.contains(node)) return false;
      const range = rangeOf(sentence);
      const isNear = ({ top, bottom, left, right }: DOMRect): boolean =>
        event.clientY >= top - reach && event.clientY <= bottom + reach && event.clientX >= left - reach && event.clientX <= right + reach;
      return range.isPointInRange(node, offset) && [...range.getClientRects()].some(isNear);
    });
    if (next < 0 || (next === index && picked)) clear();
    else pick(next);
  };
  const onSelection = (): void => {
    if (isSelecting) return;
    const selection = page.getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) {
      if (picked && !picked.isSentence) change(undefined);
      return;
    }
    const range = selection.getRangeAt(0);
    const text = range.toString().trim();
    if (!text || !root.contains(range.commonAncestorContainer) || isInBar(range.commonAncestorContainer)) return;
    if (picked?.isSentence && !highlight()) return;
    index = -1;
    change({ text, range: range.cloneRange(), isSentence: false });
  };
  const onOutside = (event: PointerEvent): void => {
    if (picked && !root.contains(event.target as Node)) clear();
  };
  const onKey = (event: KeyboardEvent): void => {
    if (event.defaultPrevented) return;
    if (event.key === "Escape" && picked) {
      event.preventDefault();
      const wasInBar = isInBar(page.activeElement);
      clear();
      if (wasInBar) moveFocus(root);
      return;
    }
    if (event.target !== root || options.picksSentences === false) return;
    const step = /^Arrow(Down|Right)$/.test(event.key) ? 1 : /^Arrow(Up|Left)$/.test(event.key) ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const last = sentences().length - 1;
    pick(clamp(index < 0 ? (step > 0 ? 0 : last) : index + step, 0, last));
  };

  /** The text under the mark has changed: the same sentence again, once its letters stand still. */
  const settle = (): void => {
    if (!picked || !picked.isSentence) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (!picked?.isSentence || root.querySelector("[data-text-stage]")) return;
      const sentence = sentences()[index];
      if (!sentence) return clear();
      const range = rangeOf(sentence);
      const isSame = range.toString() === picked.text;
      if (isSame && picked.range.toString() === picked.text) return stand();
      picked = { text: range.toString(), range, isSentence: true };
      paint(range);
      stand();
      options.onChange?.(picked);
    });
  };
  const watch = new MutationObserver((records) => {
    if (records.some(({ target }) => !isInBar(target))) settle();
  });
  watch.observe(root, { childList: true, characterData: true, subtree: true });
  const size = new ResizeObserver(() => picked && stand());
  size.observe(root);

  root.addEventListener("pointerdown", onDown);
  root.addEventListener("click", onClick);
  root.addEventListener("keydown", onKey);
  page.addEventListener("pointerup", onUp);
  page.addEventListener("pointercancel", onUp);
  page.addEventListener("pointerdown", onOutside);
  page.addEventListener("selectionchange", onSelection);

  return {
    get picked() {
      return picked;
    },
    clear,
    destroy() {
      cancelAnimationFrame(frame);
      watch.disconnect();
      size.disconnect();
      paint(undefined);
      place.stop();
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("click", onClick);
      root.removeEventListener("keydown", onKey);
      page.removeEventListener("pointerup", onUp);
      page.removeEventListener("pointercancel", onUp);
      page.removeEventListener("pointerdown", onOutside);
      page.removeEventListener("selectionchange", onSelection);
    },
  };
}

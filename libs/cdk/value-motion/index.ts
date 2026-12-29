// `@rivetjs/cdk/value-motion`: what was chosen changes inside its field. The old value goes up, the new one comes from below; letters both
// have at the start and digits that did not change stay where they are. For the `motion` prop of `SelectValue`.
//
// - Whoever renders the value changes it as always. The change is seen before the browser draws it, and only then the motion begins: the page
//   holds the final value all the time, also for a screen reader.
// - Text is moved by `swapText`. A value with pictures or styles of its own moves as a whole: the new one is the element itself, the old one a
//   copy of it that is gone after a tenth of a second.
// - A value that holds things to press (tags) changes at once.
// - An element that is typed into (a part of a date field) changes at once while it has the focus.
// - Nothing is written, measured or running while the value stands still.
import { stopTextSwap, swapText, type TextAnimation } from "../text-transition/index.tsx";
import { changesAtOnce, openStage, type Stage } from "../text-transition/stage.ts";

/** `attachValueMotion`: the `motion` of a cdk `SelectValue`. */
export type ValueMotion = (element: HTMLElement) => { destroy(): void };

/** The old value is almost gone before the new one is there: they stand in the same place. */
const LEAVE = 110;
const WAIT = 90;
const COME = 160;
const STEP = "0.5em";
const ARRIVE = "cubic-bezier(.22, 1, .36, 1)";
const WORDS: TextAnimation = { by: "letter", stagger: 0, duration: COME, delay: WAIT, from: { y: 0.5 }, leave: { duration: LEAVE } };

const PRESSABLE = "button, a[href], [tabindex], [data-fold]";

interface Shown {
  text: string;
  /** Text alone: `one` text node of the element, or `some` in plain spans (a list of values). Else `whole`. */
  kind: "one" | "some" | "whole";
  width: number;
  /** Of a `whole` value: how it looked. */
  html?: string;
  copy?: HTMLElement;
  height?: number;
}

const isDrawn = (element: Element): boolean => element.getClientRects().length > 0;
const isStage = (node: Node): boolean => node.nodeType === 1 && (node as Element).hasAttribute("data-text-stage");
const isPlain = (element: Element): boolean =>
  element.localName === "span" && element.getAttributeNames().every((name) => name === "data-slot" && element.getAttribute(name) === "value-item");

function look(element: HTMLElement): Shown {
  let text = "";
  let kind = "one" as Shown["kind"];
  let count = 0;
  const read = (parent: Element): void => {
    for (const node of parent.childNodes) {
      if (node.nodeType === 3) {
        // `swapText` writes into the first text node there is.
        if (!(node as Text).data) {
          if (!count && kind === "one") kind = "some";
          continue;
        }
        text += (node as Text).data;
        if (++count > 1 && kind === "one") kind = "some";
      } else if (node.nodeType === 1 && !isStage(node) && isDrawn(node as Element)) {
        kind = isPlain(node as Element) && kind !== "whole" ? "some" : "whole";
        read(node as Element);
      }
    }
  };
  read(element);
  const width = element.offsetWidth;
  if (kind !== "whole") return { text, kind, width };
  const copy = element.cloneNode(true) as HTMLElement;
  for (const part of [copy, ...copy.querySelectorAll("[id], [data-text-stage]")]) {
    part.removeAttribute("id");
    if (isStage(part)) part.remove();
  }
  return { text, kind, html: copy.innerHTML, copy, width, height: element.offsetHeight };
}

/**
 * Safari does not begin an animation with a `delay` while script is busy, and a choice also closes a panel: the old words would be gone and
 * the new ones not there. The wait becomes a part of the way.
 */
function waitInside(element: HTMLElement): void {
  for (const { effect } of element.getAnimations({ subtree: true })) {
    if (!(effect instanceof KeyframeEffect)) continue;
    const { delay = 0, duration, easing } = effect.getTiming();
    const frames = effect.getKeyframes();
    if (!(delay > 0) || typeof duration !== "number" || frames.length !== 2) continue;
    const [first, last] = frames.map(({ offset, computedOffset, easing: _, composite, ...styles }) => styles as Keyframe);
    effect.updateTiming({ delay: 0, duration: delay + duration, easing: "linear" });
    effect.setKeyframes([first!, { ...first, offset: delay / (delay + duration), easing: easing! }, last!]);
  }
}

export function attachValueMotion(element: HTMLElement): { destroy(): void } {
  let shown = look(element);
  let stage: Stage | undefined;
  let words: HTMLElement | undefined;
  let leaving: HTMLElement | undefined;
  let coming: Animation | undefined;

  const clearWords = (): void => {
    if (words) stopTextSwap(words);
    stage?.close();
    stage = words = undefined;
  };
  const clearWhole = (): void => {
    leaving?.remove();
    leaving = undefined;
    coming?.cancel();
    coming = undefined;
  };

  /** One text node: `swapText` works on it. It wants to write the new text itself. */
  const changeOne = (from: string, to: string): void => {
    const node = [...element.childNodes].find((child): child is Text => child.nodeType === 3 && !!(child as Text).data);
    node!.data = from;
    swapText(element, to, { animation: WORDS });
    waitInside(element);
  };
  /** Several of them belong to whoever rendered them: the motion plays on a layer above. */
  const changeSome = ({ text: from, width }: Shown, to: Shown): void => {
    if (!stage) {
      stage = openStage(element);
      words = element.ownerDocument.createElement("span");
      words.style.display = "block";
      words.textContent = from;
      stage.node.append(words);
    }
    const host = words!;
    // A field as wide as its words: they begin at its start, wherever its parent aligns them.
    if (width !== to.width) host.style.textAlign = "start";
    swapText(host, to.text, { animation: WORDS, hasOwnWidth: true });
    waitInside(host);
    const running = host.getAnimations({ subtree: true });
    void Promise.allSettled(running.map((animation) => animation.finished)).then(() => {
      if (words === host && !host.getAnimations({ subtree: true }).some((animation) => animation.playState === "running")) clearWords();
      changes.takeRecords();
    });
  };
  const changeWhole = (old: Shown): void => {
    const { opacity, transform } = getComputedStyle(element);
    clearWhole();
    const { copy } = old;
    if (copy) {
      leaving = copy;
      copy.setAttribute("aria-hidden", "true");
      Object.assign(copy.style, {
        position: "absolute",
        margin: "0",
        boxSizing: "border-box",
        pointerEvents: "none",
        left: `${element.offsetLeft}px`,
        top: `${element.offsetTop}px`,
        width: `${old.width}px`,
        height: `${old.height}px`,
      });
      element.after(copy);
      const gone = copy.animate(
        [
          { opacity, transform },
          { opacity: 0, transform: `translateY(-${STEP})` },
        ],
        { duration: LEAVE, easing: "cubic-bezier(.4, 0, 1, 1)", fill: "forwards" },
      );
      gone.onfinish = () => {
        copy.remove();
        if (leaving === copy) leaving = undefined;
      };
    }
    const start = { opacity: 0, transform: `translateY(${STEP})` };
    // Without a last keyframe it ends as its styles have it.
    const wait = copy ? [{ ...start, offset: 0 }] : [];
    const lead = copy ? WAIT : 0;
    coming = element.animate([...wait, { ...start, offset: lead / (lead + COME), easing: ARRIVE }], { duration: lead + COME });
    coming.onfinish = () => (coming = undefined);
  };

  const change = (): void => {
    const old = shown;
    const next = look(element);
    if (next.text === old.text && next.kind === old.kind && next.html === old.html) return;
    shown = next;
    const isText = next.kind !== "whole" && old.kind !== "whole";
    // Nothing drawn, nothing to move; and who types into it sees the letter at once. Things to press (tags with a remove button) stay
    // where they are when one more comes.
    if (changesAtOnce(element) || !next.width || element.matches(":focus") || element.querySelector(PRESSABLE)) {
      stopTextSwap(element);
      clearWords();
      clearWhole();
    } else if (isText && old.text && next.text) {
      clearWhole();
      if (next.kind === "one" && !stage) changeOne(old.text, next.text);
      else {
        stopTextSwap(element);
        changeSome(old, next);
      }
    } else {
      stopTextSwap(element);
      clearWords();
      changeWhole(old);
    }
    // What was written here is no change of the value.
    changes.takeRecords();
  };

  const changes = new MutationObserver(change);
  changes.observe(element, { childList: true, characterData: true, subtree: true });

  return {
    destroy() {
      changes.disconnect();
      stopTextSwap(element);
      clearWords();
      clearWhole();
    },
  };
}

// Motion, keys and the try-out of a sentence with slots. What the sentence says is the app's: it changes the elements inside `update`,
// this compares what was seen before with what is there now. Reads its parts by attribute:
//   [data-rule-sentence]            `data-open` while a slot is open
//     [data-rule-stage]             positioned; its height follows what is in it
//       [data-rule-text]
//         [data-rule-word=<key>]    a word that moves as one piece
//         button[data-rule-word=<key>][data-rule-slot=<id>]     `data-empty` without a value, `data-lit`, `data-stopped` during a try-out
//           [data-rule-plate]       its surface
//           [data-rule-value]       its words
//       [data-rule-place]
//         [data-rule-rest]          what stands there while nothing is open
//         [data-rule-options=<slot>]     role="listbox", or a control of the app
//           [data-rule-option]      role="option"
//       [data-rule-layer]           empty, over all of the stage: what leaves is drawn here
import { clamp, holderOf, moveFocus, reducesMotion, samplesDuration, springCurve, tick } from "../gestures/index.tsx";

export interface RuleStep {
  /** This slot is looked at. */
  slot?: string;
  /** `false`: the rule stops here. @default true */
  isMet?: boolean;
  /** What to say about it. The last one stays. */
  text?: string;
}
/** The answer of a try-out: all at once, or step by step as it comes in. */
export type RuleSteps = readonly RuleStep[] | Promise<readonly RuleStep[]> | AsyncIterable<RuleStep>;

export interface RuleSentenceOptions {
  /** An option was chosen, by a press or a key. */
  onChoose: (slot: string, option: HTMLElement) => void;
  /** Escape, Tab, or a press outside. Close it inside `update`. */
  onClose: () => void;
}

export interface RuleSentenceController {
  /** `change` writes signals or elements. Everything that has another place, other words, or is new or gone afterwards, moves there. */
  update(change: () => void): void;
  /** A press on an option. */
  choose(option: HTMLElement): void;
  key(event: KeyboardEvent): void;
  /** Lights the slots one after another. Resolves with the last step, or `undefined` when it was stopped. */
  tryOut(steps: RuleSteps, onStep: (step: RuleStep) => void): Promise<RuleStep | undefined>;
  /** Ends a try-out and takes its marks away. */
  halt(): void;
  destroy(): void;
}

type Pose = (share: number) => Keyframe;
interface Seen {
  box: DOMRect;
  text: string;
  ghost: HTMLElement;
}
interface Chosen {
  slot: string;
  box: DOMRect;
  /** Of the words in it. */
  words: DOMRect;
}

/** How long a slot is lit, in ms. */
const LIT = 340;
/** Pixels: a word that moves further, or to another line, leaves and arrives instead of crossing the others. */
const FAR = 56;
const mix = (a: number, b: number, share: number): number => a + (b - a) * share;
const move = (x: number, y: number): string => `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;

const controllers = new WeakMap<HTMLElement, RuleSentenceController>();

export function attachRuleSentence(root: HTMLElement, options: RuleSentenceOptions): RuleSentenceController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const part = (name: string): HTMLElement | null => root.querySelector<HTMLElement>(`[data-rule-${name}]`);
  const all = (name: string, from: Element = root): HTMLElement[] => [...from.querySelectorAll<HTMLElement>(`[data-rule-${name}]`)];
  const stage = part("stage")!;
  const layer = part("layer")!;
  const slotOf = (id: string): HTMLElement | undefined => all("slot").find((slot) => slot.getAttribute("data-rule-slot") === id);
  const wordsIn = (element: Element): DOMRect => {
    const range = root.ownerDocument.createRange();
    range.selectNodeContents(element);
    return range.getBoundingClientRect();
  };

  const running = new Map<Element, Animation>();
  const isStill = (): boolean => reducesMotion() || !stage.animate;
  const play = (element: HTMLElement, pose: Pose, stiffness: number, damping: number, delay = 0): Animation => {
    const curve = springCurve(stiffness, damping);
    running.get(element)?.cancel();
    const flight = element.animate(curve.map(pose), { duration: samplesDuration(curve), delay, fill: "backwards" });
    running.set(element, flight);
    flight.onfinish = () => {
      if (running.get(element) === flight) running.delete(element);
    };
    return flight;
  };
  const leave = (ghost: HTMLElement, to: Keyframe, duration: number, delay = 0): void => {
    layer.append(ghost);
    ghost.animate(
      [
        { opacity: getComputedStyle(ghost).opacity, transform: "none" },
        { opacity: 0, ...to },
      ],
      {
        duration,
        delay,
        easing: "ease-out",
        fill: "both",
      },
    ).onfinish = () => ghost.remove();
  };
  /** A picture of an element where it is seen now. */
  const ghostOf = (element: HTMLElement, box: DOMRect, origin: DOMRect): HTMLElement => {
    const ghost = element.cloneNode(true) as HTMLElement;
    const { direction, opacity } = getComputedStyle(element);
    for (const { name } of [...ghost.attributes]) if (!/^(class|style|data-.*|aria-(selected|expanded))$/.test(name)) ghost.removeAttribute(name);
    for (const name of ["data-rule-word", "data-rule-slot", "data-rule-option"]) ghost.removeAttribute(name);
    ghost.setAttribute("aria-hidden", "true");
    ghost.inert = true;
    ghost.dir = direction;
    // One that is still growing keeps its own size (rounded, so a pixel more) and is drawn smaller: its words break where they did.
    const size = element.offsetWidth ? box.width / element.offsetWidth : 1;
    const isScaled = Math.abs(size - 1) > 0.02;
    const [wide, high] = isScaled ? [element.offsetWidth + 1, element.offsetHeight] : [box.width, box.height];
    Object.assign(ghost.style, {
      position: "absolute",
      boxSizing: "border-box",
      left: `${box.left - origin.left - (wide - box.width) / 2}px`,
      top: `${box.top - origin.top - (high - box.height) / 2}px`,
      width: `${wide}px`,
      height: `${high}px`,
      scale: isScaled ? size.toFixed(4) : "",
      margin: "0",
      opacity,
    });
    return ghost;
  };

  let chosen: Chosen | undefined;
  const isShown = (box: DOMRect): boolean => box.width > 0;

  const update = (change: () => void): void => {
    if (isStill()) {
      chosen = undefined;
      return change();
    }
    // What is seen now, also halfway through an earlier change.
    const origin = stage.getBoundingClientRect();
    const see = (element: HTMLElement): Seen => {
      const box = element.getBoundingClientRect();
      return { box, text: element.textContent ?? "", ghost: ghostOf(element, box, origin) };
    };
    const words = new Map(all("word").map((word) => [word.getAttribute("data-rule-word")!, see(word)]));
    const list = part("options");
    const listId = list?.getAttribute("data-rule-options");
    const left = list ? (all("option", list).length ? all("option", list) : ([...list.children] as HTMLElement[])).map(see) : [];
    const resting = part("rest")?.getBoundingClientRect();
    const height = stage.offsetHeight;
    const from = chosen;
    chosen = undefined;
    change();
    // The signals of an event are written when its handler is over.
    queueMicrotask(() => after(words, listId ?? null, left, resting, height, origin, from));
  };

  const after = (
    words: Map<string, Seen>,
    listId: string | null,
    left: Seen[],
    resting: DOMRect | undefined,
    height: number,
    origin: DOMRect,
    from: Chosen | undefined,
  ): void => {
    if (!controllers.has(root)) return;
    // Where everything belongs, without the motion that is still on it.
    for (const flight of running.values()) flight.cancel();
    running.clear();
    const now = stage.getBoundingClientRect();
    const shift = now.top - origin.top;
    const boxes = all("word").map((word) => [word, word.getBoundingClientRect()] as const);
    const list = part("options");
    const id = list?.getAttribute("data-rule-options") ?? null;
    const isOther = id !== listId;
    const fresh = isOther && list ? (all("option", list).length ? all("option", list) : ([...list.children] as HTMLElement[])) : [];
    const places = fresh.map((option) => option.getBoundingClientRect());
    const rest = part("rest");
    const restBox = rest?.getBoundingClientRect();
    const tall = stage.offsetHeight;
    // All of it is read before anything moves: the height of the stage may carry the whole page with it.
    const landing = from && boxes.map(([word]) => word).find((word) => word.getAttribute("data-rule-slot") === from.slot);
    const value = landing && within(landing, "value");
    const goal = value ? wordsIn(value) : undefined;

    if (Math.abs(tall - height) > 1) play(stage, (share) => ({ height: `${mix(height, tall, clamp(share, 0, 1)).toFixed(1)}px` }), 300, 32);
    if (rest && restBox && resting && Math.abs(restBox.top - resting.top - shift) > 1)
      play(rest, (share) => ({ transform: move(0, (resting.top + shift - restBox.top) * (1 - share)) }), 300, 32);

    let hasLanded = false;
    for (const [word, box] of boxes) {
      const key = word.getAttribute("data-rule-word")!;
      const was = words.get(key);
      words.delete(key);
      const isLanding = from !== undefined && from.slot === word.getAttribute("data-rule-slot") && word.textContent !== was?.text;
      if (isLanding) {
        hasLanded = true;
        if (was) leave(was.ghost, { transform: "translateY(-7px)" }, 110);
        // What it had is taken out of the sentence: only the way to put something in is left.
        if (word.hasAttribute("data-empty"))
          play(word, (share) => ({ opacity: clamp(share * 1.4, 0, 1), transform: `scale(${mix(0.6, 1, share).toFixed(4)})` }), 300, 24, 90);
        else land(word, box, goal, from, shift);
      } else if (!was) {
        // A word that comes with a value: out of its side.
        play(word, (share) => ({ opacity: clamp(share * 1.3 - 0.3, 0, 1), transform: move(-8 * (1 - share), 0) }), 300, 30, 80);
      } else {
        const x = was.box.left - box.left;
        const y = was.box.top + shift - box.top;
        const isChanged = was.text !== word.textContent;
        if (!isChanged && Math.abs(y) < 4 && Math.abs(x) < FAR) {
          if (Math.abs(x) > 0.5) play(word, (share) => ({ transform: move(x * (1 - share), 0) }), 340, 32);
          continue;
        }
        leave(was.ghost, { transform: isChanged ? "translateY(-7px)" : "none" }, isChanged ? 110 : 90);
        play(word, (share) => ({ opacity: clamp(share, 0, 1), transform: isChanged ? move(0, 8 * (1 - share)) : move(-6 * (1 - share), 0) }), 420, 36, 120);
      }
    }
    for (const { ghost } of words.values()) leave(ghost, { transform: "translateY(-7px)" }, 110);

    if (isOther && listId !== null) {
      const slot = slotOf(listId)?.getBoundingClientRect();
      const gone = left.filter(({ box }) => isShown(box) && !(hasLanded && from && from.box.left === box.left && from.box.top === box.top));
      gone.forEach(({ box, ghost }, i) => {
        const [x, y] = slot ? [(slot.left - box.left) * 0.35, (slot.top - box.top) * 0.35] : [0, 0];
        leave(ghost, { transform: `${move(x, y)} scale(.86)` }, 130, (gone.length - 1 - i) * 10);
      });
    }
    if (fresh.length) {
      const slot = id === null ? undefined : slotOf(id)?.getBoundingClientRect();
      fresh.forEach((option, i) => {
        const box = places[i]!;
        const x = slot ? clamp(slot.left + slot.width / 2 - box.left - box.width / 2, -120, 120) : 0;
        const y = slot ? clamp(slot.top - box.top, -90, 0) : 0;
        play(
          option,
          (share) => ({ opacity: clamp(share * 1.6, 0, 1), transform: `${move(x * (1 - share), y * (1 - share))} scale(${mix(0.7, 1, share).toFixed(4)})` }),
          300,
          28,
          i * 22,
        );
      });
    }
  };

  /** The option itself flies into the sentence: its surface becomes the one of the slot, its words those in it. */
  const land = (slot: HTMLElement, box: DOMRect, words: DOMRect | undefined, from: Chosen, shift: number): void => {
    const plate = within(slot, "plate");
    const value = within(slot, "value");
    slot.style.zIndex = "1";
    if (plate) {
      const [x, y] = [from.box.left - box.left, from.box.top + shift - box.top];
      const [wide, high] = [from.box.width / (box.width || 1), from.box.height / (box.height || 1)];
      play(
        plate,
        (share) => ({
          transformOrigin: "0 0",
          transform: `${move(x * (1 - share), y * (1 - share))} scale(${mix(wide, 1, share).toFixed(4)}, ${mix(high, 1, share).toFixed(4)})`,
        }),
        260,
        28,
      );
    }
    if (!value || !words) return;
    const size = from.words.height / (words.height || 1);
    // Both may break into lines in another way: then only the place moves.
    const scale = Math.abs(size - 1) < 0.5 ? from.words.width / (words.width || 1) : 1;
    const [x, y] = [from.words.left - words.left, from.words.top + shift - words.top];
    const flight = play(
      value,
      (share) => ({ transformOrigin: "0 0", transform: `${move(x * (1 - share), y * (1 - share))} scale(${mix(clamp(scale, 0.5, 2), 1, share).toFixed(4)})` }),
      260,
      28,
    );
    void flight.finished.then(
      () => (slot.style.zIndex = ""),
      () => (slot.style.zIndex = ""),
    );
  };
  const within = (from: Element, name: string): HTMLElement | null => from.querySelector<HTMLElement>(`[data-rule-${name}]`);

  /* The list */
  const openId = (): string | undefined => part("options")?.getAttribute("data-rule-options") ?? undefined;
  const choose = (option: HTMLElement): void => {
    const slot = openId();
    if (slot === undefined) return;
    tick(10);
    const [box, words] = [option.getBoundingClientRect(), wordsIn(option)];
    chosen = { slot, box, words };
    options.onChoose(slot, option);
    // The app says no, or answers later: then it is not this option that comes.
    setTimeout(() => (chosen = undefined));
  };
  let typed = "";
  let typedAt = 0;
  const key = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement;
    const slot = target.closest?.("[data-rule-slot]");
    if (slot && event.key === "ArrowDown") {
      event.preventDefault();
      if (slot.getAttribute("aria-expanded") !== "true") (slot as HTMLElement).click();
      return;
    }
    if (event.key === "Escape" && openId() !== undefined) {
      event.preventDefault();
      event.stopPropagation();
      return close();
    }
    const list = part("options");
    if (!list?.contains(target)) return;
    // From the list on, the way goes on at the slot.
    if (event.key === "Tab" && list.getAttribute("role") === "listbox") return close();
    const items = all("option", list);
    const index = items.indexOf(target);
    if (index < 0 || event.ctrlKey || event.metaKey || event.altKey) return;
    const isRtl = getComputedStyle(list).direction === "rtl";
    const steps: Record<string, number> = {
      ArrowDown: index + 1,
      ArrowUp: index - 1,
      [isRtl ? "ArrowLeft" : "ArrowRight"]: index + 1,
      [isRtl ? "ArrowRight" : "ArrowLeft"]: index - 1,
      Home: 0,
      End: items.length - 1,
    };
    const next = steps[event.key];
    if (next !== undefined) {
      event.preventDefault();
      return void items[clamp(next, 0, items.length - 1)]!.focus();
    }
    if (event.key === "Enter" || (event.key === " " && !typed)) {
      event.preventDefault();
      if (!event.repeat) choose(target);
      return;
    }
    if (event.key.length !== 1) return;
    event.preventDefault();
    typed = event.timeStamp - typedAt > 700 ? event.key : typed + event.key;
    typedAt = event.timeStamp;
    const isIt = (item: HTMLElement): boolean => (item.textContent ?? "").trim().toLocaleLowerCase().startsWith(typed.toLocaleLowerCase());
    [...items.slice(index + (typed.length > 1 ? 0 : 1)), ...items].find(isIt)?.focus();
  };
  const close = (): void => {
    const id = openId();
    if (id === undefined) return;
    const slot = slotOf(id);
    if (slot) moveFocus(slot);
    options.onClose();
  };
  const outside = (event: Event): void => {
    const target = event.target as Element | null;
    if (openId() !== undefined && !(target && (part("options")?.contains(target) || target.closest?.("[data-rule-slot]")))) options.onClose();
  };
  root.ownerDocument.addEventListener("pointerdown", outside);

  /* The try-out */
  let turn = 0;
  const clear = (): void => {
    for (const slot of all("slot")) {
      slot.removeAttribute("data-lit");
      slot.removeAttribute("data-stopped");
    }
  };
  const light = (step: RuleStep): void => {
    clear();
    const slot = step.slot === undefined ? undefined : slotOf(step.slot);
    if (!slot) return;
    const isStop = step.isMet === false;
    slot.setAttribute(isStop ? "data-stopped" : "data-lit", "");
    if (isStop) tick(16);
    if (isStill()) return;
    if (isStop)
      running.set(
        slot,
        slot.animate(
          [0, -5, 4, -3, 2, 0].map((x) => ({ transform: move(x, 0) })),
          { duration: 300, easing: "ease-out" },
        ),
      );
    else play(slot, (share) => ({ transform: move(0, -3 * Math.sin(Math.min(1, share) * Math.PI)) }), 300, 22);
  };

  const self: RuleSentenceController = {
    update,
    choose,
    key,
    async tryOut(steps, onStep) {
      self.halt();
      const own = turn;
      let last: RuleStep | undefined;
      const show = async (step: RuleStep): Promise<boolean> => {
        if (own !== turn) return false;
        last = step;
        light(step);
        onStep(step);
        if (step.isMet === false) return false;
        if (step.slot !== undefined) await new Promise((resolve) => setTimeout(resolve, LIT));
        return own === turn;
      };
      const given = await steps;
      if (own !== turn) return undefined;
      if (Symbol.asyncIterator in given) {
        for await (const step of given) if (!(await show(step))) break;
      } else for (const step of given) if (!(await show(step))) break;
      if (own !== turn) return undefined;
      if (last?.isMet !== false) clear();
      return last;
    },
    halt() {
      turn++;
      clear();
    },
    destroy() {
      turn++;
      for (const flight of running.values()) flight.cancel();
      layer.replaceChildren();
      root.ownerDocument.removeEventListener("pointerdown", outside);
      controllers.delete(root);
    },
  };
  controllers.set(root, self);
  return self;
}

/** Puts the focus into what was opened: on the chosen option, the first one, or the first control. Nothing to do for a mouse that is elsewhere. */
export function focusRuleOptions(root: HTMLElement): void {
  const list = root.querySelector<HTMLElement>("[data-rule-options]");
  const target = list?.querySelector<HTMLElement>("[aria-selected=true]") ?? list?.querySelector<HTMLElement>("[data-rule-option], input, button, [tabindex]");
  if (target && holderOf(root.ownerDocument) !== target) moveFocus(target);
}

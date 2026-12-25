// A bubble that is three dots first and the message later. Reads its parts by attribute, so any markup works:
//   [data-typing-presence]          the bubble; has `data-typing` while the person types
//     [data-typing-skin]            its surface, a layer of its own
//     [data-typing-content]         the message. In the document already while the dots show, but not in the layout
//     [data-typing-dots]            three elements, in the lower start corner
// What CSS has to do for each state is in CLAUDE.md.
import { animateAfter, glide, reducesMotion, samplesDuration, springCurve, springValue, type AfterTiming } from "../gestures/index.tsx";
import { changesAtOnce, openStage, type Stage } from "../text-transition/stage.ts";

export interface TypingPresenceOptions {
  /** What takes the place in the list: the bubble with its avatar. @default the bubble */
  row?: () => HTMLElement | null;
  /** Comes in with the bubble and slides along when it grows. */
  avatar?: () => HTMLElement | null;
  /** `data-typing` was set or removed. */
  onChange?: (isTyping: boolean) => void;
  /** The person stopped without a message, and the gap is closed: take the row out. */
  onLeft?: () => void;
}

export interface TypingPresenceController {
  /**
   * `true`: the dots. `false`: the bubble grows into the message that is in its content; without one the row leaves.
   * `isNew`: the row was added just now and comes in.
   */
  show(isTyping: boolean, isNew?: boolean): void;
  destroy(): void;
}

const FAST = "cubic-bezier(0.2, 0, 0, 1)";
const FLUID = "cubic-bezier(0.32, 0.72, 0, 1)";
/** From word to word, in milliseconds. */
const CASCADE = 14;
/** A long message does not take longer than this until its last word starts. */
const LONGEST = 420;
/** So long an empty bubble waits for its message, in milliseconds: the text can come a moment after the end of the typing. */
const GRACE = 50;
/** So many rows on each side can be on a screen. */
const NEIGHBOURS = 20;

const controllers = new WeakMap<HTMLElement, TypingPresenceController>();

export function attachTypingPresence(root: HTMLElement, options: TypingPresenceOptions = {}): TypingPresenceController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const part = (name: string): HTMLElement => root.querySelector<HTMLElement>(`[data-typing-${name}]`)!;
  const [skin, content, dots] = [part("skin"), part("content"), part("dots")];
  let running: Animation[] = [];
  let stage: Stage | undefined;
  let hasLeft = false;
  let isLeaving = false;
  let waiting: ReturnType<typeof setTimeout> | undefined;

  const rowOf = (): HTMLElement => {
    const row = options.row?.() ?? root;
    const item = row.parentElement?.closest<HTMLElement>("li, [role=listitem]");
    return item?.childElementCount === 1 && item.firstElementChild === row ? item : row;
  };
  const neighbours = (): HTMLElement[] => {
    const row = rowOf();
    const all = ([...(row.parentElement?.children ?? [])] as HTMLElement[]).filter((element) => element.localName !== "script");
    const at = all.indexOf(row);
    return all.slice(Math.max(0, at - NEIGHBOURS), at + 1 + NEIGHBOURS).filter((element) => element !== row);
  };
  const play = (element: Element, frames: Keyframe[], timing: AfterTiming, wait = 0): Animation => {
    const animation = animateAfter(element, wait, frames, timing);
    running.push(animation);
    return animation;
  };

  /* The skin: from the box of the dots to the box of the message. ------------------------------- */
  let from = [0, 0, 0, 0];
  let radius = "0";
  const grown = springValue(1, {
    precision: 0.01,
    pose: (q) => [[skin, { clipPath: `inset(${from.map((side) => `${(side * (1 - q)).toFixed(2)}px`).join(" ")} round ${radius})` }]],
  });
  /** Everything is where it belongs, at once. */
  const settle = (): void => {
    grown.stop();
    skin.style.clipPath = "";
    for (const animation of running) animation.cancel();
    running = [];
    stage?.close();
    stage = undefined;
    root.removeAttribute("data-landing");
  };

  const hasMessage = (): boolean => content.childElementCount > 0 || content.textContent!.trim() !== "";

  const enter = (): void => {
    const row = rowOf();
    // The row is in its place already. Without it for a moment, to know where the others come from.
    row.style.display = "none";
    glide(neighbours(), () => (row.style.display = ""));
    if (reducesMotion() || typeof root.animate !== "function") return;
    const curve = springCurve(420, 24);
    const duration = samplesDuration(curve);
    const isRtl = getComputedStyle(root).direction === "rtl";
    root.style.transformOrigin = isRtl ? "100% 100%" : "0 100%";
    const side = isRtl ? 10 : -10;
    play(
      root,
      curve.map((q) => ({ opacity: Math.min(1, q * 2), transform: `translate(${side * (1 - q)}px, ${8 * (1 - q)}px) scale(${0.5 + 0.5 * q})` })),
      { duration },
    );
    const avatar = options.avatar?.();
    if (avatar)
      play(
        avatar,
        curve.map((q) => ({ opacity: Math.min(1, q * 2), transform: `scale(${0.4 + 0.6 * q})` })),
        { duration },
      );
  };

  /** The words of a plain message, one after the other, above the text that is there already. */
  const writeWords = (): void => {
    const words = content.textContent!.trim().split(/(\s+)/);
    stage = openStage(content);
    const step = Math.min(CASCADE, (2 * LONGEST) / words.length);
    let last: Animation | undefined;
    words.forEach((word, i) => {
      // Spaces stay text, so lines break where they do in the message.
      if (/^\s/.test(word)) return stage!.node.append(word);
      const span = root.ownerDocument.createElement("span");
      span.style.display = "inline-block";
      span.textContent = word;
      stage!.node.append(span);
      last = play(
        span,
        [
          { opacity: 0, filter: "blur(5px)", transform: "translateY(6px)" },
          { opacity: 1, filter: "blur(0px)", transform: "none" },
        ],
        { duration: 320, easing: FAST },
        (i / 2) * step,
      );
    });
    const mine = stage;
    if (last)
      last.onfinish = () => {
        if (stage !== mine) return;
        stage = undefined;
        mine.close();
      };
  };

  const say = (): void => {
    const row = rowOf();
    const avatar = options.avatar?.();
    const before = root.getBoundingClientRect();
    const points = ([...dots.children] as HTMLElement[]).map((dot) => dot.getBoundingClientRect());
    settle();
    glide(avatar && row !== root ? [...neighbours(), avatar] : neighbours(), () => root.removeAttribute("data-typing"));
    options.onChange?.(false);
    if (changesAtOnce(root)) return;
    const after = root.getBoundingClientRect();
    from = [before.top - after.top, after.right - before.right, after.bottom - before.bottom, before.left - after.left];
    const { borderTopLeftRadius, borderTopRightRadius, borderBottomRightRadius, borderBottomLeftRadius } = getComputedStyle(skin);
    radius = `${borderTopLeftRadius} ${borderTopRightRadius} ${borderBottomRightRadius} ${borderBottomLeftRadius}`;
    grown.set(0);
    grown.to(1, { stiffness: 300, damping: 27, velocity: 0, onRest: () => (skin.style.clipPath = "") });

    // Each dot becomes one of the first letters.
    const look = getComputedStyle(content);
    const box = content.getBoundingClientRect();
    const isRtl = look.direction === "rtl";
    const middle = box.top + (parseFloat(look.lineHeight) || 20) / 2;
    root.setAttribute("data-landing", "");
    ([...dots.children] as HTMLElement[]).forEach((dot, i) => {
      const [was, now] = [points[i]!, dot.getBoundingClientRect()];
      const start = [was.left - now.left, was.top - now.top];
      const letter = isRtl ? box.right - 4 - i * 8 : box.left + 4 + i * 8;
      const end = [letter - (now.left + now.width / 2), middle - (now.top + now.height / 2)];
      const landing = play(
        dot,
        [
          { transform: `translate(${start[0]}px, ${start[1]}px)`, opacity: 0.8 },
          { transform: `translate(${end[0]}px, ${end[1]}px) scale(0.5)`, opacity: 0 },
        ],
        { duration: 240, easing: FLUID, fill: "forwards" },
      );
      if (i === 0) landing.onfinish = () => root.removeAttribute("data-landing");
    });

    if (content.childElementCount) {
      play(
        content,
        [
          { opacity: 0, transform: "translateY(6px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 280, easing: FAST },
        90,
      );
    } else writeWords();
  };

  const leave = (): void => {
    const row = rowOf();
    isLeaving = true;
    const gone = (): void => {
      if (!isLeaving) return;
      isLeaving = false;
      hasLeft = true;
      glide(neighbours(), () => (row.style.display = "none"));
      settle();
      options.onLeft?.();
    };
    if (reducesMotion() || typeof row.animate !== "function") return gone();
    row.style.transformOrigin = getComputedStyle(row).direction === "rtl" ? "100% 100%" : "0 100%";
    play(row, [{}, { opacity: 0, transform: "scale(0.7)" }], { duration: 160, easing: FAST, fill: "forwards" }).onfinish = gone;
  };

  const self: TypingPresenceController = {
    show(isTyping, isNew = false) {
      const wasTyping = root.hasAttribute("data-typing");
      clearTimeout(waiting);
      if (isTyping) {
        const isBack = isLeaving || !wasTyping;
        isLeaving = false;
        if (isBack) settle();
        root.setAttribute("data-typing", "");
        options.onChange?.(true);
        if (isNew || hasLeft) enter();
        hasLeft = false;
      } else if (wasTyping && !isLeaving && !hasLeft) {
        const decide = (): void => (hasMessage() ? say() : leave());
        if (hasMessage()) say();
        else waiting = setTimeout(decide, GRACE);
      }
    },
    destroy() {
      clearTimeout(waiting);
      isLeaving = false;
      settle();
      controllers.delete(root);
    },
  };
  controllers.set(root, self);
  return self;
}

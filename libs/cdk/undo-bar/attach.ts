// A deleted row folds up where it was and waits. Reads its parts by attribute, so any markup works:
//   [data-undo-bar]                 the row; gets data-state
//     [data-undo-skin]              its surface, one layer that is cut to the shape of the bar
//     [data-undo-content]           the row as it was
//     [data-undo-pill]              the bar: as wide as its content, in the middle
//       [data-undo-ring]            optional: a circle whose line runs back with the time
//       [data-undo-button]
//     [data-undo-status]            optional: role="status"
// What CSS has to do for each state is in CLAUDE.md.
import { animateAfter, glide, holderOf, moveFocus, reducesMotion, springValue, usesPointer, watchInput } from "../gestures/index.tsx";

/** `"failed"` is `"idle"` again after `onCommit` was rejected. */
export type UndoBarState = "idle" | "pending" | "gone" | "failed";

export interface UndoBarOptions {
  /** Milliseconds to change one's mind. `Infinity` waits for ever. @default 5000 */
  duration?: number;
  /**
   * The time is over: delete it for real. Called exactly once for each deletion that was not taken back, also when the page or the
   * row goes away first. When it returns a promise that is rejected, the row comes back.
   */
  onCommit?: () => unknown;
  /** Taken back with the button in the bar. */
  onUndo?: () => void;
  onStateChange?: (state: UndoBarState, error?: unknown) => void;
  /** What a screen reader hears when the row folds. */
  announcement?: string;
  /** Goes into the status, to be seen and heard, when `onCommit` failed. */
  errorMessage?: string;
}

export interface UndoBarController {
  readonly state: UndoBarState;
  /** Folds the row and starts the clock. */
  remove(): void;
  /** Unfolds it, nothing is deleted. A row that is gone already is shown again; `onUndo` is not called for that. */
  undo(): void;
  /** Does not wait any longer. */
  commit(): void;
  destroy(): void;
}

const FAST = "cubic-bezier(0.2, 0, 0, 1)";

const controllers = new WeakMap<HTMLElement, UndoBarController>();

/** What takes the place in the list: the `li` around the row when the row is its only child. */
const itemOf = (row: HTMLElement): HTMLElement => {
  const item = row.closest<HTMLElement>("li, [role=listitem], [role=row]");
  return item && item !== row && item.childElementCount === 1 && item.firstElementChild === row ? item : row;
};

export function attachUndoBar(root: HTMLElement, options: UndoBarOptions = {}): UndoBarController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const { ownerDocument: document } = root;
  const view = document.defaultView!;
  const part = (name: string): HTMLElement | null => root.querySelector<HTMLElement>(`[data-undo-${name}]`);
  const skin = part("skin")!;
  const content = part("content")!;
  const pill = part("pill")!;
  const ring = root.querySelector<SVGGeometryElement>("[data-undo-ring]");
  const button = part("button");
  const status = part("status");
  watchInput(document);

  let state: UndoBarState = root.dataset.state === "gone" ? "gone" : "idle";
  /** A deletion nobody has heard of yet. */
  let isOwed = false;
  let isLeaving = false;
  let size = { width: 0, height: 0, pillWidth: 0, pillHeight: 0, radius: 0 };

  const setState = (next: UndoBarState, error?: unknown): void => {
    state = next;
    root.dataset.state = next;
    options.onStateChange?.(next, error);
  };
  const say = (text: string): void => {
    if (status) status.textContent = text;
  };
  const others = (): HTMLElement[] => {
    const item = itemOf(root);
    return ([...(item.parentElement?.children ?? [])] as HTMLElement[]).filter((element) => element !== item);
  };

  /* The shape ----------------------------------------------------------------------------------- */
  /** 0 = the row, 1 = the bar. */
  const fold = springValue(0, {
    precision: 0.01,
    pose(q) {
      const side = ((size.width - size.pillWidth) / 2) * q;
      const bottom = (Math.max(size.height, size.pillHeight) - size.height) * (1 - q) + Math.max(0, size.height - size.pillHeight) * q;
      const radius = size.radius + (size.pillHeight / 2 - size.radius) * q;
      return [[skin, { clipPath: `inset(0px ${side.toFixed(2)}px ${bottom.toFixed(2)}px ${side.toFixed(2)}px round ${radius.toFixed(2)}px)` }]];
    },
  });
  const measure = (): void => {
    size = {
      width: root.offsetWidth,
      height: root.offsetHeight,
      pillWidth: pill.offsetWidth,
      pillHeight: pill.offsetHeight,
      radius: parseFloat(getComputedStyle(skin).borderTopLeftRadius) || 0,
    };
    skin.style.height = `${Math.max(size.height, size.pillHeight)}px`;
  };
  /** A bar stays in the middle when the page gets wider; pixels would not. */
  const restAsBar = (): void => {
    const bottom = Math.max(0, size.height - size.pillHeight);
    const side = `calc(50% - ${size.pillWidth / 2}px)`;
    skin.style.clipPath = `inset(0px ${side} ${bottom}px ${side} round ${size.pillHeight / 2}px)`;
  };
  const restAsRow = (): void => {
    skin.style.height = "";
    skin.style.clipPath = "";
  };

  const fades = new Map<HTMLElement, Animation>();
  /** `from`: how visible it was before the state changed. */
  const fade = (element: HTMLElement, isShown: boolean, from: number): void => {
    fades.get(element)?.cancel();
    if (reducesMotion()) return;
    const at = (opacity: number): Keyframe => ({ opacity, filter: `blur(${4 * (1 - opacity)}px)`, visibility: "visible" });
    const wait = isShown && !from ? 90 : 0;
    const animation = animateAfter(element, wait, [at(from), at(isShown ? 1 : 0)], { duration: isShown ? 220 : 120, easing: FAST });
    fades.set(element, animation);
  };
  const visibilityOf = (element: HTMLElement): number => {
    const look = getComputedStyle(element);
    return look.visibility === "hidden" ? 0 : Number(look.opacity);
  };
  /** Changes the state; everything goes on from how it looks at this moment. */
  const turn = (next: UndoBarState, change?: () => void, error?: unknown): void => {
    const isBar = next === "pending";
    const seen = [visibilityOf(content), visibilityOf(pill)] as const;
    glide(
      others(),
      () => {
        change?.();
        setState(next, error);
        // It may come back with another height: a message, or a narrower page.
        if (!isBar) measure();
      },
      { list: itemOf(root).parentElement },
    );
    fade(content, !isBar, seen[0]);
    fade(pill, isBar, seen[1]);
    fold.to(isBar ? 1 : 0, { stiffness: isBar ? 360 : 320, damping: isBar ? 30 : 28, onRest: isBar ? restAsBar : restAsRow });
  };

  /* The clock ----------------------------------------------------------------------------------- */
  const holds = new Set<"pointer" | "focus" | "hidden">();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let left = 0;
  let since = 0;
  let turning: Animation | undefined;

  const run = (): void => {
    if (state !== "pending" || isLeaving || timer !== undefined || holds.size || left === Infinity) return;
    since = performance.now();
    timer = setTimeout(leave, left);
    turning?.play();
  };
  const pause = (): void => {
    if (timer === undefined) return;
    clearTimeout(timer);
    timer = undefined;
    left = Math.max(0, left - (performance.now() - since));
    turning?.pause();
  };
  const stopClock = (): void => {
    clearTimeout(timer);
    timer = undefined;
    // The ring stays as it is while the bar fades.
    turning?.pause();
    holds.clear();
  };
  const hold = (why: "pointer" | "focus" | "hidden", isOn: boolean): void => {
    if (isOn) {
      holds.add(why);
      pause();
    } else if (holds.delete(why)) run();
  };

  /* The end ------------------------------------------------------------------------------------- */
  const fail = (error: unknown): void => {
    const item = itemOf(root);
    if (!root.isConnected) return;
    const message = options.errorMessage ?? "";
    turn("failed", () => ((item.style.display = ""), say(message)), error);
  };
  const tell = (): void => {
    if (!isOwed) return;
    isOwed = false;
    try {
      const answer = options.onCommit?.();
      if (answer instanceof Promise) answer.catch(fail);
    } catch (error) {
      fail(error);
    }
  };
  /** The next row takes over the keyboard. */
  const passFocus = (): void => {
    const item = itemOf(root);
    if (!root.contains(document.activeElement)) return;
    const all = others();
    const next = all.find((element) => item.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING && element.offsetHeight) ?? all.at(-1);
    const target = next?.querySelector<HTMLElement>("[data-undo-trigger], a[href], button:not(:disabled), input, [tabindex='0']");
    if (target) moveFocus(target);
  };
  const vanish = (): void => {
    isLeaving = false;
    glide(
      others(),
      () => {
        passFocus();
        itemOf(root).style.display = "none";
        setState("gone");
      },
      { list: itemOf(root).parentElement },
    );
    tell();
  };
  function leave(): void {
    if (state !== "pending" || isLeaving) return;
    isLeaving = true;
    stopClock();
    if (reducesMotion()) return vanish();
    const animation = root.animate([{}, { opacity: 0, transform: "scale(0.92)" }], { duration: 180, easing: FAST, fill: "forwards" });
    animation.onfinish = () => {
      if (isLeaving) vanish();
      animation.cancel();
    };
  }

  /* What the person does ------------------------------------------------------------------------ */
  const enter = (event: PointerEvent): void => {
    if (event.pointerType === "mouse") hold("pointer", true);
  };
  const exit = (): void => hold("pointer", false);
  // Focus that came with a click does not count, or the clock would never go on.
  let isMoved = false;
  const focusIn = (): void => {
    if (!isMoved && !usesPointer(document)) hold("focus", true);
  };
  const focusOut = (event: FocusEvent): void => {
    if (!pill.contains(event.relatedTarget as Node | null)) hold("focus", false);
  };
  const seen = (): void => hold("hidden", document.hidden);
  /** The last moment in which something can still be sent. */
  const goAway = (): void => {
    if (!isOwed) return;
    stopClock();
    isLeaving = false;
    itemOf(root).style.display = "none";
    setState("gone");
    tell();
  };
  pill.addEventListener("pointerenter", enter);
  pill.addEventListener("pointerleave", exit);
  pill.addEventListener("focusin", focusIn);
  pill.addEventListener("focusout", focusOut);
  document.addEventListener("visibilitychange", seen);
  view.addEventListener("pagehide", goAway);

  const self: UndoBarController = {
    get state() {
      return state;
    },
    remove() {
      if (state === "pending" || state === "gone") return;
      // The message of a failed deletion makes the row taller.
      say("");
      const holder = holderOf(document);
      const hadFocus = holder !== null && root.contains(holder);
      // On its way back it still has the size of the row it was folded from.
      if (!fold.isMoving) measure();
      isOwed = true;
      left = options.duration ?? 5000;
      turn("pending");
      say(options.announcement ?? "");
      if (ring && left !== Infinity) {
        // A little further than its length: round ends would leave a dot.
        const length = ring.getTotalLength();
        turning?.cancel();
        turning = ring.animate(
          [
            { strokeDasharray: `${length} ${length * 1.2}`, strokeDashoffset: 0 },
            { strokeDasharray: `${length} ${length * 1.2}`, strokeDashoffset: length * 1.1 },
          ],
          { duration: left, fill: "forwards" },
        );
        turning.pause();
      }
      root.toggleAttribute("data-timeless", left === Infinity);
      if (hadFocus) {
        // Asked here and not on `focusin`: on the first press of a page the event being handled is the only sign of a pointer.
        const isKeyboard = !usesPointer(document);
        isMoved = true;
        moveFocus(button);
        isMoved = false;
        if (isKeyboard) holds.add("focus");
      }
      if (document.hidden) holds.add("hidden");
      run();
    },
    undo() {
      if (state === "gone") return turn("idle", () => ((itemOf(root).style.display = ""), say("")));
      if (state !== "pending" || isLeaving) return;
      const holder = holderOf(document);
      const hadFocus = holder !== null && root.contains(holder);
      stopClock();
      isOwed = false;
      turn("idle");
      say("");
      if (hadFocus) moveFocus(content.querySelector<HTMLElement>("[data-undo-trigger]"));
      options.onUndo?.();
    },
    commit: leave,
    destroy() {
      goAway();
      stopClock();
      turning?.cancel();
      fold.stop();
      restAsRow();
      for (const animation of fades.values()) animation.cancel();
      pill.removeEventListener("pointerenter", enter);
      pill.removeEventListener("pointerleave", exit);
      pill.removeEventListener("focusin", focusIn);
      pill.removeEventListener("focusout", focusOut);
      document.removeEventListener("visibilitychange", seen);
      view.removeEventListener("pagehide", goAway);
      controllers.delete(root);
    },
  };
  controllers.set(root, self);
  return self;
}

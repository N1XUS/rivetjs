import type { SlideBar } from "./bar.ts";
import type { SlideCircle } from "./circle.ts";
import { buzz, shake } from "./feedback.ts";
import type { SlideThumb } from "./thumb.ts";
import type { SlideToConfirmController, SlideToConfirmOptions, SlideToConfirmState } from "./types.ts";

/** The circle stays at least this many ms, so that a quick answer does not flash. */
const SHORTEST_WAIT = 450;

/** What the way from the confirmation to the answer moves. */
interface AnswerSources {
  /** The measured bar with its parts. */
  bar: SlideBar;
  /** The thumb, which goes to the end and back. */
  thumb: SlideThumb;
  /** The bar as a circle while it waits. */
  circle: SlideCircle;
  /** What the app asks for. */
  options: SlideToConfirmOptions;
  /** Takes the thumb out of the hand. */
  cancelDrag: () => void;
}

/** The state of the bar and what changes it. */
interface SlideAnswer extends Pick<SlideToConfirmController, "state" | "confirm" | "show" | "reset"> {
  /** Drops every timer and every promise that is still open. */
  stop(): void;
}

/** Creates the way from the confirmation to the answer: it waits for the app, then shows how it went. */
export function createAnswer({ bar, thumb, circle, options, cancelDrag }: AnswerSources): SlideAnswer {
  const { root } = bar;
  let state: SlideToConfirmState = "idle";
  /** Counts the runs. An answer that comes in another run belongs to nobody. */
  let run = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** Ends the run that is going on. */
  const stop = (): void => {
    run++;
    clearTimeout(timer);
  };
  /** Writes the state to the page and tells the app. */
  const setState = (next: SlideToConfirmState, error?: unknown): void => {
    state = next;
    if (next === "idle") root.removeAttribute("data-state");
    else root.setAttribute("data-state", next);
    options.onStateChange?.(next, error);
  };
  /** Waits until the page shows what the app renders for the new state. */
  const afterRender = (then: () => void, ms = 20): void => {
    const mine = run;
    setTimeout(() => mine === run && then(), ms);
  };

  /** Lets the thumb spring back, with the error. */
  const fail = (error: unknown): void => {
    root.setAttribute("data-failed", "");
    setState("idle", error);
    buzz(options, 30);
    afterRender(() => {
      bar.measure();
      circle.open();
      thumb.back();
      shake(root);
    });
  };
  /** Opens the circle for the answer. */
  const succeed = (ms?: number): void => {
    setState("done");
    afterRender(() => {
      circle.measure(true);
      buzz(options, 14);
      circle.openForResult();
    }, ms);
    if (options.resetAfter !== undefined) timer = setTimeout(answer.reset, options.resetAfter);
  };
  /** Puts the thumb at the end and closes the bar to a circle. */
  const close = (isFelt: boolean): void => {
    bar.wake();
    cancelDrag();
    thumb.put(true);
    if (isFelt) buzz(options, 24);
    circle.empty();
    setState("waiting");
    circle.measure(state === "done");
    circle.close();
  };

  const answer: SlideAnswer = {
    get state() {
      return state;
    },
    confirm() {
      if (state !== "idle" || options.isDisabled) return;
      close(true);
      const mine = ++run;
      const since = performance.now();
      /** Goes on when the circle was there long enough, unless something else has begun. */
      const settle = (then: () => void): void => {
        if (mine !== run) return;
        const left = Math.max(0, SHORTEST_WAIT - (performance.now() - since));
        timer = setTimeout(() => mine === run && then(), left);
      };
      // Called right here, not in a promise: a payment sheet needs the press that is still going on.
      try {
        Promise.resolve(options.onConfirm?.()).then(
          () => settle(succeed),
          (error: unknown) => settle(() => fail(error)),
        );
      } catch (error) {
        settle(() => fail(error));
      }
    },
    show(next, isInstant) {
      if (next === state) return;
      if (next === "idle") return answer.reset();
      stop();
      const isOpen = state !== "waiting";
      if (isOpen) close(false);
      // The words of the bar are gone before the answer comes.
      if (next === "done") succeed(isOpen ? 180 : undefined);
      if (!isInstant) return;
      // The app has rendered nothing yet that would change the width.
      if (next === "done") circle.measure(true);
      run++;
      circle.jump();
    },
    reset() {
      stop();
      if (state === "idle") return;
      root.removeAttribute("data-failed");
      thumb.put(false);
      setState("idle");
      circle.open(bar.rest);
    },
    stop,
  };
  return answer;
}

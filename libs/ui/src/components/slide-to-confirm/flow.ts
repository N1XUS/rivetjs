import { controllable, setControlledValue } from "@rivetjs/cdk/interactions";
import { attachSlideToConfirm } from "@rivetjs/cdk/slide-to-confirm";
import type {
  SlideToConfirmController,
  SlideToConfirmOptions,
  SlideToConfirmState,
} from "@rivetjs/cdk/slide-to-confirm";
import { batch, signal, untrack } from "@rivetjs/reactivity";

import type { Given } from "../../utils/given.ts";
import { accessorIfLive } from "../../utils/live.tsx";
import type { SlideToConfirmSlide } from "./context.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { SlideToConfirmLabels } from "./labels.ts";

/** The props that decide what the bar does. */
export interface FlowProps {
  /**
   * The state, for an app that decides it elsewhere: a signal, or a value with `onStateChange`. Set it to `"idle"` to start again, to
   * `"waiting"` and `"done"` to show what happens somewhere else. `onConfirm` runs only for the thumb and the keys.
   */
  state?: Given<SlideToConfirmState>;
  /** Runs at the end of the way. The bar waits for the promise. */
  onConfirm?: () => unknown;
  /** Called with `"idle"`, `"waiting"` and `"done"`. After a failure it is `"idle"` again, with the error. */
  onStateChange?: (state: SlideToConfirmState, error?: unknown) => void;
  /** Called with `0` to `1` while the thumb moves. The same number is in `--slide-progress` then. Read once. */
  onProgress?: (progress: number) => void;
  /** Ready for the next time this many milliseconds after it is done. Without it the bar stays done. */
  resetAfter?: number;
  /** Stops the thumb and the keys. */
  isDisabled?: boolean;
  /** No vibration at the end of the way and with the answer. */
  isSilent?: boolean;
  /** Every word beside `label`, all of them or some. */
  labels?: Partial<SlideToConfirmLabels>;
}

/** The bar as its root sees it. */
interface SlideFlow {
  /** What the parts and the app get. */
  slide: SlideToConfirmSlide;
  /** The state in the first picture, on the server and in the page. */
  first: SlideToConfirmState;
  /** Tells whether the app holds the state. */
  isControlled: boolean;
  /** Attaches the behaviour at its first use. */
  attach: () => SlideToConfirmController | undefined;
  /** Goes to the state that the app has set. */
  follow: () => void;
  /** Takes the behaviour away, if there is any. */
  destroy: () => void;
}

/** Connects the behaviour of the cdk with the props and the signals of the root. */
export function createSlideFlow(props: FlowProps, root: () => HTMLElement | undefined): SlideFlow {
  const given = typeof props.state === "function" ? props.state : accessorIfLive(props, "state");
  // `onStateChange` is called below, with the error, and also when the app does not follow.
  const asked = controllable<SlideToConfirmState>(given as SlideToConfirmState | undefined, "idle", () => {});
  const first = untrack(asked.value);
  const state = signal<SlideToConfirmState>(first);
  const failure = signal("");
  const progress = signal(0);
  /** A part has read the progress. */
  let isWatched = false;
  /** The app itself has set the state, so it is not told about it. */
  let isAsked = false;
  let controller: SlideToConfirmController | undefined;

  /** Finds the words for a failure, which an app may build from the error. */
  const errorText = (error: unknown): string => {
    const text = props.labels?.error ?? DEFAULT_LABELS.error;
    return typeof text === "function" ? text(error) : text;
  };
  /** Tells the parts and the app how far the thumb is. */
  const report = (next: number): void => {
    if (isWatched) progress.set(next);
    props.onProgress?.(next);
  };
  /** Collects what the behaviour asks for. Getters keep a live prop live. */
  const optionsFor = (element: HTMLElement): SlideToConfirmOptions => {
    const options: SlideToConfirmOptions = {
      get isDisabled() {
        return untrack(() => props.isDisabled);
      },
      get isSilent() {
        return untrack(() => props.isSilent);
      },
      get resetAfter() {
        return untrack(() => props.resetAfter);
      },
      valueText: (percent, isReady) =>
        untrack(() => (props.labels?.value ?? DEFAULT_LABELS.value)(percent, isReady)),
      onConfirm: () => props.onConfirm?.(),
      onStateChange(next, error) {
        const isFailed = next === "idle" && element.hasAttribute("data-failed");
        batch(() => {
          state.set(next);
          failure.set(isFailed ? errorText(error) : "");
        });
        if (isAsked) return;
        if (asked.isSignal) setControlledValue(asked, next);
        props.onStateChange?.(next, error);
      },
      // Following every movement costs the page, so only when somebody listens.
      onProgress: props.onProgress || isWatched ? report : undefined,
    };
    return options;
  };
  /** Attaches the behaviour once, so that a page nobody touches runs nothing. */
  const attach = (): SlideToConfirmController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      if (controller) return controller;
      // Server and page agree on it from the first picture; the bar itself starts at rest.
      if (first !== "idle") element.removeAttribute("data-state");
      return (controller = attachSlideToConfirm(element, optionsFor(element)));
    });

  const slide: SlideToConfirmSlide = {
    state,
    progress() {
      isWatched = true;
      return progress();
    },
    error: failure,
    confirm: () => attach()?.confirm(),
    reset: () => attach()?.reset(),
  };
  const flow: SlideFlow = {
    slide,
    first,
    isControlled: asked.isControlled,
    attach,
    follow() {
      const next = asked.value();
      const bar = attach();
      if (!bar || bar.state === next) return;
      isAsked = true;
      // In one step: "done" from the start is not announced as waiting first.
      untrack(() => batch(() => bar.show(next, first === next && state() === next)));
      isAsked = false;
    },
    destroy: () => controller?.destroy(),
  };
  return flow;
}

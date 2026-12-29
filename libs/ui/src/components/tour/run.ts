import { holderOf, moveFocus } from "@rivetjs/cdk/gestures";
import { attachTour, canLight } from "@rivetjs/cdk/tour";
import type { TourController } from "@rivetjs/cdk/tour";
import { signal, untrack } from "@rivetjs/reactivity";

import { readGiven, writeGiven } from "../../utils/given.ts";
import type { Given } from "../../utils/given.ts";
import type { TourState, TourStep } from "./context.ts";

/** How a tour ended. `done`: the last step was confirmed. `closed`: the person left before. */
export type TourEndReason = "done" | "closed";

/** The props that say which step is shown and hear about changes. */
export interface TourRunProps {
  /** What the tour shows, in this order. */
  steps: readonly TourStep[];
  /** Whether the tour runs: a value, an accessor or a two-way Signal. */
  isOpen?: Given<boolean>;
  /** Called with `false` when the person ends the tour. */
  onOpenChange?: (isOpen: boolean) => void;
  /** The step, from 0. A value, an accessor or a two-way Signal. Without it a tour begins with the first step each time. */
  step?: Given<number>;
  /** Called with the index of the step the tour goes to. */
  onStepChange?: (step: number) => void;
  /** Called once at the end, with what ended the tour. */
  onEnd?: (reason: TourEndReason) => void;
  /** `false`: a press beside the note does not go on, for steps that ask for something. @default true */
  isAdvancingOutside?: boolean;
}

/** One tour from its opening to its end. */
export interface TourRun {
  /** Tells whether the layer is on the page, also while it fades out. */
  isRendered: () => boolean;
  /** The step the note shows, by its index in `steps`. */
  shown: () => number;
  /** The steps that have something to light up, by index. */
  there: () => readonly number[];
  /** The step and the ways on, as apps get them. */
  state: TourState;
  /** Starts light and note as soon as the layer is on the page. */
  begin: () => void;
  /** Does what the app asks for. Reads `isOpen` and `step`, so call it in an effect. */
  follow: () => void;
  /** Stops the light and the note at once, without a way back. */
  destroy: () => void;
}

/** Decides which step comes next, when the tour ends and who gets the focus back. */
export function createTourRun(props: TourRunProps, layer: () => HTMLElement | null | undefined): TourRun {
  const isRendered = signal(false);
  const shown = signal(0);
  const there = signal<readonly number[]>([]);
  let controller: TourController | undefined;
  let opener: HTMLElement | null = null;
  let isRunning = false;
  /** The step the app knows of. */
  let told = 0;

  /* Steps ----------------------------------------------------------------------------------------- */

  /** Finds what a step lights up, nothing when it is not there or cannot be seen. */
  const elementOf = (index: number): Element | undefined => {
    const target = props.steps[index]?.target;
    const element = typeof target === "string" ? document.querySelector(target) : target?.();
    return canLight(element) ? element : undefined;
  };

  /** The nearest step from `index` on, in one direction, that has something to light up. */
  const usableFrom = (index: number, direction: 1 | -1): number => {
    let at = index;
    while (at >= 0 && at < props.steps.length && !elementOf(at)) at += direction;
    return at;
  };

  /** Looks again which steps have something to light up. */
  const recount = (): void => {
    const now = props.steps.map((_, at) => at).filter(elementOf);
    if (now.join() !== there().join()) there.set(now);
  };

  /** Shows a step: first its words, then light and note go there. */
  const show = (index: number): void =>
    untrack(() => {
      const target = elementOf(index);
      if (!target || !controller) return;
      recount();
      shown.set(index);
      if (index !== told) {
        told = index;
        writeGiven(props.step, index);
        props.onStepChange?.(index);
      }
      // The words are in the note before it is measured.
      queueMicrotask(() => isRunning && controller?.go(target));
    });

  /** Goes to the next step in one direction, and ends the tour after the last. */
  const move = (direction: 1 | -1): void =>
    untrack(() => {
      const index = usableFrom(shown() + direction, direction);
      if (index >= props.steps.length) end("done");
      else if (index >= 0) show(index);
    });

  /* Opening and closing --------------------------------------------------------------------------- */

  /** Starts the tour with the step the app asks for, or with the first. */
  const enter = (): void =>
    untrack(() => {
      if (isRunning) return;
      isRunning = true;
      opener = holderOf(document);
      told = readGiven(props.step) ?? 0;
      shown.set(usableFrom(told, 1));
      const hasNothingToShow = shown() >= props.steps.length;
      if (hasNothingToShow) return end("done");
      recount();
      if (isRendered()) begin();
      else isRendered.set(true);
    });

  /** Attaches the behaviour to the layer and shows the first step. */
  const begin = (): void =>
    untrack(() => {
      const element = layer();
      if (!element || !isRunning || controller) return;
      controller = attachTour(element, {
        get isAdvancingOutside() {
          return untrack(() => props.isAdvancingOutside);
        },
        onMove(to) {
          if (to === "close") end("closed");
          else move(to === "next" ? 1 : -1);
        },
      });
      show(shown());
    });

  /** Lets the layer fade out and gives the focus back at once. */
  const leave = (): void => {
    isRunning = false;
    const last = controller;
    controller = undefined;
    void last?.close().then(() => {
      last.destroy();
      if (!isRunning) isRendered.set(false);
    });
    moveFocus(opener);
  };

  /** Ends the tour from inside and tells the app why. */
  const end = (reason: TourEndReason): void =>
    untrack(() => {
      if (!isRunning) return;
      leave();
      writeGiven(props.isOpen, false);
      props.onOpenChange?.(false);
      props.onEnd?.(reason);
    });

  const state: TourState = {
    step: () => props.steps[shown()] ?? { target: "", title: "" },
    index: () => there().indexOf(shown()),
    count: () => there().length,
    isFirst: () => shown() === there()[0],
    isLast: () => shown() === there().at(-1),
    next: () => move(1),
    back: () => move(-1),
    close: () => end("closed"),
  };

  const run: TourRun = {
    isRendered,
    shown,
    there,
    state,
    begin,
    follow() {
      const isOpen = readGiven(props.isOpen) ?? false;
      const step = readGiven(props.step);
      const isOtherStep = step !== undefined && step !== untrack(shown);
      if (isOpen !== isRunning) {
        if (isOpen) enter();
        else leave();
      } else if (isOpen && isOtherStep) {
        told = step;
        show(step);
      }
    },
    destroy: () => controller?.destroy(),
  };
  return run;
}

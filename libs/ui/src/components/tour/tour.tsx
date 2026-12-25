// Tour: one soft light that walks from control to control, and a note that walks with it.
// Spec: docs/design/specs/2026-12-24-small-components-design.md.
// - Behaviour is `attachTour` of `@rivetjs/cdk/tour`; this file is markup, which step comes next and who has the focus back.
// - The server renders nothing: a tour is opened by the app.
import { holderOf, moveFocus } from "@rivetjs/cdk/gestures";
import { createId } from "@rivetjs/cdk/id";
import { Portal } from "@rivetjs/cdk/portal";
import { attachTour, canLight } from "@rivetjs/cdk/tour";
import type { TourController } from "@rivetjs/cdk/tour";
import type { TextAnimation } from "@rivetjs/cdk/text-transition";
import { Icon } from "@rivetjs/kit/icon";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, For, ref as createRef, Show } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { X } from "lucide";

import { tourVariants } from "../../../styles/src/components/tour/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";
import { ButtonRoot } from "../button/button.tsx";
import { TextSwapRoot } from "../text-swap/text-swap.tsx";

const SLOTS = tourVariants();
/** The text before is gone when this one comes: two of them on the same lines cannot be read. */
const NEXT_TEXT: TextAnimation = {
  by: "word",
  stagger: 12,
  spread: 160,
  duration: 260,
  delay: 90,
  from: { y: 0.5, blur: 3, scale: 1 },
  leave: { duration: 100, stagger: 0 },
};

/* -------------------------------------------------------------------------------------------------
 * Tour Root
 * -----------------------------------------------------------------------------------------------*/
interface TourStep {
  /** A selector, or a function that finds the element. A target that is not on the page or cannot be seen is skipped. */
  target: string | (() => Element | null | undefined);
  /** Two or three words. */
  title: string;
  /** One sentence. */
  text: string;
}

/** `done`: the last step was confirmed. `closed`: the person left before. */
type TourEndReason = "done" | "closed";

interface TourRootProps {
  steps: readonly TourStep[];
  /** A value, an accessor or a two-way Signal. */
  isOpen?: boolean | Signal<boolean> | (() => boolean);
  onOpenChange?: (isOpen: boolean) => void;
  /** The step, from 0. A value, an accessor or a two-way Signal. Without it a tour begins with the first step each time. */
  step?: number | Signal<number> | (() => number);
  onStepChange?: (step: number) => void;
  onEnd?: (reason: TourEndReason) => void;
  /** Class of the note. */
  class?: string;
  /** @default "Next" */
  nextLabel?: string;
  /** @default "Back" */
  backLabel?: string;
  /** On the last step. @default "Done" */
  doneLabel?: string;
  /** @default "End the tour" */
  closeLabel?: string;
  /** What a screen reader hears before the title. @default "Step 2 of 4" */
  stepLabel?: (step: number, count: number) => string;
}

const write = <T,>(given: unknown, next: T): void => {
  if (typeof given === "function" && "set" in given) (given as Signal<T>).set(next);
};

const TourRoot = (props: TourRootProps): JSX.Element => {
  portalTheme();
  const [local] = splitLive(props, [
    "backLabel",
    "class",
    "closeLabel",
    "doneLabel",
    "isOpen",
    "nextLabel",
    "onEnd",
    "onOpenChange",
    "onStepChange",
    "step",
    "stepLabel",
    "steps",
  ]);
  const id = createId();
  const layer = createRef<HTMLDivElement>();
  const isRendered = signal(false);
  /** The step the note shows. */
  const shown = signal(0);
  /** The steps that have something to light up, by index. */
  const there = signal<readonly number[]>([]);
  let tour: TourController | undefined;
  let opener: HTMLElement | null = null;
  let isRunning = false;
  /** The step the app knows of. */
  let told = 0;

  const isOpen = (): boolean => {
    const given = local.isOpen;
    return (typeof given === "function" ? given() : given) ?? false;
  };
  const asked = (): number | undefined => {
    const given = local.step;
    return typeof given === "function" ? given() : given;
  };
  const elementOf = (index: number): Element | undefined => {
    const target = local.steps[index]?.target;
    const element = typeof target === "string" ? document.querySelector(target) : target?.();
    return canLight(element) ? element : undefined;
  };
  /** The next step from `index` on, in one direction, that has something to light up. */
  const usable = (index: number, by: 1 | -1): number => {
    let at = index;
    while (at >= 0 && at < local.steps.length && !elementOf(at)) at += by;
    return at;
  };

  const show = (index: number): void =>
    untrack(() => {
      const target = elementOf(index);
      if (!target || !tour) return;
      const usableNow = local.steps.map((_, at) => at).filter(elementOf);
      if (usableNow.join() !== there().join()) there.set(usableNow);
      shown.set(index);
      if (index !== told) {
        told = index;
        write(local.step, index);
        local.onStepChange?.(index);
      }
      // The words are in the note before it is measured.
      queueMicrotask(() => isRunning && tour?.go(target));
    });
  const end = (reason: TourEndReason): void =>
    untrack(() => {
      if (!isRunning) return;
      leave();
      write(local.isOpen, false);
      local.onOpenChange?.(false);
      local.onEnd?.(reason);
    });
  const move = (by: 1 | -1): void =>
    untrack(() => {
      const index = usable(shown() + by, by);
      if (index >= local.steps.length) end("done");
      else if (index >= 0) show(index);
    });

  function leave(): void {
    isRunning = false;
    const last = tour;
    tour = undefined;
    void last?.close().then(() => {
      last.destroy();
      if (!isRunning) isRendered.set(false);
    });
    moveFocus(opener);
  }
  const enter = (): void =>
    untrack(() => {
      if (isRunning) return;
      isRunning = true;
      opener = holderOf(document);
      told = asked() ?? 0;
      shown.set(usable(told, 1));
      // Nothing on this page to show.
      if (shown() >= local.steps.length) return end("done");
      if (isRendered()) begin();
      else isRendered.set(true);
    });
  function begin(): void {
    untrack(() => {
      const element = layer();
      if (!element || !isRunning || tour) return;
      tour = attachTour(element, { onMove: (to) => (to === "close" ? end("closed") : move(to === "next" ? 1 : -1)) });
      show(shown());
    });
  }

  clientEffect(
    () => {
      const next = isOpen();
      const step = asked();
      if (next !== isRunning) {
        if (next) enter();
        else leave();
      } else if (next && step !== undefined && step !== untrack(shown)) {
        told = step;
        show(step);
      }
    },
    { when: "interaction" },
  );
  onCleanup(() => tour?.destroy());

  const step = (): TourStep => local.steps[shown()] ?? { target: "", title: "", text: "" };
  const isLast = (): boolean => shown() === there().at(-1);
  return (
    <Show when={isRendered()}>
      {() => (
        <Portal onPlaced={begin}>
          <div ref={layer} class={SLOTS.base()} data-slot="tour" data-tour="">
            <div aria-hidden="true" class={SLOTS.light()} data-slot="tour-light" data-tour-light="" />
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby={`${id}-title`}
              aria-describedby={`${id}-text`}
              tabIndex={-1}
              class={composeSlotClassName(SLOTS.note, local.class)}
              data-slot="tour-note"
              data-tour-note=""
            >
              <div aria-live="polite" aria-atomic="true">
                <span class={SLOTS.step()}>{(local.stepLabel ?? ((at, of) => `Step ${at} of ${of}`))(there().indexOf(shown()) + 1, there().length)}</span>
                <h2 id={`${id}-title`} class={SLOTS.title()} data-slot="tour-title">
                  <TextSwapRoot animation="status">{step().title}</TextSwapRoot>
                </h2>
                <p id={`${id}-text`} class={SLOTS.text()} data-slot="tour-text">
                  <TextSwapRoot animation={NEXT_TEXT}>{step().text}</TextSwapRoot>
                </p>
              </div>
              <div class={SLOTS.actions()} data-slot="tour-actions">
                <span aria-hidden="true" class={SLOTS.dots()} data-slot="tour-dots">
                  <For each={there()} by={(index) => index}>
                    {(index) => <i class={SLOTS.dot()} data-current={index() === shown() ? "" : undefined} />}
                  </For>
                </span>
                <ButtonRoot
                  variant="ghost"
                  class={SLOTS.back()}
                  data-slot="tour-back"
                  isDisabled={shown() === there()[0]}
                  onPress={() => {
                    if (shown() === there()[1]) moveFocus(layer()?.querySelector<HTMLElement>("[data-tour-focus]"));
                    move(-1);
                  }}
                >
                  {local.backLabel ?? "Back"}
                </ButtonRoot>
                <ButtonRoot variant="ghost" class={SLOTS.next()} data-slot="tour-next" data-tour-focus="" onPress={() => move(1)}>
                  {isLast() ? (local.doneLabel ?? "Done") : (local.nextLabel ?? "Next")}
                </ButtonRoot>
              </div>
              <ButtonRoot
                isIconOnly
                variant="ghost"
                class={SLOTS.close()}
                aria-label={local.closeLabel ?? "End the tour"}
                data-slot="tour-close"
                onPress={() => end("closed")}
              >
                <Icon icon={X} />
              </ButtonRoot>
            </div>
          </div>
        </Portal>
      )}
    </Show>
  );
};

export { TourRoot };
export type { TourEndReason, TourRootProps, TourStep };

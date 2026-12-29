import { moveFocus } from "@rivetjs/cdk/gestures";
import { createId } from "@rivetjs/cdk/id";
import { Portal } from "@rivetjs/cdk/portal";
import { onCleanup } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef, Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { tourVariants } from "../../../styles/src/components/tour/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { portalTheme } from "../../utils/portal-theme.ts";
import { TourContext } from "./context.ts";
import type { TourContextValue, TourState } from "./context.ts";
import { TourActions, TourClose } from "./controls.tsx";
import { DEFAULT_LABELS } from "./labels.ts";
import type { TourLabels } from "./labels.ts";
import { createTourRun } from "./run.ts";
import type { TourRunProps } from "./run.ts";
import { TourContent, TourStepPart } from "./words.tsx";

const SLOTS = tourVariants();

/** What an app passes to `Tour`. `class` and the props of a `div` go to the note. */
export interface TourRootProps extends ElementProps<"div">, TourRunProps {
  /** The inside of the note. @default `Tour.Step`, `Tour.Content`, `Tour.Actions` and `Tour.Close` */
  children?: PartChildren<TourState>;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<TourLabels>;
}

/** One soft light that walks from control to control, and a note that walks with it. Draws nothing until it is opened. */
export const TourRoot = (props: TourRootProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "isAdvancingOutside",
    "isOpen",
    "labels",
    "onEnd",
    "onOpenChange",
    "onStepChange",
    "ref",
    "step",
    "steps",
  ]);
  const id = createId();
  const layer = createRef<HTMLDivElement>();
  const run = createTourRun(local, layer);
  const { state } = run;
  const { step } = state;
  clientEffect(() => run.follow(), { when: "interaction" });
  onCleanup(run.destroy);

  /** Finds a part of this tour by its attribute, nothing while the tour is closed. */
  const find = (selector: string) => layer()?.querySelector<HTMLElement>(selector);
  const context: TourContextValue = {
    state,
    id,
    there: run.there,
    shown: run.shown,
    word: (key) => local.labels?.[key] ?? DEFAULT_LABELS[key],
    focusNext: () => moveFocus(find("[data-tour-focus]") ?? find("[data-tour-note]")),
  };
  /** Draws the inside of the note. A function, because what stands in it reads the context. */
  const content = (): Content =>
    local.children === undefined ? (
      <>
        <TourStepPart />
        <TourContent />
        <TourActions />
        <TourClose />
      </>
    ) : (
      renderChildren(local.children, state)
    );
  return (
    <Show when={run.isRendered()}>
      {() => (
        <Portal onPlaced={run.begin}>
          <div ref={layer} class={SLOTS.base()} data-slot="tour" data-tour="">
            <div aria-hidden="true" class={SLOTS.light()} data-slot="tour-light" data-tour-light="" />
            <div
              data-slot="tour-note"
              role="dialog"
              aria-modal="true"
              aria-labelledby={rest["aria-label"] === undefined ? `${id}-title` : undefined}
              aria-describedby={step().text === undefined ? undefined : `${id}-text`}
              {...rest}
              ref={(element) => bindRef(element, local.ref as never)}
              tabIndex={-1}
              class={composeSlotClassName(SLOTS.note, local.class)}
              data-tour-note=""
            >
              <Provider token={TourContext} value={context}>
                {content()}
              </Provider>
            </div>
          </div>
        </Portal>
      )}
    </Show>
  );
};

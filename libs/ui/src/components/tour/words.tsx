import type { TextAnimation } from "@rivetjs/cdk/text-transition";
import { Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { tourVariants } from "../../../styles/src/components/tour/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { TextSwapRoot } from "../text-swap/text-swap.tsx";
import { tourOf } from "./context.ts";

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

/** Props of the block that says which step it is. */
export interface TourStepPartProps extends ElementProps<"div"> {
  /** What is read out with the number of the step. @default `Tour.Title` and `Tour.Text` */
  children?: Content;
}

/** Says each step once: its number, then what stands in it. */
export const TourStepPart = (props: TourStepPartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { state, word } = tourOf("Tour.Step");
  return (
    <div aria-live="polite" aria-atomic="true" {...rest} class={local.class}>
      <span class={SLOTS.step()}>{word("step")(state.index() + 1, state.count())}</span>
      {local.children ?? (
        <>
          <TourTitle />
          <TourText />
        </>
      )}
    </div>
  );
};

/** Props of the heading that names the note. */
export interface TourTitleProps extends ElementProps<"h2"> {
  /** What stands in the heading. @default `title` of the step */
  children?: Content;
}

/** Names what is lit. A title of plain words changes in its place. */
export const TourTitle = (props: TourTitleProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { id, state } = tourOf("Tour.Title");
  const { step } = state;
  return (
    <h2
      data-slot="tour-title"
      {...rest}
      id={`${id}-title`}
      class={composeSlotClassName(SLOTS.title, local.class)}
    >
      {local.children ?? (
        <Show when={typeof step().title === "string"} fallback={() => renderChildren(step().title, state)}>
          {() => <TextSwapRoot animation="status">{step().title as string}</TextSwapRoot>}
        </Show>
      )}
    </h2>
  );
};

/** Props of the sentence below the title. */
export interface TourTextProps extends ElementProps<"p"> {
  /** What stands in the sentence. @default `text` of the step; without one nothing is there */
  children?: Content;
}

/** Says what the lit thing is for, and describes the note to screen readers. */
export const TourText = (props: TourTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { id, state } = tourOf("Tour.Text");
  const { step } = state;
  return (
    <Show when={local.children !== undefined || step().text !== undefined}>
      {() => (
        <p
          data-slot="tour-text"
          {...rest}
          id={`${id}-text`}
          class={composeSlotClassName(SLOTS.text, local.class)}
        >
          {local.children ?? (
            <Show when={typeof step().text === "string"} fallback={() => renderChildren(step().text, state)}>
              {() => <TextSwapRoot animation={NEXT_TEXT}>{step().text as string}</TextSwapRoot>}
            </Show>
          )}
        </p>
      )}
    </Show>
  );
};

/** Props of the place for a picture, a link or a field. */
export interface TourContentProps extends ElementProps<"div"> {
  /** What stands below the words. @default `children` of the step; without them nothing is there */
  children?: Content;
}

/** Shows what a step brings besides its words. */
export const TourContent = (props: TourContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { state } = tourOf("Tour.Content");
  return (
    <Show when={local.children !== undefined || state.step().children !== undefined}>
      {() => (
        <div
          data-slot="tour-content"
          {...rest}
          data-tour-text=""
          class={composeSlotClassName(SLOTS.content, local.class)}
        >
          {local.children ?? (() => renderChildren(state.step().children, state))}
        </div>
      )}
    </Show>
  );
};

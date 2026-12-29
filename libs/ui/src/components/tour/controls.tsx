import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { X } from "lucide";

import { tourVariants } from "../../../styles/src/components/tour/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { tourOf } from "./context.ts";

const SLOTS = tourVariants();

/** Props of the row at the lower edge of the note. */
export interface TourActionsProps extends ElementProps<"div"> {
  /** What stands in the row, in your order. @default `Tour.Dots`, `Tour.Back` and `Tour.Next` */
  children?: Content;
}

/** Holds the dots and the ways on at the lower edge of the note. */
export const TourActions = (props: TourActionsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div data-slot="tour-actions" {...rest} class={composeSlotClassName(SLOTS.actions, local.class)}>
      {local.children ?? (
        <>
          <TourDots />
          <TourBack />
          <TourNext />
        </>
      )}
    </div>
  );
};

/** Props of the row of dots, which takes every attribute of a span. */
export interface TourDotsProps extends ElementProps<"span"> {}

/** Shows how far the tour is: one dot for each step that is shown. */
export const TourDots = (props: TourDotsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { shown, there } = tourOf("Tour.Dots");
  return (
    <span
      aria-hidden="true"
      data-slot="tour-dots"
      {...rest}
      class={composeSlotClassName(SLOTS.dots, local.class)}
    >
      <For each={there()} by={(index) => index}>
        {(index) => <i class={SLOTS.dot()} data-current={index() === shown() ? "" : undefined} />}
      </For>
    </span>
  );
};

/** Props of the three buttons, which take every prop of our `Button`. */
export interface TourButtonProps extends Omit<ButtonRootProps, "children" | "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands on the button, in place of our word or icon. */
  children?: Content;
}

/** Goes one step back. Cannot be seen on the first step. Your `onPress` runs before the step changes. */
export const TourBack = (props: TourButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isDisabled", "onPress"]);
  const { focusNext, state, word } = tourOf("Tour.Back");
  return (
    <ButtonRoot
      variant="ghost"
      data-slot="tour-back"
      {...rest}
      class={composeSlotClassName(SLOTS.back, local.class)}
      isDisabled={local.isDisabled || state.isFirst()}
      onPress={(event) => {
        local.onPress?.(event);
        // On the first step the button is gone, and the focus with it.
        if (untrack(state.index) === 1) focusNext();
        state.back();
      }}
    >
      {local.children ?? word("back")}
    </ButtonRoot>
  );
};

/** Has the focus from step to step, and ends the tour on the last one. `isDisabled` holds a step back that asks for something. */
export const TourNext = (props: TourButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPress"]);
  const { state, word } = tourOf("Tour.Next");
  return (
    <ButtonRoot
      variant="ghost"
      data-slot="tour-next"
      {...rest}
      class={composeSlotClassName(SLOTS.next, local.class)}
      data-tour-focus=""
      onPress={(event) => {
        local.onPress?.(event);
        state.next();
      }}
    >
      {local.children ?? (state.isLast() ? word("done") : word("next"))}
    </ButtonRoot>
  );
};

/** The cross in the corner, which ends the tour before its last step. */
export const TourClose = (props: TourButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPress"]);
  const { state, word } = tourOf("Tour.Close");
  return (
    <ButtonRoot
      isIconOnly
      variant="ghost"
      aria-label={word("close")}
      data-slot="tour-close"
      {...rest}
      class={composeSlotClassName(SLOTS.close, local.class)}
      onPress={(event) => {
        local.onPress?.(event);
        state.close();
      }}
    >
      {local.children ?? <Icon icon={X} />}
    </ButtonRoot>
  );
};

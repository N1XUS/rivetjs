import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import { Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ArrowRight, ChevronRight } from "lucide";

import { slideToConfirmVariants } from "../../../styles/src/components/slide-to-confirm/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren, PartProps } from "../../utils/part-props.ts";
import { useBar } from "./context.ts";
import type { SlideToConfirmSlide } from "./context.ts";

const SLOTS = slideToConfirmVariants();

/** Props of what stands in the bar until it is confirmed. */
export interface SlideToConfirmContentProps extends PartProps<"div"> {
  /** The parts of the bar. @default `SlideToConfirm.Label`, `SlideToConfirm.Action` and `SlideToConfirm.Thumb` */
  children?: Content;
}

/** What stands in the bar until it is confirmed. */
export const SlideToConfirmContent = (props: SlideToConfirmContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div
      data-slot="slide-to-confirm-content"
      {...rest}
      class={composeSlotClassName(SLOTS.content, local.class)}
    >
      {local.children ?? (
        <>
          <SlideToConfirmLabel />
          <SlideToConfirmAction />
          <SlideToConfirmThumb />
        </>
      )}
    </div>
  );
};

/** Props of the words in the bar. */
export interface SlideToConfirmLabelProps extends ElementProps<"div"> {
  /**
   * Seen instead of `label`, which stays the name of the slider. After a failure the words for it stand here, unless it is a function:
   * that one gets them as `error()`.
   */
  children?: PartChildren<SlideToConfirmSlide>;
}

/** The words in the bar, and the small arrows behind them. */
export const SlideToConfirmLabel = (props: SlideToConfirmLabelProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { hintIcon, label, slide } = useBar("SlideToConfirm.Label");
  /** Draws plain words, which go under the thumb letter by letter. */
  const words = (): Content => (
    <span class={SLOTS.text()} data-slide-text="">
      {slide.error() || label()}
    </span>
  );
  const own = renderChildren(local.children, slide);
  /** Draws our words or the content of the app, which gives way to the words for a failure. */
  const content = (): Content => {
    if (local.children === undefined) return words();
    const isFunction = own !== local.children;
    if (isFunction) return own;
    return (
      <Show when={slide.error() === ""} fallback={words()}>
        {own}
      </Show>
    );
  };
  return (
    <div aria-hidden="true" class={SLOTS.row()}>
      <div
        data-slot="slide-to-confirm-label"
        {...rest}
        class={composeSlotClassName(SLOTS.label, local.class)}
        data-slide-label=""
      >
        {content()}
      </div>
      {hintIcon() === null ? null : (
        <div class={SLOTS.hint()} data-slide-hint="">
          {hintIcon() ?? (
            <>
              <Icon icon={ChevronRight} />
              <Icon icon={ChevronRight} />
              <Icon icon={ChevronRight} />
            </>
          )}
        </div>
      )}
    </div>
  );
};

/** Props of the words that the thumb leaves behind it. */
export interface SlideToConfirmActionProps extends ElementProps<"span"> {
  /** What letting go at the end does. @default `labels.action` */
  children?: PartChildren<SlideToConfirmSlide>;
}

/** What the thumb leaves behind it, and the words on it. */
export const SlideToConfirmAction = (props: SlideToConfirmActionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { slide, text } = useBar("SlideToConfirm.Action");
  return (
    <>
      <div aria-hidden="true" class={SLOTS.glow()} data-slide-glow="" />
      <div aria-hidden="true" class={SLOTS.window()}>
        <div class={SLOTS.fill()} data-slide-fill="" />
        <span
          data-slot="slide-to-confirm-action"
          {...rest}
          class={composeSlotClassName(SLOTS.action, local.class)}
          data-slide-action=""
        >
          <span class={SLOTS.actionLabel()}>
            {local.children === undefined ? text("action") : renderChildren(local.children, slide)}
          </span>
        </span>
      </div>
    </>
  );
};

/** Props of the slider itself. */
export interface SlideToConfirmThumbProps extends ElementProps<"div"> {
  /** What stands in the thumb. @default the `icon` of the root */
  children?: PartChildren<SlideToConfirmSlide>;
}

/** Keys that the thumb handles. The page holds them while its code loads. */
const KEYS = "ArrowLeft ArrowRight ArrowUp ArrowDown Home End Enter Space";

/** The slider. It has to be there. */
export const SlideToConfirmThumb = (props: SlideToConfirmThumbProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { icon, isDisabled, label, slide, text } = useBar("SlideToConfirm.Thumb");
  /** Draws the picture of the app, or an arrow. */
  const picture = (): Content => (
    <>{icon() === undefined ? <Icon icon={ArrowRight} class={SLOTS.arrow()} /> : (icon() as Content)}</>
  );
  return (
    <div
      aria-label={slide.error() || label()}
      data-slot="slide-to-confirm-thumb"
      {...rest}
      aria-disabled={isDisabled() || slide.state() !== "idle" ? "true" : undefined}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={0}
      aria-valuetext={untrack(() => text("value")(0, false))}
      class={composeSlotClassName(SLOTS.thumb, local.class)}
      data-rk={KEYS}
      data-slide-thumb=""
      role="slider"
      tabIndex={isDisabled() ? -1 : 0}
    >
      {local.children === undefined ? <>{picture()}</> : renderChildren(local.children, slide)}
    </div>
  );
};

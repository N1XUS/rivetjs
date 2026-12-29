import { visuallyHidden } from "@rivetjs/cdk/a11y";
import { drawGenerating, stopGenerating, type EffectLook, type EffectPalette } from "@rivetjs/cdk/effects";
import { moveFocus } from "@rivetjs/cdk/gestures";
import { ProgressBar } from "@rivetjs/cdk/progress-bar";
import { Icon } from "@rivetjs/kit/icon";
import { onCleanup, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { CircleAlert } from "lucide";

import { generatingFrameVariants } from "../../../styles/src/components/generating-frame/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { SpinnerRoot } from "../spinner/index.ts";

const SLOTS = generatingFrameVariants();

/** What a function for the chip can read. */
interface GeneratingFrameChipState {
  /** How far the work is, 0 to 100, or `undefined` while that is not known. */
  progress: () => number | undefined;
  /** Whether the result is ready to be seen. */
  isDone: () => boolean;
  /**
   * Our spinner and text, with the progressbar that a screen reader reads. Without it your chip says for itself
   * how far the work is.
   */
  defaultChildren: () => Content;
}

/** Props of the box, together with everything a `div` takes. */
interface GeneratingFrameRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /** How far the work is, 0–100. Leave it out while that is not known. */
  progress?: number;
  /**
   * The result is ready: the field dissolves into the children. Back to `false` brings the field back.
   * @default false
   */
  isDone?: boolean;
  /** `"error"`: the field calms down, `errorLabel` and `retry` show. @default "active" */
  status?: "active" | "error";
  /**
   * What is happening. Text gets the percentage after it ("Drawing 45%"); a function returns the whole text and
   * receives the progress (`undefined` while it is not known).
   *
   * @default "Drawing"
   */
  label?: string | ((progress: number | undefined) => string);
  /** Draws the inside of the chip, e.g. with a Cancel button or the time left; `null` for no chip. */
  chip?: null | ((state: GeneratingFrameChipState) => Content);
  /** Shown and announced once when the result is ready. @default "Done" */
  doneLabel?: string;
  /** Shown and announced when `status` is `"error"`. @default "This did not work" */
  errorLabel?: Content;
  /** A sign before the error text, `null` for none. @default an alert icon */
  errorIcon?: Content | null;
  /** Next to the error text, usually a small Button. */
  retry?: Content;
  /** Width divided by height of the box. @default 1.6 */
  ratio?: number;
  /**
   * How the field is drawn: fine dots, square pixels, soft light, or your own function
   * `(strength, x, y, time) => opacity`.
   *
   * @default "dither"
   */
  look?: EffectLook;
  /** Colours: a named palette, or your own CSS colours in order. @default "spectrum" */
  palette?: EffectPalette;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The finished result. An `img`, `video` or `canvas` fills the box. */
  children?: Content;
}

/** Where the work stands, which also is `data-state`. */
type GeneratingState = "generating" | "done" | "error";

/** What the drawing of the field needs to know. */
type FieldProps = Pick<GeneratingFrameRootProps, "progress" | "look" | "palette"> & {
  /** Whether the field dissolves into the content. */
  isDone: boolean;
  /** Whether the field calms down, because something went wrong. */
  isError: boolean;
  /** The content was there first: the field comes back over it. */
  startsDone: boolean;
};

/** The drawing over the content. A component of its own, so that a finished box ships no code for it. */
const GeneratingFrameField = (props: FieldProps): JSX.Element => {
  const layer = createRef<HTMLDivElement>();
  const hasStarted = { now: false };
  clientEffect(
    () => {
      const element = layer();
      if (!element) return;
      if (!hasStarted.now && props.startsDone) drawGenerating(element, { isDone: true });
      hasStarted.now = true;
      const { progress, look, palette, isDone, isError } = props;
      drawGenerating(element, { progress, look, palette, isDone, isError });
    },
    { when: "visible" },
  );
  onCleanup(() => {
    const element = untrack(layer);
    if (element) stopGenerating(element);
  });
  return <div ref={layer} aria-hidden="true" class={SLOTS.field()} data-slot="generating-frame-field" />;
};

/** What the error shows, from the props of the root. */
type ErrorProps = {
  /** The icon of the app, `null` for none and `undefined` for ours. */
  icon: Content | null | undefined;
  /** The text that says what went wrong. */
  label: Content;
  /** What stands behind the text, usually a button. */
  retry: Content;
};

/** The error text and the retry button. When they leave with the focus inside, the box takes it, or it would be lost. */
const GeneratingFrameError = (props: ErrorProps): JSX.Element => {
  let element: HTMLElement | undefined;
  onCleanup(() => {
    const focused = element?.ownerDocument.activeElement;
    const frame = element?.closest<HTMLElement>("[data-generating-frame]");
    if (!frame || !focused || !element!.contains(focused)) return;
    queueMicrotask(() => {
      if (!frame.isConnected || frame.contains(frame.ownerDocument.activeElement)) return;
      frame.tabIndex = -1;
      moveFocus(frame);
    });
  });
  return (
    <div
      ref={(node: HTMLElement) => (element = node)}
      class={SLOTS.error()}
      data-slot="generating-frame-error"
      role="alert"
    >
      {props.icon === undefined ? <Icon icon={CircleAlert} size={16} aria-hidden="true" /> : null}
      {props.icon == null ? null : (
        <span aria-hidden="true" class={SLOTS.errorIcon()}>
          {props.icon}
        </span>
      )}
      <span class={SLOTS.errorLabel()}>{props.label}</span>
      {props.retry}
    </div>
  );
};

/**
 * A box for a picture, a video or a chart that is still being made. It has its final size from the start, with
 * a moving field and a small text on it.
 */
const GeneratingFrameRoot = (props: GeneratingFrameRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "chip",
    "children",
    "class",
    "doneLabel",
    "errorIcon",
    "errorLabel",
    "isDone",
    "label",
    "look",
    "palette",
    "progress",
    "ratio",
    "retry",
    "status",
    "style",
  ]);
  /** Where the work stands now. An error counts more than a result. */
  const stateOf = (): GeneratingState => {
    if (local.status === "error") return "error";
    return local.isDone ? "done" : "generating";
  };
  const startsDone = untrack(stateOf) === "done";
  const seen = { field: false };
  /** Whether the field is, or was, needed. A box that is finished from the start has none. */
  const hasField = () => (seen.field ||= stateOf() !== "done");
  /** What is happening, in the words of the app. `suffix` is the percentage. */
  const label = (progress: number | undefined, suffix: string) => {
    const text = local.label ?? "Drawing";
    return typeof text === "function" ? text(progress) : `${text}${suffix}`;
  };
  /** The text for the end of the work. */
  const doneLabel = () => local.doneLabel ?? "Done";
  /** Whether the chip shows: not beside an error, and not when the app wants none. */
  const hasChip = () => stateOf() !== "error" && local.chip !== null;
  /** Our spinner and text, or the text for the end. */
  const chipContent = () => (
    <>
      {stateOf() === "done" ? (
        <span aria-hidden="true">{doneLabel()}</span>
      ) : (
        <ProgressBar
          aria-label={label(undefined, "")}
          class={SLOTS.progress()}
          isIndeterminate={local.progress === undefined}
          value={local.progress ?? 0}
        >
          {({ valueText }) => (
            <>
              <SpinnerRoot
                aria-hidden="true"
                aria-label={undefined}
                color="current"
                role="presentation"
                size="sm"
              />
              <span>{label(local.progress, ` ${valueText() ?? ""}`)}</span>
            </>
          )}
        </ProgressBar>
      )}
    </>
  );
  /** What stands in the chip: the content of the app, or ours. */
  const chip = (): Content =>
    local.chip
      ? renderChildren(local.chip, {
          progress: () => local.progress,
          isDone: () => stateOf() === "done",
          defaultChildren: chipContent,
        })
      : chipContent();
  return (
    <div
      {...rest}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-generating-frame=""
      data-slot="generating-frame"
      data-state={stateOf()}
      style={{ "aspect-ratio": String(local.ratio ?? 1.6), ...styleOf(local.style) }}
    >
      <div
        class={SLOTS.content()}
        data-slot="generating-frame-content"
        inert={stateOf() === "done" ? undefined : true}
      >
        {local.children}
      </div>
      {hasField() ? (
        <GeneratingFrameField
          progress={local.progress}
          look={local.look}
          palette={local.palette}
          startsDone={startsDone}
          isDone={stateOf() === "done"}
          isError={stateOf() === "error"}
        />
      ) : null}
      {hasField() ? (
        <>
          {stateOf() === "error" ? (
            <GeneratingFrameError
              icon={local.errorIcon}
              label={local.errorLabel ?? "This did not work"}
              retry={local.retry}
            />
          ) : null}
          {hasChip() ? (
            <div class={SLOTS.chip()} data-slot="generating-frame-chip">
              {chip()}
            </div>
          ) : null}
          <span data-slot="generating-frame-status" role="status" style={visuallyHidden}>
            {stateOf() === "done" ? doneLabel() : ""}
          </span>
        </>
      ) : null}
    </div>
  );
};

export { GeneratingFrameRoot };
export type { GeneratingFrameChipState, GeneratingFrameRootProps };

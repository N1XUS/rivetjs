// GeneratingFrame: a box for an image, a video or a chart that is still being made. Spec:
// docs/design/specs/2026-12-23-voice-components-design.md. The field = `@rivetjs/cdk/effects` (`generating.ts`), started when
// the box scrolls into view; this file is markup, labels and state.
// - The server renders the box in its final size with the status text and a progressbar; the finished content (children) sits
//   under the field from the start, hidden and `inert` until `isDone`.
// - A box that is finished from the start renders no field, so it ships no drawing code. The first time it works again the
//   field appears, and then it stays: the current value decides, the same way on the server and in the browser.
// - Progress is a progressbar, not a live region: nothing talks on every step. "Done" and an error are announced once.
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
import { splitLive } from "../../utils/live.tsx";
import { SpinnerRoot } from "../spinner/index.ts";

const SLOTS = generatingFrameVariants();

interface GeneratingFrameRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /** How far the work is, 0–100. Leave it out while that is not known. */
  progress?: number;
  /** The result is ready: the field dissolves into the children. Back to `false` brings the field back. @default false */
  isDone?: boolean;
  /** `"error"`: the field calms down, `errorLabel` and `retry` show. @default "active" */
  status?: "active" | "error";
  /**
   * What is happening. Text gets the percentage after it ("Drawing 45%"); a function returns the whole text and receives the
   * progress (`undefined` while it is not known).
   *
   * @default "Drawing"
   */
  label?: string | ((progress: number | undefined) => string);
  /** Shown and announced once when the result is ready. @default "Done" */
  doneLabel?: string;
  /** Shown and announced when `status` is `"error"`. @default "This did not work" */
  errorLabel?: Content;
  /** Next to the error text, usually a small Button. */
  retry?: Content;
  /** Width divided by height of the box. @default 1.6 */
  ratio?: number;
  /**
   * How the field is drawn: fine dots, square pixels, soft light, or your own function `(strength, x, y, time) => opacity`.
   *
   * @default "dither"
   */
  look?: EffectLook;
  /** Colours: a named palette, or your own CSS colours in order. @default "spectrum" */
  palette?: EffectPalette;
  class?: string;
  /** The finished result. An `img`, `video` or `canvas` fills the box. */
  children?: Content;
}

type FieldProps = Pick<GeneratingFrameRootProps, "progress" | "look" | "palette"> & {
  isDone: boolean;
  isError: boolean;
  /** The content was there first: the field comes back over it. */
  startsDone: boolean;
};

/** The drawn part, a component of its own: a finished box without it registers no client effect. */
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

/** The error text and the retry button. When they leave with the focus inside, the frame takes it: it would be lost. */
const GeneratingFrameError = (props: { label: Content; retry: Content }): JSX.Element => {
  let element: HTMLElement | undefined;
  onCleanup(() => {
    const focused = element?.ownerDocument.activeElement;
    const frame = element?.closest<HTMLElement>('[data-slot="generating-frame"]');
    if (!frame || !focused || !element!.contains(focused)) return;
    queueMicrotask(() => {
      if (!frame.isConnected || frame.contains(frame.ownerDocument.activeElement)) return;
      frame.tabIndex = -1;
      moveFocus(frame);
    });
  });
  return (
    <div ref={(node: HTMLElement) => (element = node)} class={SLOTS.error()} data-slot="generating-frame-error" role="alert">
      <Icon icon={CircleAlert} size={16} aria-hidden="true" />
      <span class={SLOTS.errorLabel()}>{props.label}</span>
      {props.retry}
    </div>
  );
};

const GeneratingFrameRoot = (props: GeneratingFrameRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "doneLabel",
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
  const stateOf = (): "generating" | "done" | "error" => (local.status === "error" ? "error" : local.isDone ? "done" : "generating");
  const startsDone = untrack(stateOf) === "done";
  const seen = { field: false };
  const hasField = () => (seen.field ||= stateOf() !== "done");
  const label = (progress: number | undefined, suffix: string) => {
    const text = local.label ?? "Drawing";
    return typeof text === "function" ? text(progress) : `${text}${suffix}`;
  };
  const doneLabel = () => local.doneLabel ?? "Done";
  return (
    <div
      {...rest}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-slot="generating-frame"
      data-state={stateOf()}
      style={{ "aspect-ratio": String(local.ratio ?? 1.6), ...((local.style as object | undefined) ?? {}) }}
    >
      <div class={SLOTS.content()} data-slot="generating-frame-content" inert={stateOf() === "done" ? undefined : true}>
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
            <GeneratingFrameError label={local.errorLabel ?? "This did not work"} retry={local.retry} />
          ) : (
            <div class={SLOTS.chip()} data-slot="generating-frame-chip">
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
                      <SpinnerRoot aria-hidden="true" aria-label={undefined} color="current" role="presentation" size="sm" />
                      <span>{label(local.progress, ` ${valueText() ?? ""}`)}</span>
                    </>
                  )}
                </ProgressBar>
              )}
            </div>
          )}
          <span data-slot="generating-frame-status" role="status" style={visuallyHidden}>
            {stateOf() === "done" ? doneLabel() : ""}
          </span>
        </>
      ) : null}
    </div>
  );
};

export { GeneratingFrameRoot };
export type { GeneratingFrameRootProps };

import { untrack } from "@rivetjs/reactivity";
import { bindRef, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { cameraTileVariants } from "../../../styles/src/components/camera-tile/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useTile } from "./context.ts";
import { createHiddenStyle } from "./driven-style.ts";
import type { CameraTilePartState, CameraTileState } from "./types.ts";

const SLOTS = cameraTileVariants();

/** Props of the layer over the picture. */
export interface CameraTileOverlayProps extends ElementProps<"div"> {
  /** What lies over the picture. @default Shade, Tag, Caption, LiveButton and RetryButton */
  children?: PartChildren<CameraTilePartState>;
}

/** Lies over the picture and goes with it under the cover. Your buttons in it work; everywhere else a finger reaches the picture. */
export const CameraTileOverlay = (props: CameraTileOverlayProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "style"]);
  const { camera } = useTile("CameraTile.Overlay");
  const element = createRef<HTMLDivElement>();
  const isHidden = untrack(camera.isCovered);
  const style = createHiddenStyle(element, () => local.style, isHidden ? "hidden" : undefined);
  /** Draws all of our own parts over the picture. */
  const defaultChildren = (): Content => (
    <>
      <CameraTileShade />
      <CameraTileTag />
      <CameraTileCaption />
      <CameraTileLiveButton />
      <CameraTileRetryButton />
    </>
  );
  return (
    <div
      {...rest}
      ref={(node) => {
        bindRef(node, element as never);
        bindRef(node, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.over, local.class)}
      data-camera-cover-hides=""
      style={style()}
    >
      {local.children === undefined
        ? defaultChildren()
        : renderChildren(local.children, { ...camera, defaultChildren })}
    </div>
  );
};

/**
 * The soft `preview` until the live picture has come, and the dark over a camera that does not answer. First in an `Overlay`. It
 * takes no children.
 */
export const CameraTileShade = (): JSX.Element => {
  const { props } = useTile("CameraTile.Shade");
  return (
    <>
      {props.preview ? <img alt="" class={SLOTS.preview()} src={props.preview} /> : null}
      <span aria-hidden="true" class={SLOTS.lost()} />
    </>
  );
};

/** Props of the words in the corner. */
export interface CameraTileTagProps extends ElementProps<"span"> {
  /** What stands in the corner. @default a dot and the words */
  children?: PartChildren<CameraTilePartState>;
}

/** In the corner: the time, or what the camera does. A screen reader hears it from the track. */
export const CameraTileTag = (props: CameraTileTagProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { camera, first } = useTile("CameraTile.Tag");
  /** Draws the dot with the words, which the controller writes from here on. */
  const defaultChildren = (): Content => (
    <>
      <i class={SLOTS.dot()} />
      <span data-camera-tag="">{first.words.tag}</span>
    </>
  );
  return (
    <span aria-hidden="true" {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.tag, local.class)}>
      {local.children === undefined
        ? defaultChildren()
        : renderChildren(local.children, { ...camera, defaultChildren })}
    </span>
  );
};

/** Props of the line that says what happened. */
export interface CameraTileCaptionProps extends ElementProps<"span"> {
  /** Words of yours for the event. @default the text of the event */
  children?: PartChildren<CameraTileState>;
}

/** What the event was. It shows while the track stands at an event with a text. */
export const CameraTileCaption = (props: CameraTileCaptionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { camera } = useTile("CameraTile.Caption");
  return (
    <span
      aria-hidden="true"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.caption, local.class)}
      data-camera-caption=""
      data-camera-caption-text={local.children === undefined ? "" : undefined}
    >
      {renderChildren(local.children, camera)}
    </span>
  );
};

/** Props of the button that leads back to the live picture. */
export interface CameraTileLiveButtonProps extends ElementProps<"button"> {
  /** What stands on the button. @default `labels.live` */
  children?: PartChildren<CameraTileState>;
}

/** Back to now. It is there while an earlier moment is seen. */
export const CameraTileLiveButton = (props: CameraTileLiveButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "ref"]);
  const { camera, controller, label } = useTile("CameraTile.LiveButton");
  return (
    <button
      type="button"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.live, local.class)}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) controller()?.goLive();
      }}
    >
      <span>{local.children === undefined ? label("live") : renderChildren(local.children, camera)}</span>
    </button>
  );
};

/** Props of the button that asks a lost camera again. */
export interface CameraTileRetryButtonProps extends ElementProps<"button"> {
  /** What stands on the button. @default `labels.retry` */
  children?: PartChildren<CameraTileState>;
}

/** Asks a camera that does not answer again. It is there while the camera does not answer. */
export const CameraTileRetryButton = (props: CameraTileRetryButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "ref"]);
  const { camera, isRetryFailed, label } = useTile("CameraTile.RetryButton");
  return (
    <button
      type="button"
      {...rest}
      ref={local.ref}
      aria-disabled={camera.isRetrying() ? "true" : undefined}
      class={composeSlotClassName(SLOTS.retry, local.class)}
      data-failed={isRetryFailed() ? "true" : undefined}
      inert={!camera.isUnanswered()}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) camera.retry();
      }}
    >
      {local.children === undefined ? label("retry") : renderChildren(local.children, camera)}
    </button>
  );
};

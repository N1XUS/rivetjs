import { untrack } from "@rivetjs/reactivity";
import { bindRef, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { cameraTileVariants } from "../../../styles/src/components/camera-tile/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import type { CameraTileState } from "./types.ts";
import { useTile } from "./context.ts";
import { createHiddenStyle } from "./driven-style.ts";
import { CameraTileLid } from "./lid.tsx";
import { CameraTileOverlay } from "./overlay.tsx";

const SLOTS = cameraTileVariants();

/** Props of the frame around the picture. */
export interface CameraTileViewProps extends ElementProps<"div"> {
  /** What lies in the frame, from back to front. @default Picture, Overlay and Lid */
  children?: PartChildren<CameraTileState>;
}

/** The frame with the picture. A finger on it goes through the day. */
export const CameraTileView = (props: CameraTileViewProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPointerDown", "ref"]);
  const { camera, controller } = useTile("CameraTile.View");
  return (
    <div
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.view, local.class)}
      data-camera-view=""
      onPointerDown={(event) => {
        appFirst(local.onPointerDown, event);
        controller()?.press(event);
      }}
    >
      {local.children === undefined ? (
        <>
          <CameraTilePicture />
          <CameraTileOverlay />
          <CameraTileLid />
        </>
      ) : (
        renderChildren(local.children, camera)
      )}
    </div>
  );
};

/** Props of the place for what the camera sees. */
export interface CameraTilePictureProps extends ElementProps<"div"> {
  /**
   * An image, a video, a canvas, a `<picture>`. A player in a wrapper: `data-fill` on the wrapper.
   * @default `picture` or `src` of the root
   */
  children?: PartChildren<CameraTileState>;
}

/** Leans in to an event. Nothing in it is seen, focused or read out while the camera is covered. */
export const CameraTilePicture = (props: CameraTilePictureProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "style"]);
  const { camera, props: ofRoot } = useTile("CameraTile.Picture");
  const element = createRef<HTMLDivElement>();
  const isHidden = untrack(camera.isCovered);
  const style = createHiddenStyle(element, () => local.style, isHidden ? "hidden" : undefined);
  /** Draws what the app gave to the root: its function, or an image of `src`. */
  const drawPicture = (): Content => {
    if (ofRoot.picture) return renderChildren(ofRoot.picture, camera);
    return ofRoot.src ? <img alt={ofRoot.alt ?? ofRoot.name} src={ofRoot.src} /> : null;
  };
  return (
    <div
      data-slot="camera-tile-picture"
      {...rest}
      ref={(node) => {
        bindRef(node, element as never);
        bindRef(node, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.picture, local.class)}
      data-camera-picture=""
      inert={camera.isCovered()}
      style={style()}
    >
      {local.children === undefined ? drawPicture() : renderChildren(local.children, camera)}
      <span aria-hidden="true" class={SLOTS.frame()} data-camera-frame="" />
    </div>
  );
};

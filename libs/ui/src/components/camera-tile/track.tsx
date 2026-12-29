import { cameraNeedlePlace, cameraThumbnailPlace } from "@rivetjs/cdk/camera-tile";
import { bindRef, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { cameraTileVariants } from "../../../styles/src/components/camera-tile/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import type { CameraTileState } from "./types.ts";
import { useTile } from "./context.ts";
import { createDrivenStyle } from "./driven-style.ts";

const SLOTS = cameraTileVariants();

/** Props of the track with the day on it. */
export interface CameraTileTrackProps extends ElementProps<"div"> {
  /** Beside the marks, the needle and the slider, which are always there: a `Thumbnail`. */
  children?: PartChildren<CameraTileState>;
}

/** The day, from left to right in every language. Without it there is nothing to look back at. */
export const CameraTileTrack = (props: CameraTileTrackProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPointerDown", "ref"]);
  const { begins, camera, canSeek, controller, first, label, marks } = useTile("CameraTile.Track");
  return (
    <div
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.track, local.class)}
      data-camera-track=""
      onPointerDown={(event) => {
        appFirst(local.onPointerDown, event);
        controller()?.press(event);
      }}
    >
      <span aria-hidden="true" class={SLOTS.marks()} data-camera-marks="">
        {marks().map(({ height, isMuch }) => (
          <i class={SLOTS.mark()} data-much={isMuch ? "" : undefined} style={{ height: `${height}px` }} />
        ))}
      </span>
      <span aria-hidden="true" class={SLOTS.rail()}>
        <span
          class={SLOTS.needle()}
          data-camera-needle=""
          style={{ transform: cameraNeedlePlace(first.share) }}
        />
      </span>
      <span aria-hidden="true" class={SLOTS.ends()}>
        <span>{begins()}</span>
        <span>{label("now")}</span>
      </span>
      <input
        type="range"
        aria-label={label("track")}
        aria-valuetext={first.words.text}
        class={SLOTS.input()}
        data-camera-input=""
        disabled={!canSeek()}
        max={first.steps}
        min={0}
        step={1}
        value={Math.round(first.share * first.steps)}
        onInput={() => controller()?.input()}
      />
      {renderChildren(local.children, camera)}
    </div>
  );
};

/** Props of what goes with the needle. */
export interface CameraTileThumbnailProps extends ElementProps<"div"> {
  /** A small picture of the moment, its time, or both. */
  children?: PartChildren<CameraTileState>;
}

/**
 * Stands over the needle while somebody looks back, never past an end of the track: a small picture, the time. Inside of
 * `Track`.
 */
export const CameraTileThumbnail = (props: CameraTileThumbnailProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "style"]);
  const { camera, first } = useTile("CameraTile.Thumbnail");
  const element = createRef<HTMLDivElement>();
  const style = createDrivenStyle(
    element,
    () => local.style,
    (drawn) => ({ transform: drawn?.style.transform || cameraThumbnailPlace(first.share) }),
  );
  return (
    <div
      aria-hidden="true"
      {...rest}
      ref={(node) => {
        bindRef(node, element as never);
        bindRef(node, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.thumbnail, local.class)}
      data-camera-thumbnail=""
      style={style()}
    >
      {renderChildren(local.children, camera)}
    </div>
  );
};

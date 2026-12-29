import type { TvDirection } from "@rivetjs/cdk/tv-remote";
import { Icon } from "@rivetjs/kit/icon";
import { bindRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useRemote } from "./context.ts";
import type { TvRemoteState } from "./context.ts";
import { SLOTS } from "./slots.ts";
import { TvRemoteVolume } from "./volume-bar.tsx";

/** Props of `TvRemote.Controls`: pad and volume side by side. */
export interface TvRemoteControlsProps extends ElementProps<"div"> {
  /** What stands in the row. @default Pad, and Volume when there is a `volume` */
  children?: PartChildren<TvRemoteState>;
}

/** The pad with the volume beside it. */
export const TvRemoteControls = (props: TvRemoteControlsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { remote } = useRemote("TvRemote.Controls");
  return (
    <div data-slot="tv-remote-controls" {...rest} class={composeSlotClassName(SLOTS.controls, local.class)}>
      {local.children === undefined ? (
        <>
          <TvRemotePad />
          {remote.volume() !== undefined ? <TvRemoteVolume /> : null}
        </>
      ) : (
        renderChildren(local.children, remote)
      )}
    </div>
  );
};

const ARROWS = { up: ChevronUp, down: ChevronDown, left: ChevronLeft, right: ChevronRight } as const;

/** Props of `TvRemote.Pad`, the place for swipes. */
export interface TvRemotePadProps extends ElementProps<"div"> {
  /** What stands on the pad. @default Knob and four Arrows */
  children?: PartChildren<TvRemoteState>;
}

/** Swipes, a tap for OK, arrow keys. A button of yours on it stays a button. */
export const TvRemotePad = (props: TvRemotePadProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onKeyDown", "onPointerDown", "ref"]);
  const { attachPad, padRef, remote, words } = useRemote("TvRemote.Pad");
  return (
    <div
      role="group"
      aria-label={words("pad")}
      data-slot="tv-remote-pad"
      {...rest}
      aria-disabled={remote.isOn() ? undefined : "true"}
      ref={(element) => {
        bindRef(element, padRef as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.pad, local.class)}
      data-tv-pad=""
      tabIndex={remote.isOn() ? 0 : -1}
      onKeyDown={(event) => {
        if (appFirst(local.onKeyDown, event)) attachPad()?.key(event);
      }}
      onPointerDown={(event) => {
        if (appFirst(local.onPointerDown, event)) attachPad()?.press(event);
      }}
    >
      {local.children === undefined ? (
        <>
          <TvRemoteKnob />
          <TvRemoteArrow direction="up" />
          <TvRemoteArrow direction="down" />
          <TvRemoteArrow direction="left" />
          <TvRemoteArrow direction="right" />
        </>
      ) : (
        renderChildren(local.children, remote)
      )}
    </div>
  );
};

/** Props of `TvRemote.Knob`, the disc in the middle of the pad. */
export interface TvRemoteKnobProps extends ElementProps<"span"> {
  /** The face of the disc. @default a grey disc */
  children?: PartChildren<TvRemoteState>;
}

/** Follows the finger on the pad a little. */
export const TvRemoteKnob = (props: TvRemoteKnobProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { remote } = useRemote("TvRemote.Knob");
  return (
    <span
      aria-hidden="true"
      data-slot="tv-remote-knob"
      {...rest}
      class={composeSlotClassName(SLOTS.knob, local.class)}
      data-tv-knob=""
    >
      {local.children === undefined ? (
        <i data-tv-knob-face="" />
      ) : (
        <span data-tv-knob-face="">{renderChildren(local.children, remote)}</span>
      )}
    </span>
  );
};

/** Props of `TvRemote.Arrow`: which way, and what stands in it. */
export interface TvRemoteArrowProps extends ElementProps<"button"> {
  /** Where a press on it goes. */
  direction: TvDirection;
  /** What stands in the button. @default an arrow */
  children?: PartChildren<TvRemoteState>;
}

/** One step, for a finger that cannot swipe and for a screen reader. */
export const TvRemoteArrow = (props: TvRemoteArrowProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "direction", "disabled", "onClick"]);
  const { remote, words } = useRemote("TvRemote.Arrow");
  return (
    <button
      type="button"
      aria-label={words(local.direction)}
      data-slot="tv-remote-arrow"
      tabIndex={-1}
      {...rest}
      class={composeSlotClassName(SLOTS.arrow, local.class)}
      data-direction={local.direction}
      disabled={!remote.isOn() || !!local.disabled}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) remote.move(local.direction);
      }}
    >
      {local.children === undefined ? (
        <Icon icon={ARROWS[local.direction]} />
      ) : (
        renderChildren(local.children, remote)
      )}
    </button>
  );
};

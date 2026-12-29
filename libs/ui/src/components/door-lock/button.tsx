import type { DoorLockFace } from "@rivetjs/cdk/door-lock";
import { bindRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { doorLockVariants } from "../../../styles/src/components/door-lock/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import type { DoorLockState } from "./context.ts";
import { useLockContext } from "./context.ts";

const SLOTS = doorLockVariants();
/** Keys a page that is still starting must not act on itself. */
const KEYS = "Enter Space";

/** Props of the round button, which takes every attribute of a button. */
export interface DoorLockButtonProps extends ElementProps<"button"> {
  /** What stands inside the ring. @default Glyph */
  children?: PartChildren<DoorLockState>;
}

/** The round button with its ring. Hold it to unlock, tap it to lock. */
export const DoorLockButton = (props: DoorLockButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "disabled",
    "onClick",
    "onKeyDown",
    "onKeyUp",
    "ref",
  ]);
  const { buttonName, buttonRef, controller, door, isDisabled } = useLockContext("DoorLock.Button");
  return (
    <button
      type="button"
      aria-label={buttonName()}
      data-slot="door-lock-button"
      {...rest}
      ref={(element) => {
        bindRef(element, buttonRef as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.button, local.class)}
      data-door-lock=""
      data-rk={KEYS}
      disabled={isDisabled() || !!local.disabled}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) controller()?.click(event);
      }}
      onKeyDown={(event) => {
        if (appFirst(local.onKeyDown, event)) controller()?.key(event);
      }}
      onKeyUp={(event) => {
        if (appFirst(local.onKeyUp, event)) controller()?.key(event);
      }}
      onPointerDown={(event) => controller()?.press(event)}
    >
      <svg aria-hidden="true" class={SLOTS.ring()} viewBox="0 0 196 196">
        <circle class={SLOTS.groove()} cx="98" cy="98" r="94" />
        <circle class={SLOTS.run()} cx="98" cy="98" data-lock-ring="" r="94" />
      </svg>
      {local.children === undefined ? <DoorLockGlyph /> : renderChildren(local.children, door)}
    </button>
  );
};

/** What a function child of `Glyph` can read. */
export interface DoorLockGlyphState {
  /** How the door is, or what the lock was asked for. */
  face: () => DoorLockFace;
  /** The padlock as we draw it, to put something beside it. */
  defaultChildren: () => Content;
}

/** Props of the sign in the middle of the button. */
export interface DoorLockGlyphProps extends ElementProps<"span"> {
  /** A sign of yours, such as a gate or a garage door. @default a padlock whose shackle lifts */
  children?: PartChildren<DoorLockGlyphState>;
}

/** The sign in the middle. It nods when the door changes, and turns green while it is open. */
export const DoorLockGlyph = (props: DoorLockGlyphProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { door } = useLockContext("DoorLock.Glyph");
  const state: DoorLockGlyphState = { face: door.face, defaultChildren: () => <Padlock /> };
  return (
    <>
      {local.children === undefined ? (
        <Padlock {...(rest as object)} class={composeSlotClassName(SLOTS.glyph, local.class)} />
      ) : (
        <span
          aria-hidden="true"
          {...rest}
          class={composeSlotClassName(SLOTS.glyph, local.class)}
          data-lock-glyph=""
        >
          {renderChildren(local.children, state)}
        </span>
      )}
    </>
  );
};

/** Props of the drawing, which passes all other attributes on to its svg. */
interface PadlockProps {
  /** Classes of the svg, none when it stands in a sign of the app. */
  class?: string;
}

/** A shackle and a body that move apart, which no icon of the library does. */
const Padlock = (props: PadlockProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <svg aria-hidden="true" {...rest} class={local.class} data-lock-glyph="" viewBox="0 0 24 24">
      <path class={SLOTS.bow()} d="M7 14V7.5a5 5 0 0 1 10 0V11" data-lock-bow="" />
      <rect class={SLOTS.body()} height="11.5" rx="3" width="17" x="3.5" y="10.5" />
    </svg>
  );
};

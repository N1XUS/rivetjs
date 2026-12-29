import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Camera, CameraOff, Mic } from "lucide";

import { cameraTileVariants } from "../../../styles/src/components/camera-tile/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { TextSwapRoot } from "../text-swap/index.ts";
import { useTile } from "./context.ts";
import type { CameraTileButtonState, CameraTileState } from "./types.ts";

const SLOTS = cameraTileVariants();
const BARS = Array.from({ length: 20 }, (_, i) => i);

/** Props of the row of buttons under the track. */
export interface CameraTileActionsProps extends ElementProps<"div"> {
  /** The buttons, yours beside ours. @default TalkButton with `onTalkStart`, CoverButton with `cover` */
  children?: PartChildren<CameraTileState>;
}

/** The row of buttons. Yours stand beside ours. */
export const CameraTileActions = (props: CameraTileActionsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { camera, cover, talk } = useTile("CameraTile.Actions");
  return (
    <div
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.row, local.class)}
      data-talking={camera.isTalking() ? "true" : undefined}
    >
      {local.children === undefined ? (
        <>
          {talk.isOffered() ? <CameraTileTalkButton /> : null}
          {cover.isOffered() ? <CameraTileCoverButton /> : null}
        </>
      ) : (
        renderChildren(local.children, camera)
      )}
    </div>
  );
};

/** Props of the button that is held to talk. */
export interface CameraTileTalkButtonProps extends ElementProps<"button"> {
  /** What stands on the button. @default a microphone, the words and the bars of the voice */
  children?: PartChildren<CameraTileButtonState>;
}

/** Held to talk. Without `onTalkStart` nobody is called. */
export const CameraTileTalkButton = (props: CameraTileTalkButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "disabled",
    "onContextMenu",
    "onPointerDown",
    "ref",
  ]);
  const { camera, controller, talk } = useTile("CameraTile.TalkButton");
  /** Draws the microphone, the words and the bars, which move with the voice. */
  const defaultChildren = (): Content => (
    <>
      <span class={SLOTS.icons()}>
        <Icon icon={Mic} />
      </span>
      <TextSwapRoot animation="status">{talk.buttonLabel()}</TextSwapRoot>
      <span
        aria-hidden="true"
        class={SLOTS.bars()}
        data-camera-bars=""
        data-level={talk.hasLevel ? "" : undefined}
      >
        {BARS.map((i) => (
          <i class={SLOTS.bar()} style={{ "--camera-tile-index": String(Math.floor(Math.abs(i - 9.5))) }} />
        ))}
      </span>
    </>
  );
  return (
    <button
      type="button"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.talk, local.class)}
      data-camera-talk=""
      data-state={talk.state()}
      disabled={local.disabled || camera.isUnanswered() || camera.isCovered()}
      onContextMenu={(event) => {
        appFirst(local.onContextMenu, event);
        event.preventDefault();
      }}
      onPointerDown={(event) => {
        appFirst(local.onPointerDown, event);
        controller()?.press(event);
      }}
    >
      {local.children === undefined
        ? defaultChildren()
        : renderChildren(local.children, { ...camera, label: talk.buttonLabel, defaultChildren })}
    </button>
  );
};

/** Props of the button that covers the camera. */
export interface CameraTileCoverButtonProps extends ElementProps<"button"> {
  /** What stands on the button. @default a camera that is crossed out, and the words */
  children?: PartChildren<CameraTileButtonState>;
}

/** Covers and uncovers. The lid grows out of it. */
export const CameraTileCoverButton = (props: CameraTileCoverButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "disabled", "onClick", "ref"]);
  const { camera, cover } = useTile("CameraTile.CoverButton");
  /** Draws the camera, which turns while the lid moves, and the words. */
  const defaultChildren = (): Content => (
    <>
      <span aria-hidden="true" class={SLOTS.icons()} data-turned={cover.isLidDown() ? "" : undefined}>
        <span data-icon="off">
          <Icon icon={CameraOff} />
        </span>
        <span data-icon="on">
          <Icon icon={Camera} />
        </span>
      </span>
      <TextSwapRoot animation="status">{cover.buttonLabel()}</TextSwapRoot>
    </>
  );
  return (
    <button
      type="button"
      {...rest}
      ref={local.ref}
      aria-busy={cover.state() === "asked" ? "true" : undefined}
      aria-pressed={cover.isLidDown()}
      class={composeSlotClassName(SLOTS.cover, local.class)}
      data-camera-cover=""
      data-state={cover.state() === "ok" ? undefined : cover.state()}
      disabled={local.disabled || camera.isUnanswered()}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) cover.flip();
      }}
    >
      {local.children === undefined
        ? defaultChildren()
        : renderChildren(local.children, { ...camera, label: cover.buttonLabel, defaultChildren })}
    </button>
  );
};

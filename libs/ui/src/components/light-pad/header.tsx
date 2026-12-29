import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { lightPadVariants } from "../../../styles/src/components/light-pad/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { usePadContext } from "./context.ts";
import type { LightPadPartState, LightPadState } from "./context.ts";
import { LightPadLive, LightPadStatus } from "./status.tsx";

const SLOTS = lightPadVariants();

/** Props of the row at the top of the pad. */
export interface LightPadHeaderProps extends ElementProps<"div"> {
  /** What stands in the row, for example a switch beside the title. @default Title */
  children?: PartChildren<LightPadPartState>;
}

/** The row at the top, with room beside the title. */
export const LightPadHeader = (props: LightPadHeaderProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { state } = usePadContext("LightPad.Header");
  /** Draws the title, as we do it without children. */
  const defaultChildren = (): Content => <LightPadTitle />;
  return (
    <div
      data-slot="light-pad-header"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.header, local.class)}
    >
      {local.children === undefined
        ? defaultChildren()
        : renderChildren(local.children, { ...state, defaultChildren })}
    </div>
  );
};

/** Props of the block with the two lines of text. */
export interface LightPadTitleProps extends ElementProps<"div"> {
  /** The lines of the title, one below the other. @default Label and Status */
  children?: PartChildren<LightPadState>;
}

/** Holds the name of the lamp and the line below it. */
export const LightPadTitle = (props: LightPadTitleProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { isOwnLayout, state } = usePadContext("LightPad.Title");
  return (
    <div {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.text, local.class)}>
      {local.children === undefined ? (
        <>
          <LightPadLabel />
          <LightPadStatus />
        </>
      ) : (
        renderChildren(local.children, state)
      )}
      {isOwnLayout ? null : <LightPadLive />}
    </div>
  );
};

/** Props of the line with the name of the lamp. */
export interface LightPadLabelProps extends ElementProps<"div"> {
  /** A name of yours for the lamp. @default `label` of the root */
  children?: PartChildren<LightPadState>;
}

/** Shows the name of the lamp. */
export const LightPadLabel = (props: LightPadLabelProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { state } = usePadContext("LightPad.Label");
  return (
    <div
      data-slot="light-pad-label"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.label, local.class)}
    >
      {local.children === undefined ? state.label() : renderChildren(local.children, state)}
    </div>
  );
};

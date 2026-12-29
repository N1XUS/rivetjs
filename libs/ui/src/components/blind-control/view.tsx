import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { useBlind } from "./context.ts";
import { SLOTS } from "./slots.ts";

/** Props of `BlindControl.View`, what is outside the window. */
export interface BlindControlViewProps extends ElementProps<"div"> {
  /** A video, a canvas, a `<picture>`: it fills the window. It takes no presses, the blind does. @default the picture at `view` */
  children?: Content;
}

/** What is seen outside, behind the blind. */
export const BlindControlView = (props: BlindControlViewProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { view } = useBlind("BlindControl.View");
  return (
    <>
      {local.children === undefined ? (
        <img
          alt=""
          data-slot="blind-control-view"
          draggable={false}
          {...(rest as object)}
          class={composeSlotClassName(SLOTS.view, local.class)}
          src={view()}
        />
      ) : (
        <div data-slot="blind-control-view" {...rest} class={composeSlotClassName(SLOTS.view, local.class)}>
          {local.children}
        </div>
      )}
    </>
  );
};

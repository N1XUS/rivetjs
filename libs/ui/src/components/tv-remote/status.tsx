import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { TextSwapRoot } from "../text-swap/index.ts";
import { useRemote } from "./context.ts";
import type { TvRemoteState } from "./context.ts";
import { SLOTS } from "./slots.ts";

/** Props of `TvRemote.Status`, the line below the keys. */
export interface TvRemoteStatusProps extends ElementProps<"p"> {
  /** What stands in the line. @default "No answer", when that is so */
  children?: PartChildren<TvRemoteState>;
}

/** Says that the television did not answer. Ours takes no room while there is nothing to say. */
export const TvRemoteStatus = (props: TvRemoteStatusProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { hasOwnLayout, remote, statusText } = useRemote("TvRemote.Status");
  return (
    <p
      role={hasOwnLayout() ? undefined : "status"}
      data-slot="tv-remote-status"
      {...rest}
      class={composeSlotClassName(SLOTS.status, local.class)}
      data-shown={local.children !== undefined || remote.isUnanswered() ? "" : undefined}
    >
      {local.children === undefined ? (
        <TextSwapRoot animation="status">{statusText()}</TextSwapRoot>
      ) : (
        renderChildren(local.children, remote)
      )}
    </p>
  );
};

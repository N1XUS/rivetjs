import { tvLevelPlace } from "@rivetjs/cdk/tv-remote";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useRemote } from "./context.ts";
import type { TvRemoteState } from "./context.ts";
import type { TvRemoteScreenActions } from "./screens.ts";
import { SLOTS } from "./slots.ts";

/** Makes a picture of the screen of yours follow the remote around it. The last one that came has it until it leaves. */
export function useTvRemoteScreen(screen: TvRemoteScreenActions): void {
  const { screens } = useRemote("useTvRemoteScreen");
  const remove = screens.add(screen);
  // On a page that came from a server it listens before the first key is pressed.
  clientEffect(() => {}, { when: "interaction" });
  onCleanup(remove);
}

/** Props of `TvRemote.Screen`: what the television shows. */
export interface TvRemoteScreenProps extends ElementProps<"div"> {
  /** `TvRemote.Shelves`, an image, a component of yours with `useTvRemoteScreen()`. */
  children?: PartChildren<TvRemoteState>;
}

/** What the television shows. The volume comes on it when it changes, and it goes dark with the television. */
export const TvRemoteScreen = (props: TvRemoteScreenProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { isVolumeSeen, levelNow, remote } = useRemote("TvRemote.Screen");
  return (
    <div data-slot="tv-remote-screen" {...rest} class={composeSlotClassName(SLOTS.screen, local.class)}>
      {renderChildren(local.children, remote)}
      {remote.volume() !== undefined ? (
        <span aria-hidden="true" class={SLOTS.screenVolume()} data-shown={isVolumeSeen() ? "" : undefined}>
          <i
            class={SLOTS.screenLevel()}
            data-tv-screen-level=""
            style={{ transform: tvLevelPlace(levelNow()) }}
          />
        </span>
      ) : null}
      <span aria-hidden="true" class={SLOTS.dark()} />
    </div>
  );
};

import { bigStep } from "@rivetjs/cdk/keys";
import { tvLevelPlace } from "@rivetjs/cdk/tv-remote";
import { Icon } from "@rivetjs/kit/icon";
import { bindRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Volume2, VolumeX } from "lucide";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useRemote } from "./context.ts";
import type { Drawn, TvRemoteState } from "./context.ts";
import { SLOTS } from "./slots.ts";

/** Props of `TvRemote.Volume`, the bar beside the pad. */
export interface TvRemoteVolumeProps extends ElementProps<"div"> {
  /** What stands on the level. `volumeText()` is the number. @default the number and a loudspeaker */
  children?: PartChildren<Drawn<TvRemoteState>>;
}

/** The volume: a finger moves it from where it is, arrow keys by steps. */
export const TvRemoteVolume = (props: TvRemoteVolumeProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPointerDown", "ref"]);
  const { attachVolume, barRef, isSilent, levelNow, remote, spokenVolume, words } =
    useRemote("TvRemote.Volume");
  const first = levelNow();
  /** Our number and loudspeaker, for an app that adds to them. */
  const drawn = (): Content => (
    <>
      <span aria-hidden="true" class={SLOTS.percent()}>
        {remote.volumeText()}
      </span>
      <span aria-hidden="true" class={SLOTS.icons()} data-turned={isSilent() ? "" : undefined}>
        <Icon data-icon="rest" icon={Volume2} />
        <Icon data-icon="turned" icon={VolumeX} />
      </span>
    </>
  );
  return (
    <div
      data-slot="tv-remote-volume"
      {...rest}
      ref={(element) => {
        bindRef(element, barRef as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.volume, local.class)}
      data-muted={isSilent() ? "" : undefined}
      data-tv-volume=""
      onPointerDown={(event) => {
        if (appFirst(local.onPointerDown, event)) attachVolume()?.press(event);
      }}
    >
      <i
        aria-hidden="true"
        class={SLOTS.level()}
        data-tv-level=""
        style={{ transform: tvLevelPlace(first) }}
      />
      {local.children === undefined
        ? drawn()
        : renderChildren(local.children, { ...remote, defaultChildren: drawn })}
      <input
        type="range"
        aria-label={words("volume")}
        aria-orientation="vertical"
        aria-valuetext={spokenVolume()}
        class={SLOTS.input()}
        data-tv-input=""
        disabled={!remote.isOn()}
        max={100}
        min={0}
        step={5}
        value={Math.round(first * 100)}
        onInput={() => attachVolume()?.input()}
        onKeyDown={(event) => bigStep(event)}
      />
    </div>
  );
};

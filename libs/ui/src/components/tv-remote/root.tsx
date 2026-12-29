import { useLocale } from "@rivetjs/cdk/i18n";
import { attachTvPad, attachTvVolume } from "@rivetjs/cdk/tv-remote";
import { onCleanup, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { createRemoteActions } from "./actions.ts";
import { createAttached } from "./attached.ts";
import { TvRemoteContext } from "./context.ts";
import type { TvRemoteContextValue, TvRemoteState } from "./context.ts";
import { TvRemoteControls } from "./controls.tsx";
import { TvRemoteKeys } from "./keys.tsx";
import { DEFAULT_LABELS } from "./labels.ts";
import type { Words } from "./labels.ts";
import { createPower } from "./power.ts";
import { OWN_PROPS } from "./root-props.ts";
import type { TvRemoteRootProps } from "./root-props.ts";
import { createScreens } from "./screens.ts";
import { SLOTS } from "./slots.ts";
import { TvRemoteStatus } from "./status.tsx";
import { createVolume } from "./volume.ts";

/** A remote for a television. It says what was asked for by callbacks and shows what the television said by props. */
export const TvRemoteRoot = (props: TvRemoteRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, OWN_PROPS);
  const root = createRef<HTMLDivElement>();
  const padRef = createRef<HTMLDivElement>();
  const barRef = createRef<HTMLDivElement>();
  const near = useLocale().locale;
  /** A word of the app, or ours. */
  const words: Words = (name) => local.labels?.[name] ?? DEFAULT_LABELS[name];

  const power = createPower(local);
  const { asked, isOn, isUnanswered } = power;
  const screens = createScreens();
  const actions = createRemoteActions(local, screens, isOn);
  const volume = createVolume(local, near);

  const pad = createAttached(padRef, (element) =>
    attachTvPad(element, {
      get isDisabled() {
        return !untrack(isOn);
      },
      onMove: actions.move,
      onSelect: actions.select,
      onBack: actions.back,
      onLean: actions.lean,
    }),
  );
  /** The level that is drawn. A change that wakes a cold bar finds it as the page showed it. */
  let shown = untrack(volume.level);
  const bar = createAttached(barRef, (element) =>
    attachTvVolume(element, {
      get volume() {
        return shown;
      },
      get isDisabled() {
        return !untrack(isOn);
      },
      levels: () => untrack(root)?.querySelectorAll<HTMLElement>("[data-tv-screen-level]") ?? [],
      onChange: volume.change,
    }),
  );
  clientEffect(
    () => {
      const next = volume.level();
      if (next === shown) return;
      const attached = bar.controller();
      shown = next;
      attached?.refresh();
      untrack(volume.show);
    },
    { when: "interaction" },
  );
  onCleanup(() => {
    volume.destroy();
    pad.destroy();
    bar.destroy();
  });

  const remote: TvRemoteState = {
    isOn,
    volume: () => local.volume,
    volumeText: () => (local.isMuted ? words("muted") : volume.text()),
    isMuted: () => !!local.isMuted,
    isPlaying: () => !!local.isPlaying,
    asked,
    isUnanswered,
    move: (direction, steps = 1) => actions.move(direction, steps),
    select: actions.select,
    back: actions.back,
    home: actions.home,
    togglePlay: actions.togglePlay,
    toggleMute: () =>
      untrack(() => {
        if (isOn()) local.onMutedChange?.(!local.isMuted);
      }),
    setVolume: (next) =>
      untrack(() => {
        if (isOn() && local.volume !== undefined) volume.set(next);
      }),
    togglePower: () => untrack(power.toggle),
  };
  /** The keys that have something to do. */
  const has: TvRemoteContextValue["has"] = {
    power: () => !!local.onPowerChange,
    home: () => !!local.onHome,
    play: () => !!local.onPlayPause,
    mute: () => !!local.onMutedChange,
  };
  const context: TvRemoteContextValue = {
    remote,
    screens,
    words,
    spokenVolume: () => (local.isMuted ? words("muted") : volume.spoken()),
    isSilent: volume.isSilent,
    isVolumeSeen: volume.isSeen,
    levelNow: () => shown,
    has,
    statusText() {
      if (asked() !== undefined) return words("asked");
      return isUnanswered() ? words("unanswered") : "";
    },
    padRef,
    barRef,
    attachPad: pad.controller,
    attachVolume: bar.controller,
    hasOwnLayout: () => local.children !== undefined,
  };
  return (
    <div
      role="group"
      aria-label={local.name}
      data-slot="tv-remote"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-off={isOn() ? undefined : ""}
    >
      <Provider token={TvRemoteContext} value={context}>
        {local.children === undefined ? (
          <>
            <TvRemoteControls />
            <TvRemoteKeys />
            <TvRemoteStatus />
          </>
        ) : (
          <>
            {renderChildren(local.children, remote)}
            <span role="status" class={SLOTS.status()}>
              {context.statusText()}
            </span>
          </>
        )}
      </Provider>
    </div>
  );
};

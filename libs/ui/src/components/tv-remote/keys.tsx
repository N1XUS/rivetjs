import { Icon } from "@rivetjs/kit/icon";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { House, Pause, Play, Power, Undo2, VolumeX } from "lucide";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useRemote } from "./context.ts";
import type { TvRemoteState } from "./context.ts";
import { SLOTS } from "./slots.ts";

/** Props of `TvRemote.Keys`, the row of keys. */
export interface TvRemoteKeysProps extends ElementProps<"div"> {
  /** What stands in the row. @default the keys that have a callback, and Back */
  children?: PartChildren<TvRemoteState>;
}

/** A row of keys, all of one width. */
export const TvRemoteKeys = (props: TvRemoteKeysProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { has, remote } = useRemote("TvRemote.Keys");
  return (
    <div data-slot="tv-remote-keys" {...rest} class={composeSlotClassName(SLOTS.keys, local.class)}>
      {local.children === undefined ? (
        <>
          {has.power() ? <TvRemotePowerKey /> : null}
          <TvRemoteBackKey />
          {has.home() ? <TvRemoteHomeKey /> : null}
          {has.play() ? <TvRemotePlayKey /> : null}
          {has.mute() ? <TvRemoteMuteKey /> : null}
        </>
      ) : (
        renderChildren(local.children, remote)
      )}
    </div>
  );
};

/** Props of `TvRemote.Key`, a key of yours. */
export interface TvRemoteKeyProps extends ElementProps<"button"> {
  /** What it does, spoken: "Source". */
  label: string;
  /** What stands in the key, usually an icon. */
  children?: PartChildren<TvRemoteState>;
}

/** A key of yours. It cannot be pressed while the television is off. */
export const TvRemoteKey = (props: TvRemoteKeyProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "disabled", "label"]);
  const { remote } = useRemote("TvRemote.Key");
  return (
    <button
      type="button"
      aria-label={local.label}
      data-slot="tv-remote-key"
      {...rest}
      class={composeSlotClassName(SLOTS.key, local.class)}
      disabled={!remote.isOn() || !!local.disabled}
    >
      {renderChildren(local.children, remote)}
    </button>
  );
};

/** Props of the keys that know what they do: power, back, home, play and mute. */
export interface TvRemoteReadyKeyProps extends ElementProps<"button"> {
  /** What stands in the key. @default its icon */
  children?: PartChildren<TvRemoteState>;
}

/** Switches on and off. Pale while the television was only asked, red when it did not answer: the next press asks again. */
export const TvRemotePowerKey = (props: TvRemoteReadyKeyProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick"]);
  const { remote, words } = useRemote("TvRemote.PowerKey");
  /** How the key looks: a question that is open goes before what is true. */
  const face = (): "asked" | "unanswered" | "on" | undefined => {
    if (remote.asked() !== undefined) return "asked";
    if (remote.isUnanswered()) return "unanswered";
    return remote.isOn() ? "on" : undefined;
  };
  return (
    <button
      type="button"
      aria-label={words(remote.isOn() ? "powerOff" : "powerOn")}
      data-slot="tv-remote-key"
      {...rest}
      aria-busy={remote.asked() === undefined ? undefined : "true"}
      class={composeSlotClassName(SLOTS.key, local.class)}
      data-power=""
      data-state={face()}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) remote.togglePower();
      }}
    >
      {local.children === undefined ? <Icon icon={Power} /> : renderChildren(local.children, remote)}
    </button>
  );
};

/** Goes back, on the picture of the screen and in the app. */
export const TvRemoteBackKey = (props: TvRemoteReadyKeyProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "onClick"]);
  const { remote, words } = useRemote("TvRemote.BackKey");
  return (
    <TvRemoteKey
      label={words("back")}
      {...rest}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) remote.back();
      }}
    >
      {local.children === undefined ? <Icon icon={Undo2} /> : renderChildren(local.children, remote)}
    </TvRemoteKey>
  );
};

/** Goes to the first screen of the television. */
export const TvRemoteHomeKey = (props: TvRemoteReadyKeyProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "onClick"]);
  const { remote, words } = useRemote("TvRemote.HomeKey");
  return (
    <TvRemoteKey
      label={words("home")}
      {...rest}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) remote.home();
      }}
    >
      {local.children === undefined ? <Icon icon={House} /> : renderChildren(local.children, remote)}
    </TvRemoteKey>
  );
};

/** Plays and pauses. Its icon turns into the other one. */
export const TvRemotePlayKey = (props: TvRemoteReadyKeyProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "onClick"]);
  const { remote, words } = useRemote("TvRemote.PlayKey");
  return (
    <TvRemoteKey
      label={words(remote.isPlaying() ? "pause" : "play")}
      {...rest}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) remote.togglePlay();
      }}
    >
      {local.children === undefined ? (
        <span class={SLOTS.icons()} data-turned={remote.isPlaying() ? "" : undefined}>
          <Icon data-icon="rest" icon={Play} />
          <Icon data-icon="turned" icon={Pause} />
        </span>
      ) : (
        renderChildren(local.children, remote)
      )}
    </TvRemoteKey>
  );
};

/** Turns the sound off and on, and stays pressed while it is off. */
export const TvRemoteMuteKey = (props: TvRemoteReadyKeyProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "onClick"]);
  const { remote, words } = useRemote("TvRemote.MuteKey");
  return (
    <TvRemoteKey
      label={words("mute")}
      {...rest}
      aria-pressed={remote.isMuted()}
      data-state={remote.isMuted() ? "pressed" : undefined}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) remote.toggleMute();
      }}
    >
      {local.children === undefined ? <Icon icon={VolumeX} /> : renderChildren(local.children, remote)}
    </TvRemoteKey>
  );
};

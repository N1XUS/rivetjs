// TvRemote: a remote for a television: a pad for swipes, the volume, a few keys and, if you have it, a picture of the screen.
// Spec: docs/design/specs/2026-12-24-home-devices-design.md.
// - It says what was asked for by callbacks and shows what the television said by props. It knows no protocol.
// - Behaviour is `@rivetjs/cdk/tv-remote`: swipes with speed, the volume, rows whose focus follows the finger.
// - Without children it is only the remote. `TvRemote.Shelves` is a screen of rows that listens to the remote around it.
import type { DeviceState } from "@rivetjs/cdk/device";
import {
  attachTvPad,
  attachTvShelves,
  attachTvVolume,
  tvLevelPlace,
  type TvDirection,
  type TvPadController,
  type TvPlace,
  type TvShelvesController,
  type TvVolumeController,
} from "@rivetjs/cdk/tv-remote";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, House, Pause, Play, Power, Undo2, Volume2, VolumeX } from "lucide";

import { tvRemoteVariants } from "../../../styles/src/components/tv-remote/index.ts";
import { createAnswer } from "../../utils/answer.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { TextSwapRoot } from "../text-swap/index.ts";

const SLOTS = tvRemoteVariants();

/** What a screen inside the remote does with it. */
interface Screen {
  move: (direction: TvDirection, steps: number) => void;
  /** `true` when it was used up: a picture was opened. */
  select: () => boolean;
  back: () => void;
  home: () => void;
  lean: (x: number, y: number) => void;
}
interface RemoteContext {
  screen: Screen | undefined;
}
const TvRemoteContext = createContext<RemoteContext | null>(null);

/* -------------------------------------------------------------------------------------------------
 * TvRemote Root
 * -----------------------------------------------------------------------------------------------*/
interface TvRemoteLabels {
  /** Name of the pad. */
  pad: string;
  up: string;
  down: string;
  left: string;
  right: string;
  volume: string;
  muted: string;
  back: string;
  home: string;
  play: string;
  pause: string;
  mute: string;
  powerOn: string;
  powerOff: string;
  /** The television was asked to switch on or off. */
  asked: string;
  unanswered: string;
}

const LABELS: TvRemoteLabels = {
  pad: "Touch pad. Arrow keys move, Enter plays",
  up: "Up",
  down: "Down",
  left: "Left",
  right: "Right",
  volume: "Volume",
  muted: "Muted",
  back: "Back",
  home: "Home",
  play: "Play",
  pause: "Pause",
  mute: "Mute",
  powerOn: "Switch on",
  powerOff: "Switch off",
  asked: "Asked, no answer yet",
  unanswered: "No answer",
};

interface TvRemoteRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "ref" | "onVolumeChange">, Partial<DeviceState<boolean>> {
  /** Which television: "Living room TV". */
  name: string;
  /** The picture on the screen: `TvRemote.Shelves`, an image, anything. Without it there is only the remote. */
  children?: Content;
  /** It is on, as the television said. `asked` and `isUnanswered` belong to it. @default true */
  value?: boolean;
  /** The button for the power. While a returned promise is open it is pale; if it fails, the television did not answer. */
  onPowerChange?: (isOn: boolean) => unknown;
  /** A swipe or an arrow key. A quick swipe is more than one step. */
  onMove?: (direction: TvDirection, steps: number) => void;
  /** A tap on the pad, Enter. */
  onSelect?: () => void;
  onBack?: () => void;
  onHome?: () => void;
  /** How far the finger is on its way to the next step, -1 to 1 on both axes. */
  onLean?: (x: number, y: number) => void;
  /** 0 to 1. Without it there is no bar. */
  volume?: number;
  /** Also while the finger moves. */
  onVolumeChange?: (volume: number) => void;
  isMuted?: boolean;
  onMutedChange?: (isMuted: boolean) => void;
  isPlaying?: boolean;
  onPlayPause?: (isPlaying: boolean) => void;
  labels?: Partial<TvRemoteLabels>;
  class?: string;
}

/** How long the volume stays on the screen. */
const VOLUME_STAYS = 1200;

const TvRemoteRoot = (props: TvRemoteRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "asked",
    "children",
    "class",
    "isMuted",
    "isPlaying",
    "isUnanswered",
    "labels",
    "name",
    "onBack",
    "onHome",
    "onLean",
    "onMove",
    "onMutedChange",
    "onPlayPause",
    "onPowerChange",
    "onSelect",
    "onVolumeChange",
    "value",
    "volume",
  ]);
  const root = createRef<HTMLDivElement>();
  const pad = createRef<HTMLDivElement>();
  const bar = createRef<HTMLDivElement>();
  const context: RemoteContext = { screen: undefined };
  const words = <K extends keyof TvRemoteLabels>(key: K): TvRemoteLabels[K] => local.labels?.[key] ?? LABELS[key];

  const power = createAnswer<boolean>();
  const isOn = (): boolean => local.value ?? true;
  const asked = (): boolean | undefined => {
    const next = local.asked ?? power.asked();
    return next === isOn() ? undefined : next;
  };
  const isUnanswered = (): boolean => asked() === undefined && (local.isUnanswered || power.isUnanswered());
  const isDead = (): boolean => untrack(() => !isOn());
  const turn = (): void => {
    const next = !(asked() ?? isOn());
    power.wait(next, local.onPowerChange?.(next));
  };

  const togglePlay = (): void => local.onPlayPause?.(!local.isPlaying);
  const move = (direction: TvDirection, steps: number): void =>
    untrack(() => {
      if (isDead()) return;
      context.screen?.move(direction, steps);
      local.onMove?.(direction, steps);
    });
  const select = (): void =>
    untrack(() => {
      if (isDead()) return;
      // On an open picture OK is play and pause.
      if (context.screen && !context.screen.select()) togglePlay();
      local.onSelect?.();
    });
  const back = (): void =>
    untrack(() => {
      if (isDead()) return;
      context.screen?.back();
      local.onBack?.();
    });

  let touch: TvPadController | undefined;
  const attachPad = (): TvPadController | undefined => {
    const element = untrack(pad);
    if (!element) return undefined;
    return (touch ??= attachTvPad(element, {
      get isDisabled() {
        return isDead();
      },
      onMove: move,
      onSelect: select,
      onBack: back,
      onLean: (x, y) =>
        untrack(() => {
          context.screen?.lean(x, y);
          local.onLean?.(x, y);
        }),
    }));
  };

  /* The volume. It comes on the screen when it changes, and leaves by itself. */
  const isVolumeSeen = signal(false);
  let leaves: ReturnType<typeof setTimeout> | undefined;
  const showVolume = (): void => {
    isVolumeSeen.set(true);
    clearTimeout(leaves);
    leaves = setTimeout(() => isVolumeSeen.set(false), VOLUME_STAYS);
  };
  const level = (): number => (local.isMuted ? 0 : (local.volume ?? 0));
  const percent = (): number => Math.round((local.volume ?? 0) * 100);
  const isSilent = (): boolean => !!local.isMuted || percent() === 0;
  let sound: TvVolumeController | undefined;
  let shown = untrack(level);
  const first = shown;
  const attachVolume = (): TvVolumeController | undefined => {
    const element = untrack(bar);
    if (!element) return undefined;
    return (sound ??= attachTvVolume(element, {
      get volume() {
        return shown;
      },
      get isDisabled() {
        return isDead();
      },
      levels: () => untrack(root)?.querySelectorAll<HTMLElement>("[data-tv-screen-level]") ?? [],
      onChange: (volume) =>
        untrack(() => {
          if (local.isMuted) local.onMutedChange?.(false);
          local.onVolumeChange?.(volume);
        }),
    }));
  };
  clientEffect(
    () => {
      const next = level();
      if (next === shown) return;
      const attached = attachVolume();
      shown = next;
      attached?.refresh();
      untrack(showVolume);
    },
    { when: "interaction" },
  );
  onCleanup(() => {
    clearTimeout(leaves);
    touch?.destroy();
    sound?.destroy();
  });

  const arrows = [
    ["up", ChevronUp],
    ["down", ChevronDown],
    ["left", ChevronLeft],
    ["right", ChevronRight],
  ] as const;
  return (
    <Provider token={TvRemoteContext} value={context}>
      <div
        role="group"
        aria-label={local.name}
        {...rest}
        ref={root}
        class={composeSlotClassName(SLOTS.base, local.class)}
        data-off={isOn() ? undefined : ""}
        data-slot="tv-remote"
      >
        {untrack(() => local.children !== undefined) ? (
          <div class={SLOTS.screen()} data-slot="tv-remote-screen">
            {local.children}
            {untrack(() => local.volume !== undefined) ? (
              <span aria-hidden="true" class={SLOTS.screenVolume()} data-shown={isVolumeSeen() ? "" : undefined}>
                <i class={SLOTS.screenLevel()} data-tv-screen-level="" style={{ transform: tvLevelPlace(first) }} />
              </span>
            ) : null}
            <span aria-hidden="true" class={SLOTS.dark()} />
          </div>
        ) : null}
        <div class={SLOTS.controls()}>
          <div
            role="group"
            aria-disabled={isOn() ? undefined : "true"}
            aria-label={words("pad")}
            ref={pad}
            class={SLOTS.pad()}
            data-tv-pad=""
            tabIndex={isOn() ? 0 : -1}
            onKeyDown={(event) => attachPad()?.key(event)}
            onPointerDown={(event) => attachPad()?.press(event)}
          >
            <span aria-hidden="true" class={SLOTS.knob()} data-tv-knob="">
              <i />
            </span>
            {arrows.map(([direction, icon]) => (
              <button
                type="button"
                aria-label={words(direction)}
                class={SLOTS.arrow()}
                data-direction={direction}
                disabled={!isOn()}
                tabIndex={-1}
                onClick={() => move(direction, 1)}
              >
                <Icon icon={icon} />
              </button>
            ))}
          </div>
          {untrack(() => local.volume !== undefined) ? (
            <div
              ref={bar}
              class={SLOTS.volume()}
              data-muted={isSilent() ? "" : undefined}
              data-tv-volume=""
              onPointerDown={(event) => attachVolume()?.press(event)}
            >
              <i aria-hidden="true" class={SLOTS.level()} data-tv-level="" style={{ transform: tvLevelPlace(first) }} />
              <span aria-hidden="true" class={SLOTS.percent()}>
                {local.isMuted ? words("muted") : String(percent())}
              </span>
              <span aria-hidden="true" class={SLOTS.icons()} data-turned={isSilent() ? "" : undefined}>
                <Icon icon={Volume2} />
                <Icon icon={VolumeX} />
              </span>
              <input
                type="range"
                aria-label={words("volume")}
                aria-orientation="vertical"
                aria-valuetext={local.isMuted ? words("muted") : `${percent()} %`}
                class={SLOTS.input()}
                disabled={!isOn()}
                max={100}
                min={0}
                step={5}
                value={Math.round(first * 100)}
                onInput={() => attachVolume()?.input()}
              />
            </div>
          ) : null}
        </div>
        <div class={SLOTS.keys()}>
          {untrack(() => local.onPowerChange) ? (
            <button
              type="button"
              aria-busy={asked() === undefined ? undefined : "true"}
              aria-label={words(isOn() ? "powerOff" : "powerOn")}
              class={SLOTS.key()}
              data-power=""
              data-state={asked() !== undefined ? "asked" : isUnanswered() ? "unanswered" : isOn() ? "on" : undefined}
              onClick={turn}
            >
              <Icon icon={Power} />
            </button>
          ) : null}
          <button type="button" aria-label={words("back")} class={SLOTS.key()} disabled={!isOn()} onClick={back}>
            <Icon icon={Undo2} />
          </button>
          {untrack(() => local.onHome) ? (
            <button
              type="button"
              aria-label={words("home")}
              class={SLOTS.key()}
              disabled={!isOn()}
              onClick={() => {
                context.screen?.home();
                local.onHome?.();
              }}
            >
              <Icon icon={House} />
            </button>
          ) : null}
          {untrack(() => local.onPlayPause) ? (
            <button type="button" aria-label={words(local.isPlaying ? "pause" : "play")} class={SLOTS.key()} disabled={!isOn()} onClick={togglePlay}>
              <span class={SLOTS.icons()} data-turned={local.isPlaying ? "" : undefined}>
                <Icon icon={Play} />
                <Icon icon={Pause} />
              </span>
            </button>
          ) : null}
          {untrack(() => local.onMutedChange) ? (
            <button
              type="button"
              aria-label={words("mute")}
              aria-pressed={!!local.isMuted}
              class={SLOTS.key()}
              data-state={local.isMuted ? "pressed" : undefined}
              disabled={!isOn()}
              onClick={() => local.onMutedChange?.(!local.isMuted)}
            >
              <Icon icon={VolumeX} />
            </button>
          ) : null}
        </div>
        <p role="status" class={SLOTS.status()} data-shown={isUnanswered() ? "" : undefined}>
          <TextSwapRoot animation="status">{asked() !== undefined ? words("asked") : isUnanswered() ? words("unanswered") : ""}</TextSwapRoot>
        </p>
      </div>
    </Provider>
  );
};

/* -------------------------------------------------------------------------------------------------
 * TvRemote Shelves
 * -----------------------------------------------------------------------------------------------*/
interface TvShelfItem {
  id: string;
  title: string;
  /** A picture, 12 by 7. */
  src: string;
}
interface TvShelf {
  title: string;
  items: readonly TvShelfItem[];
}

interface TvRemoteShelvesProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> {
  /** One or two rows of pictures. */
  rows: readonly TvShelf[];
  /** Which picture has the focus. Leave it out and the shelves keep it. */
  focused?: TvPlace;
  defaultFocused?: TvPlace;
  onFocusedChange?: (focused: TvPlace, item: TvShelfItem) => void;
  /** The focused picture fills the screen. Leave it out and the shelves keep it. */
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean, item: TvShelfItem) => void;
  /** How much of the opened one was seen, 0 to 1. */
  progress?: number;
  class?: string;
}

const START: TvPlace = { row: 0, column: 0 };

const TvRemoteShelves = (props: TvRemoteShelvesProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "defaultFocused",
    "defaultOpen",
    "focused",
    "isOpen",
    "onFocusedChange",
    "onOpenChange",
    "progress",
    "rows",
  ]);
  const remote = useContext(TvRemoteContext);
  const root = createRef<HTMLDivElement>();
  const kept = signal<TvPlace>(untrack(() => local.defaultFocused ?? START));
  const keptOpen = signal(untrack(() => local.defaultOpen ?? false));
  const place = (): TvPlace => local.focused ?? kept();
  const isOpen = (): boolean => local.isOpen ?? keptOpen();
  const itemAt = ({ row, column }: TvPlace): TvShelfItem | undefined => local.rows[row]?.items[column];
  const item = (): TvShelfItem | undefined => itemAt(place());

  let shelves: TvShelvesController | undefined;
  let shown = untrack(() => ({ place: place(), isOpen: isOpen() }));
  const first = shown;
  const attach = (): TvShelvesController | undefined => {
    const element = untrack(root);
    if (!element) return undefined;
    return (shelves ??= attachTvShelves(element, {
      get place() {
        return shown.place;
      },
      get isOpen() {
        return shown.isOpen;
      },
    }));
  };
  const focus = (next: TvPlace): void => {
    const now = place();
    const target = itemAt(next);
    if (!target || (next.row === now.row && next.column === now.column)) return;
    kept.set(next);
    local.onFocusedChange?.(next, target);
  };
  const open = (next: boolean): void => {
    const target = item();
    if (!target || next === isOpen()) return;
    keptOpen.set(next);
    local.onOpenChange?.(next, target);
  };
  const screen: Screen = {
    move(direction, steps) {
      // An opened picture is left downwards, like a sheet.
      if (isOpen()) return direction === "down" ? open(false) : undefined;
      const next = attach()?.next(direction, steps);
      if (next) focus(next);
    },
    select() {
      if (isOpen()) return false;
      attach();
      open(true);
      return true;
    },
    back: () => open(false),
    home() {
      open(false);
      focus(START);
    },
    lean: (x, y) => attach()?.lean(x, y),
  };
  if (remote) remote.screen = screen;
  clientEffect(
    () => {
      const next = { place: place(), isOpen: isOpen() };
      if (next.isOpen === shown.isOpen && next.place.row === shown.place.row && next.place.column === shown.place.column) return;
      const attached = attach();
      shown = next;
      attached?.refresh();
    },
    { when: "interaction" },
  );
  onCleanup(() => {
    if (remote?.screen === screen) remote.screen = undefined;
    shelves?.destroy();
  });

  return (
    <div
      role="group"
      {...rest}
      ref={root}
      class={composeSlotClassName(SLOTS.shelves, local.class)}
      data-open={isOpen() ? "" : undefined}
      data-slot="tv-remote-shelves"
      data-tv-shelves=""
    >
      {local.rows.map((row, r) => (
        <div aria-hidden="true" class={SLOTS.shelf()}>
          <span class={SLOTS.shelfTitle()} dir="auto">
            {row.title}
          </span>
          <div
            class={SLOTS.row()}
            data-tv-row=""
            style={{ "--tv-remote-count": String(row.items.length), "--tv-remote-at": String(first.place.row === r ? first.place.column : 0) }}
          >
            {row.items.map((each, c) => (
              <span
                class={SLOTS.item()}
                data-focused={place().row === r && place().column === c ? "" : undefined}
                data-tv-item=""
                style={{ visibility: first.isOpen && first.place.row === r && first.place.column === c ? "hidden" : undefined }}
              >
                <img alt="" src={each.src} />
              </span>
            ))}
          </div>
        </div>
      ))}
      <div aria-hidden="true" class={SLOTS.full()} data-tv-full="" style={{ visibility: first.isOpen ? "visible" : "hidden" }}>
        <img alt="" src={item()?.src} />
        <span class={SLOTS.caption()} dir="auto">
          {item()?.title}
        </span>
        {untrack(() => local.progress !== undefined) ? (
          <span class={SLOTS.progress()}>
            <i style={{ transform: `scaleX(${local.progress ?? 0})` }} />
          </span>
        ) : null}
      </div>
      <span role="status" class={SLOTS.status()}>
        {item()?.title}
      </span>
    </div>
  );
};

export { TvRemoteRoot, TvRemoteShelves };
export type { TvRemoteLabels, TvRemoteRootProps, TvRemoteShelvesProps, TvShelf, TvShelfItem };

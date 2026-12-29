import { attachCameraTile } from "@rivetjs/cdk/camera-tile";
import type {
  CameraEvent,
  CameraTileController,
  CameraTileOptions,
  CameraView,
  CameraWords,
} from "@rivetjs/cdk/camera-tile";
import { untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import type { Moments } from "./moments.ts";
import type { CameraTileRootProps } from "./types.ts";

/** What the controller has to know about the camera, read at one moment. */
export interface TileFacts {
  /** The right end of the track, in milliseconds since 1970. */
  now: number;
  /** How far the track goes back, in milliseconds. */
  span: number;
  /** What happened, for the needle to stop at. */
  events: readonly CameraEvent[];
  /** The marks of the track, in the order they are drawn. */
  marks: ReturnType<Moments["marks"]>;
  /** The moment the app wants to show. */
  at: number | null | undefined;
  /** Whether the camera said that it is covered. */
  isCovered: boolean;
  /** Whether the lid stands before the picture. */
  isLidDown: boolean;
  /** Whether the camera does not answer. */
  isIdle: boolean;
  /** The words in the corner at rest, to write them again when they change. */
  tag: string;
  /** The words for screen readers at rest, for the same reason. */
  text: string;
}

/** What the root gives to its controller. */
interface TileSources extends Pick<CameraTileOptions, "onSeek" | "onSeekEnd" | "onTalk" | "rest" | "words"> {
  /** The live props of the root that are read at the moment they are needed. */
  props: Pick<CameraTileRootProps, "talkLevel">;
  /** The root element, as soon as it is in the page. */
  element: () => HTMLElement | null | undefined;
  /** Reads what the controller has to know now. */
  readFacts: () => TileFacts;
  /** What is seen, for the parts of the app. */
  seen: Signal<CameraView>;
}

/** The behaviour of a tile, which is attached when somebody uses it first. */
export interface TileControl {
  /** What the server drew, before any script ran. */
  first: TileFacts;
  /** Attaches the behaviour, or gives the one that is there. */
  attach: () => CameraTileController | undefined;
  /** Hands new facts to the behaviour. Without a change nothing is attached. */
  follow: () => void;
  /** Takes the behaviour off the page, if there was any. */
  destroy: () => void;
}

/** Connects the behaviour of the cdk to the props and signals of the root. */
export function createTileControl(sources: TileSources): TileControl {
  const { props, element, readFacts, seen, words, rest, onSeek, onSeekEnd, onTalk } = sources;
  /** What the tile was told last. A change that wakes up a cold tile finds it as the server drew it. */
  let shown = untrack(readFacts);
  let attached: CameraTileController | undefined;

  const options: CameraTileOptions = {
    get now() {
      return shown.now;
    },
    get span() {
      return shown.span;
    },
    get events() {
      return shown.events;
    },
    get marks() {
      return shown.marks.map(({ height }) => height);
    },
    get at() {
      return shown.at;
    },
    get isCovered() {
      return shown.isCovered;
    },
    get isLidDown() {
      return shown.isLidDown;
    },
    get isIdle() {
      return shown.isIdle;
    },
    get level() {
      return props.talkLevel;
    },
    words: (at, event): CameraWords => untrack(() => words(at, event)),
    rest: () => untrack(rest),
    onView(next) {
      const last = untrack(seen);
      const isSame = next.at === last.at && next.event === last.event && next.isHeld === last.isHeld;
      if (!isSame) seen.set(next);
    },
    onSeek: (at) => untrack(() => onSeek?.(at)),
    onSeekEnd: (at) => untrack(() => onSeekEnd?.(at)),
    onTalk,
  };

  const control: TileControl = {
    first: shown,
    attach: () =>
      untrack(() => {
        const root = element();
        return root ? (attached ??= attachCameraTile(root, options)) : undefined;
      }),
    follow() {
      const next = readFacts();
      const isSame = (Object.keys(next) as (keyof TileFacts)[]).every((key) => next[key] === shown[key]);
      if (isSame) return;
      const tile = control.attach();
      shown = next;
      tile?.refresh();
    },
    destroy: () => attached?.destroy(),
  };
  return control;
}

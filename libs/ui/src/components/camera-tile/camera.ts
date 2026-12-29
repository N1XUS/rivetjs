import type { CameraView, CameraWords } from "@rivetjs/cdk/camera-tile";
import { HOUR } from "@rivetjs/cdk/day-axis";
import { signal, untrack } from "@rivetjs/reactivity";

import { createAnswer } from "../../utils/answer.ts";
import { createCameraWords } from "./camera-words.ts";
import type { TileWords } from "./camera-words.ts";
import { createConnection } from "./connection.ts";
import type { Connection } from "./connection.ts";
import type { CameraTileContextValue } from "./context.ts";
import { createTileControl } from "./controller.ts";
import type { TileControl } from "./controller.ts";
import { createCover } from "./cover-state.ts";
import type { Cover } from "./cover-state.ts";
import { createLabelOf, createMoments } from "./moments.ts";
import { createTalk } from "./talk-state.ts";
import type { Talk } from "./talk-state.ts";
import type { CameraTileRootProps, CameraTileState } from "./types.ts";

/** One step of the slider: a quarter of an hour. */
const SLIDER_STEP = HOUR / 4;

/** Everything the root holds: what its parts share, and what the root needs itself. */
export interface CameraModel {
  /** What the parts inside get through the context. */
  context: CameraTileContextValue;
  /** The behaviour, attached when somebody uses it first. */
  control: TileControl;
  /** Whether the first picture shows an earlier moment. */
  startsAway: boolean;
  /** Whether the picture is on its way. */
  isLoading: () => boolean;
  /** Announced to screen readers when something did not work. */
  status: () => string;
  /** Hands changed props to the behaviour. Call it in an effect. */
  follow: () => void;
}

/** Creates the camera of a tile from the live props of its root. */
export function createCamera(
  props: Omit<CameraTileRootProps, "children">,
  nearestLocale: string,
  element: () => HTMLElement | null | undefined,
): CameraModel {
  const label = createLabelOf(props);
  const moments = createMoments(props, nearestLocale);
  const connection = createConnection(props);
  const cover = createCover(props, label);
  const talk = createTalk(props, label);
  const picture = createAnswer<number | "live">();
  /** Tells whether the picture is on its way, by the props or a promise. */
  const isLoading = (): boolean => !connection.isLost() && (props.isLoading || picture.asked() !== undefined);
  const words = createCameraWords({ props, label, moments, connection, cover, talk, isLoading });

  const start = untrack(() => props.at) ?? null;
  const startEvent = untrack(moments.events).find(({ at }) => at === start);
  const seen = signal<CameraView>({ at: start, event: startEvent, isHeld: false });

  const control = createTileControl({
    props,
    element,
    seen,
    readFacts: () => ({
      now: props.now,
      span: moments.span(),
      events: moments.events(),
      marks: moments.marks(),
      at: props.at,
      isCovered: cover.isCovered(),
      isLidDown: cover.isLidDown(),
      isIdle: connection.isLost(),
      ...words.atRest(),
    }),
    words: words.forMoment,
    rest: words.atRest,
    onSeek: (at) => props.onSeek?.(at),
    onSeekEnd: (at) => picture.wait(at ?? "live", props.onSeekEnd?.(at)),
    onTalk: talk.onTalk,
  });
  const { first } = control;

  const firstWords: CameraWords = untrack(() =>
    start === null ? words.atRest() : words.forMoment(start, undefined),
  );
  const context: CameraTileContextValue = {
    camera: createStateForApp({ seen, words, control, connection, cover, talk }),
    props,
    label,
    controller: control.attach,
    first: {
      share: start === null ? 1 : Math.min(1, Math.max(0, 1 - (first.now - start) / first.span)),
      words: firstWords,
      steps: Math.max(1, Math.round(first.span / SLIDER_STEP)),
    },
    marks: moments.marks,
    begins: () => moments.nameOf(props.now - moments.span()),
    canSeek: () => !cover.isLidDown() && !connection.isLost(),
    isRetryFailed: connection.isRetryFailed,
    cover,
    lidText: words.onLid,
    talk,
  };
  const model: CameraModel = {
    context,
    control,
    startsAway: start !== null,
    isLoading,
    status: words.status,
    follow() {
      if (!connection.isLost()) connection.forgetRetry();
      control.follow();
    },
  };
  return model;
}

/** The pieces of the camera that an app may read or use. */
interface StateSources {
  /** What the behaviour says is seen now. */
  seen: () => CameraView;
  /** Puts the moment on show into words. */
  words: TileWords;
  /** The behaviour, to go to another moment. */
  control: TileControl;
  /** The way to the camera, to ask it again. */
  connection: Connection;
  /** The cover, to close and open it. */
  cover: Cover;
  /** The button to talk, to know whether it is held. */
  talk: Talk;
}

/** Collects what function children and `useCameraTile` get. */
function createStateForApp(sources: StateSources): CameraTileState {
  const { seen, words, control, connection, cover, talk } = sources;
  const state: CameraTileState = {
    at: () => seen().at,
    isLive: () => seen().at === null,
    text() {
      const { at, event } = seen();
      return at === null ? words.atRest().tag : words.forMoment(at, event).tag;
    },
    event: () => seen().event,
    isSeeking: () => seen().isHeld,
    seek: (at) => control.attach()?.seek(at),
    goLive: () => control.attach()?.seek(null),
    isTalking: talk.isTalking,
    isCovered: cover.isCovered,
    setCovered: cover.setCovered,
    asked: cover.asked,
    isUnanswered: connection.isLost,
    isRetrying: connection.isRetrying,
    retry: connection.retry,
  };
  return state;
}

// CameraTile: what a camera sees, its last day on a track, a cover, and a button to talk.
// Spec: docs/design/specs/2026-12-24-home-devices-design.md.
// - The picture is the app's: a video, a canvas or `src`. This file never loads or plays anything.
// - Behaviour is `attachCameraTile` of `@rivetjs/cdk/camera-tile`. It owns the words in the corner, the needle and the lid after the
//   first picture.
// - Covered means: nothing of the picture is seen or read out. Whether it is covered is what the camera said, not what was asked.
import {
  attachCameraTile,
  cameraMarks,
  cameraMotion,
  cameraNeedlePlace,
  type CameraEvent,
  type CameraTileController,
  type CameraWords,
} from "@rivetjs/cdk/camera-tile";
import { clockText, HOUR, timeText } from "@rivetjs/cdk/day-axis";
import type { DeviceState } from "@rivetjs/cdk/device";
import { useLocale } from "@rivetjs/cdk/i18n";
import { Icon } from "@rivetjs/kit/icon";
import { computed, onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Camera, CameraOff, Mic } from "lucide";

import { cameraTileVariants } from "../../../styles/src/components/camera-tile/index.ts";
import { createAnswer } from "../../utils/answer.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { TextSwapRoot } from "../text-swap/index.ts";

const SLOTS = cameraTileVariants();

/* -------------------------------------------------------------------------------------------------
 * CameraTile Root
 * -----------------------------------------------------------------------------------------------*/
interface CameraTileLabels {
  live: string;
  /** The live picture was asked for and is on its way. */
  goingLive: string;
  now: string;
  /** Name of the track. */
  track: string;
  cover: string;
  uncover: string;
  covering: string;
  uncovering: string;
  covered: (since: string | undefined) => string;
  /** The camera was asked to cover or uncover itself and did not answer. */
  coverUnanswered: string;
  talk: string;
  /** While the way to the camera is made. */
  connecting: string;
  talking: string;
  /** After a press that was too short. */
  keepHolding: string;
  talkFailed: string;
  unanswered: (since: string | undefined) => string;
  retry: string;
  asking: string;
  stillUnanswered: string;
}

const LABELS: CameraTileLabels = {
  live: "Live",
  goingLive: "Going live",
  now: "Now",
  track: "Look back",
  cover: "Cover",
  uncover: "Uncover",
  covering: "Covering",
  uncovering: "Uncovering",
  covered: (since) => (since ? `Covered since ${since}` : "Covered"),
  coverUnanswered: "No answer",
  talk: "Hold to talk",
  connecting: "Connecting",
  talking: "Talking",
  keepHolding: "Keep holding",
  talkFailed: "Could not connect",
  unanswered: (since) => (since ? `No answer since ${since}` : "No answer"),
  retry: "Try again",
  asking: "Asking again",
  stillUnanswered: "Still no answer",
};

interface CameraTileRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "ref"> {
  /** Which camera: "Garden". */
  name: string;
  /** This moment, in milliseconds since 1970: the right end of the track. */
  now: number;
  /** The picture: a video, a canvas, an image. Show there what was seen at the moment `onSeek` gives you. */
  children?: Content;
  /** Or an image, instead of children. */
  src?: string;
  /** What the image shows. @default the name */
  alt?: string;
  /** A tiny version of the live picture. It stands there, soft, until the live one has come. */
  preview?: string;
  /** How far the track goes back, in milliseconds. @default 24 hours */
  span?: number;
  /** What happened. The track stops there, and the picture leans in to `box`. */
  events?: readonly CameraEvent[];
  /** How much moved, 0 to 1, from the start of the track to its end, in even steps. @default a hill at every event */
  motion?: readonly number[];
  /** The moment shown, `null` for live. Leave it out and the tile keeps it itself. */
  at?: number | null;
  /** The moment under the finger, `null` when it is live again. Also on the way: show a small picture here. */
  onSeek?: (at: number | null) => void;
  /** It came to rest there: load the real picture. While a returned promise is open, the picture is soft. */
  onSeekEnd?: (at: number | null) => unknown;
  /** The picture is on its way. */
  isLoading?: boolean;
  /** The cover: `value` is what the camera said. Without it there is no button for it. */
  cover?: DeviceState<boolean>;
  /** Since when it is covered. */
  coveredAt?: number;
  /** The button to cover was pressed. While a returned promise is open the lid is pale; if it fails, the camera did not answer. */
  onCoverChange?: (isCovered: boolean) => unknown;
  /** The button to talk is held. Return a promise while the way to the camera is made. Without it there is no button. */
  onTalkStart?: () => unknown;
  onTalkEnd?: () => void;
  /** Loudness of the voice, 0 to 1, read while somebody talks. */
  talkLevel?: () => number;
  /** The camera does not answer. The last picture stays, pale. */
  isUnanswered?: boolean;
  /** When it answered last. */
  answeredAt?: number;
  /** Ask the camera again. */
  onRetry?: () => unknown;
  /** Where the camera is: `"Europe/Kyiv"`. @default "UTC" */
  timeZone?: string;
  /** Language of the times. @default the nearest I18nProvider */
  locale?: string;
  labels?: Partial<CameraTileLabels>;
  class?: string;
}

const BARS = Array.from({ length: 20 }, (_, i) => i);
const NONE: readonly CameraEvent[] = [];

const CameraTileRoot = (props: CameraTileRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "alt",
    "answeredAt",
    "at",
    "children",
    "class",
    "cover",
    "coveredAt",
    "events",
    "isLoading",
    "isUnanswered",
    "labels",
    "locale",
    "motion",
    "name",
    "now",
    "onCoverChange",
    "onRetry",
    "onSeek",
    "onSeekEnd",
    "onTalkEnd",
    "onTalkStart",
    "preview",
    "span",
    "src",
    "talkLevel",
    "timeZone",
  ]);
  const near = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const words = <K extends keyof CameraTileLabels>(key: K): CameraTileLabels[K] => local.labels?.[key] ?? LABELS[key];
  const locale = (): string => local.locale ?? near;
  const zone = (): string => local.timeZone ?? "UTC";
  const span = (): number => local.span ?? 24 * HOUR;
  const events = (): readonly CameraEvent[] => local.events ?? NONE;
  const timeOf = (at: number | undefined): string | undefined => (at === undefined ? undefined : timeText(at, locale(), zone()));
  const momentOf = (at: number): string => clockText(at, local.now, locale(), zone());
  const marks = computed(() => cameraMarks(cameraMotion(local.motion, events(), local.now - span(), local.now)));

  /* What was asked, and what became of it */
  const picture = createAnswer<number | "live">();
  const lid = createAnswer<boolean>();
  const line = createAnswer<true>();
  const again = createAnswer<true>();
  const isLost = (): boolean => local.isUnanswered ?? false;
  const isRetrying = (): boolean => isLost() && again.asked() !== undefined;
  const isLoading = (): boolean => !isLost() && (local.isLoading || picture.asked() !== undefined);
  const isCovered = (): boolean => local.cover?.value ?? false;
  const coverAsked = (): boolean | undefined => {
    const asked = local.cover?.asked ?? lid.asked();
    return asked === isCovered() ? undefined : asked;
  };
  const coverState = (): "asked" | "unanswered" | "ok" =>
    coverAsked() !== undefined ? "asked" : local.cover?.isUnanswered || lid.isUnanswered() ? "unanswered" : "ok";
  const isLidDown = (): boolean => isCovered() || coverAsked() === true;
  const coverLabel = (): string => {
    const asked = coverAsked();
    if (asked !== undefined) return words(asked ? "covering" : "uncovering");
    return coverState() === "unanswered" ? words("coverUnanswered") : words(isCovered() ? "uncover" : "cover");
  };
  const flip = (): void => {
    const next = !(coverAsked() ?? isCovered());
    lid.wait(next, local.onCoverChange?.(next));
  };

  const isTalking = signal(false);
  const isShort = signal(false);
  const talkState = (): "failed" | "asked" | "talking" | undefined =>
    isTalking() ? (line.asked() ? "asked" : "talking") : line.isUnanswered() ? "failed" : undefined;
  const talkLabel = (): string => {
    const state = talkState();
    if (state) return words(state === "asked" ? "connecting" : state === "failed" ? "talkFailed" : "talking");
    return words(isShort() ? "keepHolding" : "talk");
  };

  const calm = (): CameraWords => {
    const tag = isLost()
      ? isRetrying()
        ? words("asking")
        : again.isUnanswered()
          ? words("stillUnanswered")
          : words("unanswered")(timeOf(local.answeredAt))
      : words(isLoading() ? "goingLive" : "live");
    return { tag, text: isCovered() ? words("covered")(timeOf(local.coveredAt)) : tag };
  };
  const wordsAt = (at: number, event: CameraEvent | undefined): CameraWords => {
    const tag = momentOf(at);
    return { tag, text: event?.text ? `${tag}. ${event.text}` : tag };
  };

  let tile: CameraTileController | undefined;
  /** What the tile was told last. A change that wakes a cold tile finds it as it was. */
  const facts = () => ({
    now: local.now,
    span: span(),
    events: events(),
    marks: marks(),
    at: local.at,
    isCovered: isCovered(),
    isLidDown: isLidDown(),
    isIdle: isLost(),
    calm: calm().tag,
    calmText: calm().text,
  });
  let shown = untrack(facts);
  const first = shown;
  const attach = (): CameraTileController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (tile ??= attachCameraTile(element, {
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
        level: untrack(() => local.talkLevel) && (() => untrack(() => local.talkLevel?.() ?? 0)),
        words: (at, event) => untrack(() => wordsAt(at, event)),
        rest: () => untrack(calm),
        onSeek: (at) => untrack(() => local.onSeek?.(at)),
        onSeekEnd: (at) => untrack(() => picture.wait(at ?? "live", local.onSeekEnd?.(at))),
        onTalk: (what) =>
          untrack(() => {
            isShort.set(what === "short");
            if (what === "short") return;
            isTalking.set(what === "start");
            if (what === "start") line.wait(true, local.onTalkStart?.());
            else {
              if (line.asked()) line.clear();
              local.onTalkEnd?.();
            }
          }),
      }));
    });
  clientEffect(
    () => {
      const next = facts();
      if (!next.isIdle) untrack(() => again.clear());
      if ((Object.keys(next) as (keyof typeof next)[]).every((key) => next[key] === shown[key])) return;
      const attached = attach();
      shown = next;
      attached?.refresh();
    },
    { when: "interaction" },
  );
  onCleanup(() => tile?.destroy());

  const start = first.at ?? null;
  const share = start === null ? 1 : Math.min(1, Math.max(0, 1 - (first.now - start) / first.span));
  const begin = untrack(() => (start === null ? calm() : wordsAt(start, undefined)));
  /** The lid shrinks with the words it had. */
  let covered = "";
  const coveredText = (): string => (covered = isLidDown() ? (isCovered() ? words("covered")(timeOf(local.coveredAt)) : words("covering")) : covered);

  return (
    <div
      role="group"
      aria-label={local.name}
      {...rest}
      ref={root}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-away={start === null ? undefined : ""}
      data-camera-tile=""
      data-covered={isLidDown() ? (isCovered() ? "true" : "asked") : undefined}
      data-loading={isLoading() ? "true" : undefined}
      data-slot="camera-tile"
      data-unanswered={isLost() ? "true" : undefined}
      onKeyDown={(event) => attach()?.key(event)}
    >
      <div class={SLOTS.view()} data-camera-view="" onPointerDown={(event) => attach()?.press(event)}>
        <div
          class={SLOTS.picture()}
          data-camera-picture=""
          data-slot="camera-tile-picture"
          inert={first.isCovered}
          style={{ visibility: first.isCovered ? "hidden" : undefined }}
        >
          {local.src ? <img alt={local.alt ?? local.name} src={local.src} /> : local.children}
          <span aria-hidden="true" class={SLOTS.frame()} data-camera-frame="" />
        </div>
        <div class={SLOTS.over()} data-camera-cover-hides="" style={{ visibility: first.isCovered ? "hidden" : undefined }}>
          {local.preview ? <img alt="" class={SLOTS.preview()} src={local.preview} /> : null}
          <span aria-hidden="true" class={SLOTS.lost()} />
          <span aria-hidden="true" class={SLOTS.tag()}>
            <i class={SLOTS.dot()} />
            <span data-camera-tag="">{begin.tag}</span>
          </span>
          <span aria-hidden="true" class={SLOTS.caption()} data-camera-caption="" />
          <button type="button" class={SLOTS.live()} onClick={() => attach()?.goLive()}>
            <span>{words("live")}</span>
          </button>
          <button
            type="button"
            aria-disabled={isRetrying() ? "true" : undefined}
            class={SLOTS.retry()}
            data-failed={again.isUnanswered() ? "true" : undefined}
            inert={!isLost()}
            onClick={() => {
              if (!isRetrying()) again.wait(true, local.onRetry?.());
            }}
          >
            {words("retry")}
          </button>
        </div>
        <div
          aria-hidden={isCovered() ? undefined : "true"}
          class={SLOTS.lid()}
          data-camera-lid=""
          style={{ visibility: first.isLidDown ? "visible" : "hidden" }}
        >
          <Icon icon={CameraOff} />
          <TextSwapRoot animation="status">{coveredText()}</TextSwapRoot>
        </div>
      </div>
      <div class={SLOTS.track()} data-camera-track="" onPointerDown={(event) => attach()?.press(event)}>
        <span aria-hidden="true" class={SLOTS.marks()} data-camera-marks="">
          {marks().map(({ height, isMuch }) => (
            <i class={SLOTS.mark()} data-much={isMuch ? "" : undefined} style={{ height: `${height}px` }} />
          ))}
        </span>
        <span aria-hidden="true" class={SLOTS.rail()}>
          <span class={SLOTS.needle()} data-camera-needle="" style={{ transform: cameraNeedlePlace(share) }} />
        </span>
        <span aria-hidden="true" class={SLOTS.ends()}>
          <span>{momentOf(local.now - span())}</span>
          <span>{words("now")}</span>
        </span>
        <input
          type="range"
          aria-label={words("track")}
          aria-valuetext={begin.text}
          class={SLOTS.input()}
          disabled={isLidDown() || isLost()}
          max={untrack(() => Math.max(1, Math.round(span() / (HOUR / 4))))}
          min={0}
          step={1}
          value={untrack(() => Math.round(share * Math.max(1, Math.round(span() / (HOUR / 4)))))}
          onInput={() => attach()?.input()}
        />
      </div>
      {untrack(() => local.onTalkStart || local.cover) ? (
        <div class={SLOTS.row()} data-talking={isTalking() ? "true" : undefined}>
          {untrack(() => local.onTalkStart) ? (
            <button
              type="button"
              class={SLOTS.talk()}
              data-camera-talk=""
              data-state={talkState()}
              disabled={isLost() || isCovered()}
              onContextMenu={(event) => event.preventDefault()}
              onPointerDown={(event) => attach()?.press(event)}
            >
              <span class={SLOTS.icons()}>
                <Icon icon={Mic} />
              </span>
              <TextSwapRoot animation="status">{talkLabel()}</TextSwapRoot>
              <span aria-hidden="true" class={SLOTS.bars()} data-camera-bars="" data-level={untrack(() => local.talkLevel) ? "" : undefined}>
                {BARS.map((i) => (
                  <i class={SLOTS.bar()} style={{ "--camera-tile-index": String(Math.floor(Math.abs(i - 9.5))) }} />
                ))}
              </span>
            </button>
          ) : null}
          {untrack(() => local.cover) ? (
            <button
              type="button"
              aria-busy={coverState() === "asked" ? "true" : undefined}
              aria-pressed={isLidDown()}
              class={SLOTS.cover()}
              data-camera-cover=""
              data-state={coverState() === "ok" ? undefined : coverState()}
              disabled={isLost()}
              onClick={flip}
            >
              <span aria-hidden="true" class={SLOTS.icons()} data-turned={isLidDown() ? "" : undefined}>
                <Icon icon={CameraOff} />
                <Icon icon={Camera} />
              </span>
              <TextSwapRoot animation="status">{coverLabel()}</TextSwapRoot>
            </button>
          ) : null}
        </div>
      ) : null}
      <span class={SLOTS.status()} role="status">
        {isLost()
          ? `${local.name}. ${calm().tag}`
          : coverState() === "unanswered"
            ? words("coverUnanswered")
            : talkState() === "failed"
              ? words("talkFailed")
              : ""}
      </span>
    </div>
  );
};

export { CameraTileRoot };
export type { CameraTileLabels, CameraTileRootProps };

// A camera under a finger: back in time over the picture or the track, a stop at every event, a lid, and a button to talk. Reads its
// parts by attribute:
//   [data-camera-tile]                `data-away` = an earlier moment is seen, `data-held` while a finger is on it
//     [data-camera-view]              the finger goes over this one or over the track
//       [data-camera-picture]         leans in to an event; hidden and inert under the closed lid
//         [data-camera-frame]         stands around the event
//       [data-camera-cover-hides]     anything else that says something about the picture
//       [data-camera-tag]             the time, or what the camera does
//       [data-camera-caption]         what the event was, `data-shown` while it stands there
//       [data-camera-lid]             grows out of the button that closes it
//     [data-camera-track]             from its left edge to its right one, in every language
//       [data-camera-marks] > *       one per slot
//       [data-camera-needle]          as wide as the track, in something that cuts it; what is seen of it stands at its left edge
//       input[type=range]             keys and assistive technology
//     [data-camera-talk]              `data-pressed`, `data-talking`
//       [data-camera-bars] > *        the voice, the newest in the middle
//     [data-camera-cover]             the lid comes from here
import {
  attachDrag,
  attachHold,
  clamp,
  moveFocus,
  reducesMotion,
  setText,
  springValue,
  targetOf,
  tick,
  type Gesture,
  type SpringOptions,
} from "../gestures/index.tsx";
import { stopTextSwap, swapText } from "../text-transition/index.tsx";
import { cameraEventAt, cameraNext, type CameraEvent } from "./track.ts";

export interface CameraWords {
  /** For the corner of the picture: "13:52". */
  tag: string;
  /** For assistive technology. */
  text: string;
}

/** `short`: let go before anything was sent. */
export type CameraTalk = "start" | "stop" | "short";

export interface CameraTileOptions {
  /** Milliseconds since 1970: the right end of the track. */
  readonly now: number;
  /** How far the track goes back, in milliseconds. */
  readonly span: number;
  readonly events: readonly CameraEvent[];
  /** Heights of the marks at rest, in pixels. */
  readonly marks: readonly number[];
  /** The moment the app wants to show, `null` for live. Leave it out and the tile keeps it itself. */
  readonly at?: number | null;
  /** Covered: nothing of the picture is seen or read. */
  readonly isCovered?: boolean;
  /** The lid stands before the picture: it is covered, or was asked to be. */
  readonly isLidDown?: boolean;
  /** There is nothing to look back at, and nobody to talk to. */
  readonly isIdle?: boolean;
  /** Loudness of the voice, 0 to 1. Read while somebody talks. */
  level?: () => number;
  /** Words for an earlier moment. */
  words: (at: number, event: CameraEvent | undefined) => CameraWords;
  /** Words while the picture is live, or there is none. */
  rest: () => CameraWords;
  /** The moment under the finger, on every frame that changes it; `null` when it is live again. */
  onSeek?: (at: number | null) => void;
  /** It came to rest there. */
  onSeekEnd?: (at: number | null) => void;
  onTalk?: (what: CameraTalk) => void;
}

export interface CameraTileController extends Gesture {
  /** `input` of the range input. */
  input(): void;
  /** Keys on the range input and on the button to talk. */
  key(event: KeyboardEvent): void;
  goLive(): void;
  /** Something in the options changed. */
  refresh(): void;
}

/** Pixels. */
const STOP = { drag: 7, release: 16, tap: 18 } as const;
/** So near to the end that live is meant, as a share of the track. */
const LIVE = 0.015;
/** Marks this near to the needle grow by up to this much, in pixels. */
const NEAR = { reach: 22, grow: 5 } as const;
/** The picture leans in by this much. */
const LEAN = 0.45;
/** Wait before a press counts as talking, in ms: a finger that only brushes the button opens no microphone. */
const HOLD = 120;
/** Between two values of the voice, in ms. */
const VOICE = 60;

const controllers = new WeakMap<HTMLElement, CameraTileController>();

export function attachCameraTile(root: HTMLElement, options: CameraTileOptions): CameraTileController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const part = (name: string): HTMLElement | null => root.querySelector<HTMLElement>(`[data-camera-${name}]`);
  const view = part("view")!;
  const picture = part("picture")!;
  const frame = part("frame");
  const track = part("track")!;
  const needle = part("needle")!;
  const tag = part("tag")!;
  const caption = part("caption");
  const lid = part("lid");
  const talk = part("talk");
  const marks = [...(part("marks")?.children ?? [])] as HTMLElement[];
  const input = root.querySelector<HTMLInputElement>("input[type=range]")!;

  let width = 1;
  let from = 0;
  let isHeld = false;
  let isAway = false;
  let isTalking = false;
  let isCovered = options.isCovered ?? false;
  let isLidDown = options.isLidDown ?? isCovered;
  let isIdle = options.isIdle ?? false;
  /** The event the picture stands at, and the one it leans to on the way out. */
  let event: CameraEvent | undefined;
  let last: CameraEvent | undefined;
  /** What the app was told, to know a wish of its own from an echo. */
  let told: number | null = options.at ?? null;
  let now = options.now;
  /** The app moves it. */
  let isLed = false;

  // The place is a share of the track, 1 is now.
  const momentOf = (share: number): number => options.now - (1 - share) * options.span;
  const shareOf = (at: number): number => clamp(1 - (options.now - at) / (options.span || 1), 0, 1);
  const reachOf = (pixels: number): number => (pixels / width) * options.span;
  const canLook = (): boolean => !isIdle && !isLidDown;

  const say = (isCalm: boolean): void => {
    const words = isAway ? options.words(event?.at ?? momentOf(place.get()), event) : options.rest();
    if (isCalm) swapText(tag, words.tag, { animation: "status" });
    else {
      stopTextSwap(tag);
      setText(tag, words.tag);
    }
    if (input.getAttribute("aria-valuetext") !== words.text) input.setAttribute("aria-valuetext", words.text);
  };
  const pull = (share: number): void => {
    for (let i = 0; i < marks.length; i++) {
      const near = isHeld || isAway ? Math.max(0, 1 - Math.abs(((i + 0.5) / marks.length - share) * width) / NEAR.reach) : 0;
      // None and some are laid out differently: all marks have a scale while there is a needle between them.
      const scale = near ? `1 ${(1 + (near * NEAR.grow) / (options.marks[i] ?? 4)).toFixed(3)}` : isAway ? "1" : "";
      if (marks[i]!.style.scale !== scale) marks[i]!.style.scale = scale;
    }
  };
  const place = springValue(isAway ? 0 : 1, {
    precision: 0.002,
    draw(share) {
      needle.style.transform = cameraNeedlePlace(share);
      pull(share);
      if (!isAway) return;
      say(false);
      // On the way to where the app put it there is nothing to tell.
      if (!isLed) tell(isHeld && event ? event.at : momentOf(share));
    },
  });
  const tell = (at: number | null): void => {
    if (told === at) return;
    told = at;
    options.onSeek?.(at);
  };

  const lean = springValue(0, {
    precision: 0.004,
    pose(much) {
      const box = last?.box;
      if (!box) return [];
      const scale = 1 + LEAN * much;
      const [x, y] = [clamp(box.x + box.width / 2, 0, 1), clamp(box.y + box.height / 2, 0, 1)];
      const shift = (share: number): string => `${(-share * (scale - 1) * 100).toFixed(3)}%`;
      const zoom = { transform: `translate(${shift(x)}, ${shift(y)}) scale(${scale.toFixed(4)})` };
      if (!frame) return [[picture, zoom]];
      return [
        [picture, zoom],
        [frame, { opacity: clamp(much * 1.5 - 0.3, 0, 1).toFixed(3), transform: `scale(${(1.35 - 0.35 * much).toFixed(4)})` }],
      ];
    },
  });
  const stand = (next: CameraEvent | undefined): void => {
    if (next === event) return;
    event = next;
    if (next?.box) {
      last = next;
      if (frame) {
        const { x, y, width: wide, height } = next.box;
        Object.assign(frame.style, { left: `${x * 100}%`, top: `${y * 100}%`, width: `${wide * 100}%`, height: `${height * 100}%` });
      }
      lean.to(1, { stiffness: 260, damping: 26 });
    } else lean.to(0, { stiffness: 380, damping: 36 });
    if (next) tick();
    if (!caption) return;
    if (next?.text) setText(caption, next.text);
    caption.toggleAttribute("data-shown", !!next?.text);
  };

  /** Tells the slider where it goes. Never on the way: the next key counts from here. */
  const mark = (share: number): void => {
    input.value = String(Math.round(share * Number(input.max)));
  };
  const leaveNow = (): void => {
    if (isAway) return;
    isAway = true;
    root.toggleAttribute("data-away", true);
  };
  /** @param isOwn somebody did it here; else the app put it there, and knows. */
  const goTo = (share: number, spring: SpringOptions, stop = 0, isOwn = true): void => {
    if (share > 1 - LIVE) return goLive(spring, isOwn);
    const next = cameraEventAt(options.events, momentOf(share), reachOf(stop));
    const target = next ? shareOf(next.at) : share;
    leaveNow();
    isLed = !isOwn;
    stand(next);
    mark(target);
    place.to(target, { ...spring, onRest: () => settle(target, isOwn) });
  };
  /** Exactly the moment of the event, not one that rounding made of it. */
  const settle = (share: number, isOwn: boolean): void => {
    const at = event?.at ?? momentOf(share);
    if (isOwn) tell(at);
    say(false);
    if (isOwn) options.onSeekEnd?.(at);
  };
  const goLive = (spring?: SpringOptions, isOwn = true): void => {
    mark(1);
    stand(undefined);
    const wasAway = isAway;
    isAway = false;
    root.removeAttribute("data-away");
    place.to(1, { stiffness: 120, damping: 22, ...spring });
    if (!wasAway) return;
    if (isOwn) {
      tell(null);
      options.onSeekEnd?.(null);
    }
    say(true);
  };

  const seekOn = (element: HTMLElement): Gesture =>
    attachDrag(element, {
      axis: "x",
      canStart: (press) => canLook() && !targetOf(press)?.closest("button, a, [data-camera-lid]"),
      onStart() {
        width = track.clientWidth || 1;
        from = place.get();
        place.stop();
        isHeld = true;
        isLed = false;
        root.toggleAttribute("data-held", true);
      },
      onMove({ x }) {
        const share = clamp(from + x / width, 0, 1);
        const next = cameraEventAt(options.events, momentOf(share), reachOf(STOP.drag));
        leaveNow();
        stand(next);
        place.set(next ? shareOf(next.at) : share);
      },
      onEnd({ vx, isCancelled }) {
        isHeld = false;
        root.removeAttribute("data-held");
        const velocity = isCancelled ? 0 : vx / width;
        goTo(clamp(place.get() + velocity * 0.14, 0, 1), { velocity, stiffness: 180, damping: 26 }, STOP.release);
      },
      onTap(press) {
        // On the picture a tap is the app's.
        if (element !== track) return;
        const box = track.getBoundingClientRect();
        width = box.width || 1;
        goTo(clamp((press.clientX - box.left) / width, 0, 1), { stiffness: 180, damping: 26 }, STOP.tap);
      },
    });
  const drags = [seekOn(view), seekOn(track)];

  /* The lid */
  let hole = { x: 82, y: 112, radius: 1 };
  const measure = (): void => {
    const box = view.getBoundingClientRect();
    const button = (part("cover") ?? view).getBoundingClientRect();
    const x = button.left + button.width / 2 - box.left;
    const y = Math.max(box.height * 1.12, button.top - box.top);
    hole = {
      x: (x / (box.width || 1)) * 100,
      y: (y / (box.height || 1)) * 100,
      radius: Math.hypot(Math.max(x, box.width - x), y) + 2,
    };
  };
  const hide = (isHidden: boolean): void => {
    for (const element of [picture, ...root.querySelectorAll<HTMLElement>("[data-camera-cover-hides]")]) element.style.visibility = isHidden ? "hidden" : "";
  };
  const shut = springValue(isLidDown ? 1 : 0, {
    precision: 0.004,
    pose: (much) =>
      lid
        ? [
            [
              lid,
              {
                clipPath: much >= 1 ? "none" : `circle(${(Math.max(0, much) * hole.radius).toFixed(1)}px at ${hole.x.toFixed(2)}% ${hole.y.toFixed(2)}%)`,
                visibility: much > 0.002 ? "visible" : "hidden",
              },
            ],
          ]
        : [],
  });
  const cover = (): void => {
    const [covered, down] = [options.isCovered ?? false, options.isLidDown ?? options.isCovered ?? false];
    if (covered === isCovered && down === isLidDown) return;
    // Not read out from this moment on, and not seen once the lid is there.
    picture.inert = covered;
    if (!covered) hide(false);
    if (down !== isLidDown) {
      if (down) for (const drag of drags) drag.cancel();
      measure();
      shut.to(down ? 1 : 0, {
        ...(down ? { stiffness: 190, damping: 28 } : { stiffness: 260, damping: 34 }),
        onRest: () => hide(options.isCovered ?? false),
      });
      if (down) goLive();
    } else if (covered && !shut.isMoving) hide(true);
    isCovered = covered;
    isLidDown = down;
  };

  /* The voice */
  const bars = [...(part("bars")?.children ?? [])] as HTMLElement[];
  let heard: number[] = [];
  let next = 0;
  let listening = 0;
  const listen = (time: number): void => {
    listening = requestAnimationFrame(listen);
    if (time < next) return;
    next = time + VOICE;
    heard = [clamp(options.level!(), 0, 1), ...heard].slice(0, Math.ceil(bars.length / 2));
    bars.forEach((bar, i) => {
      const age = Math.floor(Math.abs(i - (bars.length - 1) / 2));
      bar.style.transform = `scaleY(${(0.12 + 0.88 * (heard[age] ?? 0)).toFixed(3)})`;
    });
  };
  const speak = (isOn: boolean): void => {
    if (isOn === isTalking) return;
    isTalking = isOn;
    talk?.toggleAttribute("data-talking", isOn);
    cancelAnimationFrame(listening);
    if (isOn) {
      // One hears what is there now.
      if (isAway) goLive();
      tick(12);
      heard = [];
      next = 0;
      if (options.level && bars.length && !reducesMotion()) listening = requestAnimationFrame(listen);
    } else for (const bar of bars) bar.style.transform = "";
    options.onTalk?.(isOn ? "start" : "stop");
  };
  const press = (isDown: boolean): void => void talk?.toggleAttribute("data-pressed", isDown);
  const hold = talk
    ? attachHold(talk, {
        delay: HOLD,
        slack: 40,
        canStart: () => !isIdle && !isCovered,
        onPress: () => press(true),
        onHold: () => speak(true),
        onEnd() {
          press(false);
          speak(false);
        },
        onAbandon() {
          press(false);
          options.onTalk?.("short");
        },
      })
    : undefined;
  const hush = (): void => {
    press(false);
    speak(false);
  };
  const onKeyUp = (keys: KeyboardEvent): void => {
    if (keys.key === " " || keys.key === "Enter") hush();
  };
  talk?.addEventListener("keyup", onKeyUp);
  talk?.addEventListener("blur", hush);

  const steps = { stiffness: 320, damping: 36 } as const;
  const self: CameraTileController = {
    press(down) {
      const target = targetOf(down);
      if (target && talk?.contains(target)) hold!.press(down);
      else if (target && track.contains(target)) drags[1]!.press(down);
      else if (target && view.contains(target)) drags[0]!.press(down);
    },
    cancel() {
      for (const drag of drags) drag.cancel();
      hold?.cancel();
    },
    input() {
      if (!canLook()) return mark(place.get());
      width = track.clientWidth || 1;
      const share = input.valueAsNumber / Number(input.max);
      // An event holds a key that comes near, not one that leaves.
      goTo(share, steps, event && cameraEventAt(options.events, momentOf(share), reachOf(4)) === event ? 0 : 4);
    },
    key(keys) {
      if (keys.target === talk) {
        if ((keys.key !== " " && keys.key !== "Enter") || keys.repeat || isIdle || isCovered) return;
        keys.preventDefault();
        press(true);
        speak(true);
        return;
      }
      if (keys.target !== input || !canLook()) return;
      const way = keys.key === "PageUp" ? 1 : keys.key === "PageDown" ? -1 : 0;
      if (way) {
        // From event to event.
        const found = cameraNext(options.events, event?.at ?? momentOf(place.get()), way);
        if (found) goTo(shareOf(found.at), { stiffness: 260, damping: 32 }, STOP.drag);
        else if (way > 0) goLive();
        // The slider may stand at its end already, a few minutes before now: then the browser says nothing.
      } else if (isAway && (keys.key === "Escape" || keys.key === "End")) goLive();
      else return;
      keys.preventDefault();
    },
    goLive() {
      goLive();
      // The button goes away.
      moveFocus(input);
    },
    refresh() {
      const wasIdle = isIdle;
      isIdle = options.isIdle ?? false;
      if (isIdle && !wasIdle) {
        self.cancel();
        hush();
        stand(undefined);
        if (isAway) goLive();
      }
      cover();
      // Time goes on; what is looked at stays the same moment.
      if (now !== options.now && isAway && !isHeld && !place.isMoving) place.set(shareOf(told ?? options.now));
      now = options.now;
      const wish = options.at;
      if (wish !== undefined && wish !== told && !isHeld) {
        width = track.clientWidth || 1;
        told = wish;
        if (wish === null) goLive(undefined, false);
        else goTo(shareOf(wish), steps, 1, false);
      } else if (!isAway) say(true);
      else if (!place.isMoving && !isHeld) say(false);
      pull(place.get());
    },
    destroy() {
      self.cancel();
      for (const drag of drags) drag.destroy();
      hold?.destroy();
      for (const value of [place, lean, shut]) value.stop();
      cancelAnimationFrame(listening);
      stopTextSwap(tag);
      talk?.removeEventListener("keyup", onKeyUp);
      talk?.removeEventListener("blur", hush);
      controllers.delete(root);
    },
  };
  controllers.set(root, self);
  // A page that shows an earlier moment from the start.
  if (options.at != null) {
    const at = options.at;
    leaveNow();
    width = track.clientWidth || 1;
    stand(cameraEventAt(options.events, at, reachOf(1)));
    place.set(shareOf(at));
  }
  return self;
}

/** Where the needle stands, in shares of the track. The server writes the same. */
export const cameraNeedlePlace = (share: number): string => `translate3d(clamp(2px, ${(share * 100).toFixed(3)}%, 100% - 2px), 0, 0)`;

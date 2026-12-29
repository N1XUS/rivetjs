import { reducesMotion } from "../gestures/index.tsx";
import type { StoryParts } from "./parts.ts";
import type { StoryPlace, StoryViewerOptions } from "./types.ts";

/** How long a picture stays when nobody says so, in ms. */
const STAY = 4200;

/** How many frames the app has to draw a picture. A person without pictures has nothing to wait for. */
const LONGEST_WAIT = 120;

/** Why the clock stands: a finger, a person, the page, or something that is not ready. */
type Reason = "held" | "user" | "hidden" | "loading" | "moving" | "typing";

/** What the clock has to know about the viewer, and whom it tells. */
interface ClockOptions extends Pick<StoryViewerOptions, "durationOf"> {
  /** Tells whether the viewer is open and not closing. */
  isOpen(): boolean;
  /** Which picture is on show at this moment. */
  place(): StoryPlace;
  /** Tells whether somebody writes in a field of the frame. */
  isTyping(): boolean;
  /** Called when the time of a picture is over. */
  onTimeUp(): void;
}

/** The time of the picture on show, see `createClock`. */
export type Clock = ReturnType<typeof createClock>;

/** The time of a picture is an animation on its bar. It runs only while there is no reason to stand still. */
export function createClock({ pageOf }: StoryParts, options: ClockOptions) {
  const reasons = new Set<Reason>();
  let bar: Animation | undefined;
  let video: HTMLVideoElement | null = null;
  /** Counts pictures: what an older one still sends is ignored. */
  let turn = 0;

  /** Lets bar and video run, or stops both. */
  const update = (): void => {
    if (options.isOpen() && !reasons.size) {
      bar?.play();
      void video?.play()?.catch(() => {});
    } else {
      bar?.pause();
      video?.pause();
    }
  };

  /** Adds a reason to stand still, or takes it away. */
  const hold = (reason: Reason, isOn: boolean): void => {
    // Before the way out below: the next person may be loading too, on a page of their own.
    if (reason === "loading") pageOf(options.place().story)?.toggleAttribute("data-loading", isOn);
    if (reasons.has(reason) === isOn) return;
    if (isOn) reasons.add(reason);
    else reasons.delete(reason);
    update();
  };

  /** Ends the time of the last picture without telling anybody. */
  const stop = (): void => {
    turn++;
    video?.pause();
    video = null;
    if (!bar) return;
    bar.onfinish = null;
    bar.cancel();
    bar = undefined;
  };

  /**
   * Begins the time of the picture in `place`, which the app has drawn or is about to draw.
   * @param framesLeft How many frames it may still take to be drawn.
   */
  const start = (framesLeft = LONGEST_WAIT): void => {
    stop();
    // A field that left the page with its picture says nothing.
    hold("typing", options.isTyping());
    const mine = turn;
    /** Tells whether this picture is still the one on show. */
    const isCurrent = (): boolean => mine === turn && options.isOpen();
    queueMicrotask(() => {
      if (!isCurrent()) return;
      const page = pageOf(options.place().story);
      const picture = page?.querySelector<HTMLElement>("[data-story-picture][data-current]");
      if (picture) return waitForPicture(picture, () => isCurrent() && fill(page!));
      if (!framesLeft) return;
      requestAnimationFrame(() => {
        if (isCurrent()) start(framesLeft - 1);
      });
    });
  };

  /** Runs once the image or video of the picture can be shown, also when it failed. */
  const waitForPicture = (picture: HTMLElement, run: () => void): void => {
    video = picture.querySelector("video");
    const image = picture.querySelector("img");
    const isVideoWaiting = video !== null && video.readyState < 1;
    const isImageWaiting = !video && image !== null && !image.complete;
    const isWaiting = isVideoWaiting || isImageWaiting;
    hold("loading", isWaiting);
    if (!isWaiting) return run();
    const media = (video ?? image)!;
    media.addEventListener(video ? "loadedmetadata" : "load", run, { once: true });
    media.addEventListener("error", run, { once: true });
  };

  /** Fills the bar of the picture for as long as it stays. */
  const fill = (page: HTMLElement): void => {
    hold("loading", false);
    if (video) video.currentTime = 0;
    // Nothing goes on by itself for someone who asked for less motion.
    if (reducesMotion() || typeof page.animate !== "function") return update();
    // Without a bar the time runs all the same.
    const target = page.querySelector<HTMLElement>("[data-story-bar][data-current]");
    const frames = [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }];
    bar = new Animation(new KeyframeEffect(target, frames, { duration: stay(), fill: "forwards" }));
    bar.pause();
    bar.onfinish = () => options.onTimeUp();
    update();
  };

  /** How long the picture stays: what the app says, the length of the video, or ours. */
  const stay = (): number => {
    const isVideoMeasured = video !== null && Number.isFinite(video.duration);
    return options.durationOf?.(options.place()) ?? (isVideoMeasured ? video!.duration * 1000 : STAY);
  };

  return {
    hold,
    start,
    stop,
    /** Whether the clock stands because a person stopped it. */
    isPaused: (): boolean => reasons.has("user"),
    /** Forgets all reasons to stand still, for a viewer that opens. */
    forgetReasons: (): void => reasons.clear(),
    /** Lets the bar stand where it is, for a viewer that closes. */
    freeze(): void {
      turn++;
      if (bar) bar.onfinish = null;
      update();
    },
  };
}

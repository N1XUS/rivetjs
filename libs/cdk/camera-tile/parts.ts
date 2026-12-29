import { ownPart, ownParts } from "../gestures/index.tsx";

const KIND = "[data-camera-tile]";

/** The elements of a tile. Any of them may be missing, come later or go, so each is `null` until it is drawn. */
export interface CameraParts {
  /** The frame around the picture, which a finger goes over. */
  readonly view: HTMLElement | null;
  /** Holds what the camera sees and leans in to an event. */
  readonly picture: HTMLElement | null;
  /** The line around the event in the picture. */
  readonly frame: HTMLElement | null;
  /** Shows the time, or what the camera does. */
  readonly tag: HTMLElement | null;
  /** Comes up while an event with a text stands there. */
  readonly caption: HTMLElement | null;
  /** Holds the text of the event, inside the caption or as the caption itself. */
  readonly captionText: HTMLElement | null;
  /** Closes over the picture when the camera is covered. */
  readonly lid: HTMLElement | null;
  /** The button that covers, out of which the lid grows. */
  readonly coverButton: HTMLElement | null;
  /** The day from left to right, which a finger goes over. */
  readonly track: HTMLElement | null;
  /** Holds the marks of the track, one per slot. */
  readonly marks: HTMLElement | null;
  /** Stands at the moment that is seen, as wide as the track. */
  readonly needle: HTMLElement | null;
  /** A small picture that goes with the needle. */
  readonly thumbnail: HTMLElement | null;
  /** The range input for keys and assistive technology. */
  readonly slider: HTMLInputElement | null;
  /** The button that is held to talk. */
  readonly talkButton: HTMLElement | null;
  /** Holds the bars that show the voice. */
  readonly bars: HTMLElement | null;
  /** Everything that says something about the picture and is hidden under the lid. */
  readonly coverHides: HTMLElement[];
}

/** Finds the parts of one tile. They are read on every frame, so a known one is kept as long as it is in the page. */
export function createParts(root: HTMLElement): CameraParts {
  const known = new Map<string, HTMLElement>();

  /** Finds one part by the name in its `data-camera-…` attribute. */
  const find = <T extends HTMLElement = HTMLElement>(name: string): T | null => {
    const last = known.get(name);
    if (last?.isConnected) return last as T;
    const next = ownPart<T>(root, KIND, `[data-camera-${name}]`);
    if (next) known.set(name, next);
    else known.delete(name);
    return next;
  };

  const parts: CameraParts = {
    get view() {
      return find("view");
    },
    get picture() {
      return find("picture");
    },
    get frame() {
      return find("frame");
    },
    get tag() {
      return find("tag");
    },
    get caption() {
      return find("caption");
    },
    get captionText() {
      return find("caption-text");
    },
    get lid() {
      return find("lid");
    },
    get coverButton() {
      return find("cover");
    },
    get track() {
      return find("track");
    },
    get marks() {
      return find("marks");
    },
    get needle() {
      return find("needle");
    },
    get thumbnail() {
      return find("thumbnail");
    },
    get slider() {
      return find<HTMLInputElement>("input");
    },
    get talkButton() {
      return find("talk");
    },
    get bars() {
      return find("bars");
    },
    get coverHides() {
      return ownParts(root, KIND, "[data-camera-cover-hides]");
    },
  };
  return parts;
}

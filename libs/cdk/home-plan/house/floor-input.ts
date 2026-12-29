import { attachDrag, clamp, isEditable, resist } from "../../gestures/index.tsx";
import type { Gesture } from "../../gestures/index.tsx";
import { isInOverlay } from "../press-targets.ts";
import type { HouseModel } from "./model.ts";
import type { HouseMotion } from "./motion.ts";
import type { HousePicture } from "./picture.ts";
import type { HomeHouseOptions } from "./types.ts";

/** Pixels from one floor to the next on the rail, when its buttons cannot be measured. */
const PITCH = 44;
/** How many floors up each key goes. */
const KEY_WAYS: Readonly<Record<string, number>> = { PageUp: 1, PageDown: -1 };

/** What the rail and the keys need of the house. */
export interface FloorInputParts {
  /** The options of the app, with its callbacks. */
  readonly options: HomeHouseOptions;
  /** Where the house is on its way to. */
  readonly motion: HouseMotion;
  /** The house that is shown now. */
  house(): HouseModel;
  /** Draws again, because the house has moved. */
  wake(): void;
  /** Reads the options of the app again. */
  update(): void;
}

/** Leaves the view of all floors and the open room, because somebody goes to another floor. */
function leaveView({ motion, options }: FloorInputParts): void {
  if (motion.isWhole()) options.onWhole?.(false);
  if (options.room != null) options.onRoom?.(null);
}

/** Lets a finger pull the button of the floors: the house follows it from floor to floor. */
function pullRail(rail: HTMLElement, parts: FloorInputParts): Gesture {
  const { motion, options, house, wake, update } = parts;
  let from = 0;
  let pitch = PITCH;
  let told = 0;

  /** The number of the highest floor. */
  const last = (): number => house().floors.length - 1;

  /** Tells the app which floor it is now, once for each. */
  const tell = (level: number): void => {
    if (level === told) return;
    told = level;
    options.onFloor?.(house().floors[level]!.id!);
  };

  /** Measures how far two buttons on the rail are from each other. */
  const measurePitch = (): void => {
    const [a, b] = [...rail.querySelectorAll("[data-home-plan-pick]")].map((pick) =>
      pick.getBoundingClientRect(),
    );
    pitch = (a && b && Math.abs(a.y - b.y)) || pitch;
  };

  return attachDrag(rail, {
    axis: "y",
    threshold: 4,
    canStart: () => last() > 0,
    onStart() {
      measurePitch();
      motion.isPulled = true;
      motion.floor.stop();
      told = motion.level;
      from = motion.floor.get();
      rail.dataset.dragging = "";
      leaveView(parts);
      wake();
    },
    onMove({ y }) {
      const to = from - y / pitch;
      const end = clamp(to, 0, last());
      motion.floor.set(end + resist(to - end, 0.16));
      tell(Math.round(end));
      wake();
    },
    onEnd({ vy, isCancelled }) {
      delete rail.dataset.dragging;
      motion.isPulled = false;
      const velocity = isCancelled ? 0 : clamp(-vy / pitch, -9, 9);
      motion.goTo(clamp(Math.round(motion.floor.get() + velocity * 0.12), 0, last()), velocity);
      tell(motion.level);
      wake();
      // An app that keeps its own floor is followed.
      setTimeout(update);
    },
  });
}

/** The button of the floors, which shows where the house is and can be pulled. */
interface Rail {
  /** Finds the button again. The app may have put another one in its place. */
  collect(): void;
  /** Writes which floor is looked at and how far the floors are apart, as `--floor` and `--apart`. */
  place(picture: Pick<HousePicture, "floor" | "apart">): void;
  /** Lets go of the button. */
  destroy(): void;
}

/** Creates what belongs to the button of the floors. There may be none. */
export function createRail(root: HTMLElement, parts: FloorInputParts): Rail {
  let rail: HTMLElement | undefined;
  let pull: Gesture | undefined;
  const own: Rail = {
    collect() {
      const next = root.querySelector<HTMLElement>("[data-home-plan-rail]") ?? undefined;
      if (next === rail) return;
      pull?.destroy();
      rail = next;
      pull = rail && pullRail(rail, parts);
    },
    place({ floor, apart }) {
      rail?.style.setProperty("--floor", floor.toFixed(4));
      rail?.style.setProperty("--apart", apart.toFixed(4));
    },
    destroy: () => pull?.destroy(),
  };
  return own;
}

/** Lets Page Up and Page Down go from floor to floor. Returns how to stop that. */
export function attachFloorKeys(root: HTMLElement, parts: FloorInputParts): () => void {
  /** Asks the app for the next floor in the direction of the key. */
  const onKey = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (isInOverlay(event.target) || isEditable(event.target)) return;
    const { floors } = parts.house();
    const way = KEY_WAYS[event.key];
    if (!way || floors.length < 2) return;
    event.preventDefault();
    const next = clamp(parts.motion.level + way, 0, floors.length - 1);
    leaveView(parts);
    parts.options.onFloor?.(floors[next]!.id!);
  };
  root.addEventListener("keydown", onKey);
  return () => root.removeEventListener("keydown", onKey);
}

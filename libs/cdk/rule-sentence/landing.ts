import { clamp } from "../gestures/index.tsx";
import { mix, move, type Flights } from "./flights.ts";
import { partIn } from "./parts.ts";
import type { Chosen } from "./snapshot.ts";

/** The spring an option flies into the sentence with. */
const LAND = { stiffness: 260, damping: 28 };

/** Where a chosen option comes from and where it goes. */
interface Landing {
  /** The slot the option becomes. */
  slot: HTMLElement;
  /** Where the slot is on the screen. */
  box: DOMRect;
  /** Where the words in the slot are, if it has any. */
  words: DOMRect | undefined;
  /** The option as it was when it was chosen. */
  from: Chosen;
  /** How far the page itself has moved since, in pixels. */
  shift: number;
}

/** Lets the surface of the option become the one of the slot. */
const landPlate = (plate: HTMLElement, { box, from, shift }: Landing, flights: Flights): void => {
  const [x, y] = [from.box.left - box.left, from.box.top + shift - box.top];
  const [wide, high] = [from.box.width / (box.width || 1), from.box.height / (box.height || 1)];
  /** The surface at a share of the way: moved back and stretched to the option. */
  const pose = (share: number): Keyframe => {
    const scale = `scale(${mix(wide, 1, share).toFixed(4)}, ${mix(high, 1, share).toFixed(4)})`;
    return { transformOrigin: "0 0", transform: `${move(x * (1 - share), y * (1 - share))} ${scale}` };
  };
  flights.play(plate, pose, LAND);
};

/** How much larger the words of the option were. When the two may break into lines in another way, only the place moves. */
const scaleOf = (from: DOMRect, to: DOMRect): number => {
  const isSameLines = Math.abs(from.height / (to.height || 1) - 1) < 0.5;
  return clamp(isSameLines ? from.width / (to.width || 1) : 1, 0.5, 2);
};

/** The option itself flies into the sentence: its surface becomes the one of the slot, its words those in it. */
export function land(landing: Landing, flights: Flights): void {
  const { from, shift, slot, words } = landing;
  const plate = partIn(slot, "plate");
  const value = partIn(slot, "value");
  slot.style.zIndex = "1";
  if (plate) landPlate(plate, landing, flights);
  if (!value || !words) return;
  const size = scaleOf(from.words, words);
  const [x, y] = [from.words.left - words.left, from.words.top + shift - words.top];
  /** The words at a share of the way. */
  const pose = (share: number): Keyframe => ({
    transformOrigin: "0 0",
    transform: `${move(x * (1 - share), y * (1 - share))} scale(${mix(size, 1, share).toFixed(4)})`,
  });
  const flight = flights.play(value, pose, LAND);
  /** Puts the slot back between the other words. */
  const rest = (): void => {
    slot.style.zIndex = "";
  };
  void flight.finished.then(rest, rest);
}

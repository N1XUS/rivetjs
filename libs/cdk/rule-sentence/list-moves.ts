import { clamp } from "../gestures/index.tsx";
import { mix, move, type Flights } from "./flights.ts";
import type { RuleParts } from "./parts.ts";
import type { After, Before } from "./snapshot.ts";

/** Where a slot is seen now, for what goes back into it or comes out of it. */
const boxOf = (parts: RuleParts, id: string | null): DOMRect | undefined =>
  id === null ? undefined : parts.slot(id)?.getBoundingClientRect();

/** The options of a list that has closed go back into its slot. The one that flies into the sentence is not among them. */
export function closeList(parts: RuleParts, before: Before, hasLanded: boolean, flights: Flights): void {
  const slot = boxOf(parts, before.openSlot);
  const flown = hasLanded ? before.chosen?.box : undefined;
  const gone = before.list.filter(
    ({ box }) => box.width > 0 && !(flown && flown.left === box.left && flown.top === box.top),
  );
  gone.forEach(({ box, ghost }, i) => {
    const [x, y] = slot ? [(slot.left - box.left) * 0.35, (slot.top - box.top) * 0.35] : [0, 0];
    flights.leave(ghost, {
      to: { transform: `${move(x, y)} scale(.86)` },
      duration: 130,
      delay: (gone.length - 1 - i) * 10,
    });
  });
}

/** The options of a list that has opened come out of its slot, one after another. */
export function openList(parts: RuleParts, after: After, flights: Flights): void {
  const slot = boxOf(parts, after.openSlot);
  after.list.forEach(([piece, box], i) => {
    const x = slot ? clamp(slot.left + slot.width / 2 - box.left - box.width / 2, -120, 120) : 0;
    const y = slot ? clamp(slot.top - box.top, -90, 0) : 0;
    /** The option at a share of its way out of the slot. */
    const pose = (share: number): Keyframe => ({
      opacity: clamp(share * 1.6, 0, 1),
      transform: `${move(x * (1 - share), y * (1 - share))} scale(${mix(0.7, 1, share).toFixed(4)})`,
    });
    flights.play(piece, pose, { stiffness: 300, damping: 28, delay: i * 22 });
  });
}

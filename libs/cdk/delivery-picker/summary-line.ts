import { reducesMotion, springValue } from "../gestures/index.tsx";
import type { DeliveryParts } from "./parts.ts";
import type { DeliveryTexts } from "./texts.ts";

/** The sentence at the end may take one line more or less: what is around it goes along. */
export function createSummaryLine(parts: DeliveryParts, texts: DeliveryTexts) {
  let line: HTMLElement | null = null;
  const room = springValue(0, {
    precision: 0.3,
    pose: (space) => (line ? [[line, { marginBottom: `${space.toFixed(2)}px` }]] : []),
  });
  /** Hands the room below the sentence back to CSS. */
  const clearStyles = (): void => void parts.get("summary")?.style.removeProperty("margin-bottom");

  return {
    /** Writes another sentence and moves on from the height the old one had. */
    write(text: string): void {
      line = parts.get("summary");
      if (!line || texts.isShown(line, text)) return;
      const before = line.offsetHeight + room.get();
      const velocity = room.velocity();
      texts.write(line, text, { wait: 0 });
      const missing = before - line.offsetHeight;
      if (reducesMotion() || (Math.abs(missing) < 0.5 && !room.isMoving)) return;
      room.set(missing);
      room.to(0, { velocity, stiffness: 320, damping: 32, onRest: clearStyles });
    },

    /** Stops the motion and removes the styles it wrote. */
    destroy(): void {
      room.stop();
      clearStyles();
    },
  };
}

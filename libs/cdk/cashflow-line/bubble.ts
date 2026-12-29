import type { CashflowParts } from "./parts.ts";
import type { CashflowLineOptions, CashflowReading } from "./types.ts";

/** What the bubble says, and where its bottom edge stands. */
interface BubbleContent {
  /** How far along the field, from 0 to 1. */
  x: number;
  /** Pixels from the top of the field to the bottom edge. */
  y: number;
  /** The upper and larger line of words. */
  title: string;
  /** The lower and smaller line of words. */
  text: string;
}

/** The words above the day somebody reads, or above the bill in the hand. */
export interface Bubble {
  /** Tells the app which day is read, once per day and bill. */
  tell(reading: CashflowReading | null): void;
  /** Shows the bubble with these words at this place. */
  show(content: BubbleContent): void;
  /** Takes the bubble away and tells the app that nobody reads. */
  hide(): void;
}

/** Creates the bubble. Its parts are looked up each time: an app may draw them later or leave them out. */
export function createBubble(parts: CashflowParts, options: CashflowLineOptions): Bubble {
  let told: CashflowReading | null = null;
  const bubble: Bubble = {
    tell(reading) {
      if (told?.day === reading?.day && told?.id === reading?.id) return;
      told = reading;
      options.onRead?.(reading);
    },
    show({ x, y, title, text }) {
      const tip = parts.find("tip");
      if (!tip) return;
      const [titleElement, textElement] = [parts.find("tip-title"), parts.find("tip-text")];
      if (titleElement) titleElement.textContent = title;
      if (textElement) textElement.textContent = text;
      // CSS keeps it inside the field. Nothing is measured, so it can be of any size.
      const edge = "var(--cashflow-line-edge, 0px)";
      const left = `clamp(-1 * ${edge}, ${(x * 100).toFixed(3)}cqi - 50%, 100cqi - 100% + ${edge})`;
      tip.style.transform = `translate(${left}, max(0px, ${y.toFixed(1)}px - 100%))`;
      tip.setAttribute("data-shown", "");
    },
    hide() {
      parts.find("tip")?.removeAttribute("data-shown");
      bubble.tell(null);
    },
  };
  return bubble;
}

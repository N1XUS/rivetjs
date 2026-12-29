import { createDays } from "./days.ts";
import { readFirstView } from "./first-view.ts";
import { createMarks } from "./marks.ts";
import { createOptionRows } from "./option-rows.ts";
import { createOptionSize } from "./option-size.ts";
import { pieceOf, radioOf } from "./parts.ts";
import type { DeliveryParts } from "./parts.ts";
import { createStatus } from "./status.ts";
import { createSummaryLine } from "./summary-line.ts";
import { createTexts, isSameText } from "./texts.ts";
import { createTurns } from "./turns.ts";
import type { DeliveryPickerOptions, DeliveryValue } from "./types.ts";
import { deliveryView } from "./view.ts";
import type { DeliveryView } from "./view.ts";

/** From one option to the next. */
const NEXT = 30;
/** The price follows the words. */
const COST = 65;
/** The status waits this long before it says how far the goal is. */
const GOAL_SPOKEN = 100;

/** When the pieces of a view change, in ms. */
export interface Pace {
  /** How long the column of a day waits, by the place of the day. */
  columnWait: (index: number) => number;
  /** How long the words of the first option wait. */
  wordWait: number;
}

/** One way to write a view into the page. */
interface Writing extends Pace {
  /** Whether a finger slides right now: then the price follows at once. */
  isHeld?: boolean;
  /** Tells the app about a choice it does not know yet, before the options are written. */
  tell?: () => void;
}

/** Everything a picker shows. Knows the view on the page and writes what the next one changes. */
export function createPage(
  root: HTMLElement,
  parts: DeliveryParts,
  options: DeliveryPickerOptions,
  value: DeliveryValue | null,
) {
  const turns = createTurns();
  const texts = createTexts(options, turns);
  const status = createStatus(parts);
  const days = createDays({ options, parts, texts, turns });
  const optionSize = createOptionSize(parts);
  const optionRows = createOptionRows(parts, texts, optionSize);
  const summaryLine = createSummaryLine(parts, texts);
  let shown = readFirstView(root, parts, deliveryView(options, value, options.words));
  const marks = createMarks(root, parts, shown);

  /** Sets the radio buttons of the options, and which of them are taken. */
  const writeOptionFields = (now: DeliveryView, wait: number): void => {
    parts.all("option").forEach((label, i) => {
      const option = now.options[i];
      const radio = radioOf(label);
      radio.disabled = !option || option.isFull || Boolean(options.isDisabled);
      radio.checked = Boolean(option?.isChosen);
      if (!option) return;
      radio.value = option.id;
      if (label.hasAttribute("data-full") === option.isFull && !turns.isWaiting(label)) return;
      turns.run(label, wait + i * NEXT, () => label.toggleAttribute("data-full", option.isFull));
    });
  };

  /** Fills the bar and says how much is missing. */
  const writeGoal = (now: DeliveryView, before: DeliveryView): void => {
    const goal = parts.get("goal");
    if (!goal || isSameText(before.goal, now.goal)) return;
    texts.write(pieceOf(goal, "goal-text"), now.goal, { wait: 0 });
    pieceOf(goal, "goal-bar")?.style.setProperty("--share", String(now.goalShare));
    status.speak(() => shown.goal, GOAL_SPOKEN);
  };

  /** Writes the price of the choice, after the words or together with the first column. */
  const writeCost = (now: DeliveryView, before: DeliveryView, { columnWait, isHeld }: Writing): void => {
    const usual = before.isFree === now.isFree ? COST : columnWait(0);
    texts.write(parts.get("cost"), now.cost, { wait: isHeld ? 0 : usual, amount: now.price });
  };

  return {
    /** The view that stands on the page, or is on its way there. */
    get shown(): DeliveryView {
      return shown;
    },
    speak: status.speak,

    /** Shows a choice: what differs from the view before changes, the rest stays untouched. */
    write(choice: DeliveryValue | null, writing: Writing): void {
      const before = shown;
      const now = deliveryView(options, choice, options.words);
      const { columnWait, wordWait, tell = nothing } = writing;
      shown = now;

      days.write(now, before, columnWait);
      writeOptionFields(now, wordWait);
      optionRows.show({ options: now.options, wait: wordWait, tell });
      writeGoal(now, before);
      if (before.isFree !== now.isFree)
        turns.run(root, columnWait(0), () => root.toggleAttribute("data-free", now.isFree));
      root.toggleAttribute("data-even", now.isEven);
      summaryLine.write(now.summary);
      writeCost(now, before, writing);
      const field = parts.get<HTMLInputElement>("value");
      if (field) field.value = choice?.way ?? "";
      marks.move(before, now);
    },

    /** Stops everything that moves or waits. */
    destroy(): void {
      marks.destroy();
      turns.destroy();
      status.destroy();
      summaryLine.destroy();
      optionRows.destroy();
      optionSize.destroy();
    },
  };
}

/** Does nothing, for a view the app knows already. */
const nothing = (): void => {};

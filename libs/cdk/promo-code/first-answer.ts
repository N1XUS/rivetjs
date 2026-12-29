import { isSameText } from "./amounts.ts";
import { discountText } from "./discount-row.ts";
import type { PromoParts } from "./parts.ts";
import type { PromoAnswer, PromoCodeOptions } from "./types.ts";

/** A code together with the answer that stands on the page for it. */
export interface ShownAnswer {
  /** The code the answer is about, empty without an answer. */
  code: string;
  /** What is known about the code, `null` when nobody asked. */
  answer: PromoAnswer | null;
}

/**
 * Reads what the server drew. The app may have changed its mind before this script came, so the page counts: an answer that is not
 * on it is replaced by one that `show` will see as different.
 */
export function readFirstAnswer(
  root: HTMLElement,
  parts: PromoParts,
  options: PromoCodeOptions,
): ShownAnswer {
  const hasAnswer = root.dataset.state === "accepted" || !!root.dataset.note;
  if (!hasAnswer) return { code: "", answer: null };
  const code = parts.input?.value ?? "";
  const answer = options.answer ?? null;
  const isCurrent = isOnPage(root, parts, options, { code, answer });
  return { code, answer: isCurrent ? answer : { status: "waiting", reason: "" } };
}

/** Tells whether the page shows exactly this answer. */
function isOnPage(
  root: HTMLElement,
  parts: PromoParts,
  options: PromoCodeOptions,
  { code, answer }: ShownAnswer,
): boolean {
  if (!answer) return false;
  const { note, state } = root.dataset;
  if (answer.status !== "accepted") return note === answer.status && showsText(parts.note, answer.reason);
  const amount = discountText(answer, options);
  return (
    state === "accepted" &&
    showsText(parts.discountName, answer.label ?? code) &&
    showsText(parts.discountAmount, amount)
  );
}

/** Tells whether a part shows this text. A part that is missing cannot show anything else. */
const showsText = (part: HTMLElement | null, text: string): boolean =>
  !part || isSameText(part.textContent, text);

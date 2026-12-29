import { closeTooltip, openTooltip } from "@rivetjs/cdk/state/tooltip";
import type { TooltipTriggerState } from "@rivetjs/cdk/state/tooltip";
import { untrack } from "@rivetjs/reactivity";

/**
 * A finger cannot rest on something: its first tap shows the card, the next one on the same pill is the press itself. A tap
 * anywhere else puts the card away.
 */
export const tapSource = (event: MouseEvent, card: TooltipTriggerState): void => {
  if (untrack(card.isOpen)) return closeTooltip(card, true);
  event.preventDefault();
  openTooltip(card, true);
  closeOnTapElsewhere(event.currentTarget as Element, card);
};

/** Waits for the next press outside of pill and card, and closes the card with it. */
const closeOnTapElsewhere = (pill: Element, card: TooltipTriggerState): void => {
  const page = pill.ownerDocument;
  /** Looks where a press landed. The first one elsewhere ends the waiting. */
  const onPress = (event: Event): void => {
    const target = event.target as Element | null;
    const isHere = pill.contains(target) || target?.closest?.("[data-slot=chat-source-preview]");
    if (isHere) return;
    page.removeEventListener("pointerdown", onPress, true);
    closeTooltip(card, true);
  };
  page.addEventListener("pointerdown", onPress, true);
};

import { holderOf, moveFocus } from "../gestures/index.tsx";

/** What can be used in a control of the app. */
const CONTROLS = "[data-rule-option], input, select, textarea, button, a[href], [tabindex]";

/** Puts the focus into what was opened: on the chosen option, the first one, or the first control. Nothing to do for a mouse that is elsewhere. */
export function focusRuleOptions(root: HTMLElement): void {
  const list = root.querySelector<HTMLElement>("[data-rule-options]");
  const target =
    list?.querySelector<HTMLElement>("[aria-selected=true]") ?? list?.querySelector<HTMLElement>(CONTROLS);
  if (target && holderOf(root.ownerDocument) !== target) moveFocus(target);
}

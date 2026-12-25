// The panel of a field that is typed part by part (date, time): it comes out of the field, and what is picked in it changes the parts of the
// field with motion. The motion of the parts is loaded when the panel opens for the first time.
import { attachPanelMotion } from "@rivetjs/cdk/panel-motion";
import type { PanelMotion } from "@rivetjs/cdk/panel-motion";

import { moveValue } from "./value-motion.ts";

const moving = new WeakSet<Element>();

/** `motion` of the panel. A part that is not in the page any more takes its motion with it. */
export const openFromField: PanelMotion = (panel, source) => {
  for (const part of source.trigger()?.querySelectorAll<HTMLElement>("[role=spinbutton]") ?? []) {
    if (moving.has(part)) continue;
    moving.add(part);
    moveValue(part);
  }
  return attachPanelMotion(panel, source);
};

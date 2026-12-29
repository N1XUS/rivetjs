import { setText } from "../gestures/index.tsx";
import { swapText } from "../text-transition/index.tsx";
import type { EnergyFlows } from "./flows.ts";
import type { EnergyLayout } from "./layout.ts";
import type { EnergyParts } from "./parts.ts";
import { energyRibbons } from "./ribbons.ts";
import type { EnergyWords } from "./types.ts";

/** Writes an attribute, unless it says that already. */
const set = (element: Element, name: string, value: string): void => {
  if (element.getAttribute(name) !== value) element.setAttribute(name, value);
};

/** Draws every stream as wide as the power in it. */
export function paintStreams({ streams }: EnergyParts, flows: EnergyFlows, layout: EnergyLayout): void {
  const ribbons = energyRibbons(flows, layout);
  for (const { name, line, dots } of streams) {
    if (!line || !dots) continue;
    const ribbon = ribbons[name];
    // A width of zero still draws the round ends.
    for (const path of [line, dots]) path.style.visibility = ribbon.width ? "visible" : "hidden";
    set(line, "stroke-width", String(ribbon.width));
    set(dots, "stroke-width", String(ribbon.dots));
    if (!ribbon.width) continue;
    set(line, "d", ribbon.path);
    set(dots, "d", ribbon.path);
  }
}

/** Writes the words of a moment, only into the elements that are named for them. */
export function paintWords({ input, places, store, text, time }: EnergyParts, words: EnergyWords): void {
  for (const { element, name, value } of places) {
    if (value) setText(value, words.values[name] ?? "");
    element.toggleAttribute("data-idle", words.idle.has(name));
  }
  if (words.store && store) setText(store, words.store);
  if (time) setText(time, words.time);
  if (text && text.getAttribute("data-text") !== words.text) {
    text.setAttribute("data-text", words.text);
    swapText(text, words.text, { animation: "status" });
  }
  input?.setAttribute("aria-valuetext", `${words.time}. ${words.text}`);
}

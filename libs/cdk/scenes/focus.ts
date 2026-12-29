import { moveFocus } from "../gestures/index.tsx";
import { isNamed, partOf } from "./parts.ts";
import type { SceneParts } from "./parts.ts";

/** Selector of everything the keyboard can reach. */
const FOCUSABLE = "button:not(:disabled), a[href], input:not(:disabled), [tabindex]:not([tabindex='-1'])";

/** The element itself, or the first thing in it that the keyboard can reach. */
const firstIn = (element: HTMLElement): HTMLElement | null =>
  element.matches(FOCUSABLE) ? element : element.querySelector<HTMLElement>(FOCUSABLE);

/** The scene of this name that takes the place of `old`: the one in the same part, or any. */
function nextOf(old: HTMLElement, scenes: HTMLElement[], name: string): HTMLElement | undefined {
  const named = scenes.filter((each) => isNamed(each, name));
  return named.find((each) => partOf(each) === partOf(old)) ?? named[0];
}

/** The focus was on something that is going: its counterpart in the scene `name` gets it. */
export function refocus({ root, scenes }: SceneParts, active: Element | null, name: string): void {
  const old = active?.closest<HTMLElement>("[data-scene-name]");
  if (!old || !root.contains(old) || isNamed(old, name)) return;
  const next = nextOf(old, scenes(), name);
  if (!next) return;
  const item = active!.closest<HTMLElement>("[data-scene-item]")?.dataset.sceneItem;
  const twin = item ? next.querySelector<HTMLElement>(`[data-scene-item="${CSS.escape(item)}"]`) : null;
  const target =
    (twin && firstIn(twin)) ?? next.querySelector<HTMLElement>("[data-scene-press]") ?? firstIn(next);
  // Nothing to press in there: the scene itself holds the place of the keyboard.
  if (!target) next.tabIndex = -1;
  moveFocus(target ?? next);
}

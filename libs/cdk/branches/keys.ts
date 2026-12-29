import { targetOf } from "../gestures/index.tsx";
import type { Merging } from "./merging.ts";
import { branchAt } from "./scene.ts";
import { pressOf } from "./tab-stop.ts";

/** Answers a key in the list: a choice that is open comes first, then M on a name, then the way between rows. */
export function handleKey(event: KeyboardEvent, list: HTMLElement, merging: Merging): void {
  if (merging.picked) return chooseByKey(event, merging);
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const target = targetOf(event as unknown as MouseEvent);
  const name = branchAt(target);
  if (name !== undefined && event.key.toLowerCase() === "m") {
    event.preventDefault();
    return merging.start(name);
  }
  if (!target?.hasAttribute("data-branches-press")) return;
  const button = pressOf(rowByKey(event.key, target.closest("[data-branches-row]")!, list));
  if (!button) return;
  event.preventDefault();
  button.focus();
}

/** Goes to another goal, takes it or gives up. Other keys stay with the page. */
function chooseByKey(event: KeyboardEvent, merging: Merging): void {
  switch (event.key) {
    case "ArrowDown":
    case "ArrowRight":
      merging.move(1);
      break;
    case "ArrowUp":
    case "ArrowLeft":
      merging.move(-1);
      break;
    case "Enter":
    case " ":
      merging.choose(merging.picked!.into);
      break;
    case "Escape":
      merging.stop();
      break;
    default:
      return;
  }
  event.preventDefault();
  event.stopPropagation();
}

/** Finds the row that a key leads to. */
function rowByKey(key: string, row: Element, list: HTMLElement): Element | null {
  switch (key) {
    case "ArrowDown":
      return row.nextElementSibling;
    case "ArrowUp":
      return row.previousElementSibling;
    case "Home":
      return list.firstElementChild;
    case "End":
      return list.lastElementChild;
    default:
      return null;
  }
}

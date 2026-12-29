import type { PromptTokenAnchor } from "./types.ts";

/** The box that the suggestions are placed in. */
const CONTAINER = "[data-slot=prompt-input-shell],[data-slot=prompt-input]";

/** Finds the picture of the text behind a token field. It wraps exactly like the field. */
export const mirrorOf = (field: HTMLElement | null): Element | null | undefined =>
  field?.parentElement?.querySelector("[data-slot=prompt-input-token-mirror]");

/** A character in the picture of the text. */
interface CharacterPlace {
  /** The text that it stands in. */
  node: Node;
  /** Its place in that text. */
  offset: number;
}

/** Finds the character at `position` of the whole text, or nothing at the end of it. */
function characterAt(mirror: Element, position: number): CharacterPlace | undefined {
  let start = 0;
  for (const part of mirror.querySelectorAll("[data-segment]")) {
    const end = start + (part.textContent?.length ?? 0);
    if (position < end && part.firstChild) return { node: part.firstChild, offset: position - start };
    start = end;
  }
  return undefined;
}

/** Measures the character at `position` of the whole text. At the end of it a mark stands in for one. */
function measureCharacter(mirror: Element, position: number): DOMRect | null {
  const place = characterAt(mirror, position);
  if (!place) {
    const end = mirror.querySelector("[data-slot=prompt-input-token-end]");
    return end ? end.getBoundingClientRect() : null;
  }
  try {
    const range = mirror.ownerDocument.createRange();
    range.setStart(place.node, place.offset);
    range.setEnd(place.node, place.offset + 1);
    return range.getClientRects()[0] ?? range.getBoundingClientRect();
  } catch {
    return null;
  }
}

/** Measures where the suggestions go: at the character at `position`, seen from the box around the list. */
export function measureAnchor(
  field: HTMLTextAreaElement,
  list: HTMLElement,
  position: number,
): PromptTokenAnchor | undefined {
  const mirror = mirrorOf(field);
  const container = list.parentElement?.closest(CONTAINER) ?? list.parentElement;
  const rect = mirror ? measureCharacter(mirror, position) : null;
  if (!rect || !container) return undefined;
  const box = container.getBoundingClientRect();
  return {
    x: Math.round(rect.left - box.left),
    top: Math.round(rect.top - box.top),
    bottom: Math.round(rect.bottom - box.top),
  };
}

import { untrack } from "@rivetjs/reactivity";

/** A style as an object, the way our parts write it. */
type StyleObject = Record<string, string | number | undefined>;

/**
 * The style of an app together with what the controller writes into the same element. When it is written again, because the app
 * changed its own part, `driven` gets the element and keeps what stands there by now.
 */
export function createDrivenStyle(
  element: () => HTMLElement | null | undefined,
  styleOfApp: () => unknown,
  driven: (drawn: HTMLElement | undefined) => StyleObject,
): () => StyleObject {
  let isDrawn = false;
  return () => {
    const drawn = isDrawn ? (untrack(element) ?? undefined) : undefined;
    isDrawn = true;
    const ofApp = styleOfApp();
    return { ...(typeof ofApp === "object" ? (ofApp as StyleObject) : undefined), ...driven(drawn) };
  };
}

/** Hides a part that belongs under the lid, or the lid itself. The controller shows it again. */
export const createHiddenStyle = (
  element: () => HTMLElement | null | undefined,
  styleOfApp: () => unknown,
  first: "visible" | "hidden" | undefined,
): (() => StyleObject) =>
  createDrivenStyle(element, styleOfApp, (drawn) => ({
    visibility: drawn ? drawn.style.visibility || undefined : first,
  }));

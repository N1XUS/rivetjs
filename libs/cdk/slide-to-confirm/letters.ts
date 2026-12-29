/** Joined scripts and right-to-left runs would fall apart as single letters. */
const JOINED = /[\u0590-\u08ff\u0900-\u0dff\u1800-\u18af\ufb1d-\ufdff\ufe70-\ufeff]/;

const LAYER_STYLE =
  "position:absolute;inset:0;display:flex;align-items:center;justify-content:center;white-space:pre";

/** One letter of the label, or one word of a joined script. */
export interface Letter {
  /** The element that moves and fades. */
  readonly element: HTMLElement;
  /** Its middle at rest, in pixels from the side where the thumb starts. */
  middle: number;
}

/** The letters that lie over the label while the thumb moves. */
export interface Letters {
  /** All letters in order. Empty at rest, and for a label without plain words. */
  readonly all: readonly Letter[];
  /** Lays the letters over the text, or takes them away when there is no text. */
  lay(label: HTMLElement | null, text: HTMLElement | null): void;
  /** Takes the letters away and shows the text again. */
  remove(text: HTMLElement | null): void;
}

/** Cuts a text into what the eye reads as letters. */
function splitText(text: string): string[] {
  if (JOINED.test(text)) return text.split(/(?<=\s)/);
  if (typeof Intl.Segmenter !== "function") return [...text];
  const segments = new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text);
  return Array.from(segments, ({ segment }) => segment);
}

/** Creates the letters. They look like the text below, which is only hidden, so that it can still change. */
export function createLetters(document: Document): Letters {
  let all: Letter[] = [];
  let shownText: string | undefined;
  let layer: HTMLElement | undefined;

  /** Creates the element of one letter in the layer. */
  const addLetter = (letter: string): Letter => {
    const element = document.createElement("span");
    element.style.display = "inline-block";
    element.textContent = letter;
    layer!.append(element);
    return { element, middle: 0 };
  };

  const letters: Letters = {
    get all() {
      return all;
    },
    lay(label, text) {
      if (!label || !text) return letters.remove(text);
      const now = text.textContent ?? "";
      text.style.visibility = "hidden";
      if (layer && now === shownText) return;
      shownText = now;
      layer?.remove();
      layer = document.createElement("span");
      layer.setAttribute("aria-hidden", "true");
      layer.setAttribute("data-slide-letters", "");
      layer.style.cssText = LAYER_STYLE;
      all = splitText(now).map(addLetter);
      label.append(layer);
    },
    remove(text) {
      layer?.remove();
      layer = undefined;
      all = [];
      if (text) text.style.visibility = "";
    },
  };
  return letters;
}

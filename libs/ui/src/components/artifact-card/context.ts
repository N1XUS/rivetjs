import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

/** The words that screen readers say for the two buttons, for another language or another tone. */
export interface ArtifactCardLabels {
  /** Names the button that opens the page, made from the title. @default "Open Moving plan" */
  open: (title: string) => string;
  /** Names the button that closes the page. @default "Close" */
  close: string;
}

/** Our English words, for those that the app does not replace. */
export const LABELS: ArtifactCardLabels = { open: (title) => `Open ${title}`, close: "Close" };

/**
 * What a function child and `useArtifactCard()` get: whether the page is open, and what opens and closes it.
 */
export interface ArtifactCardState {
  /** Whether the page is open, or on its way there. */
  isOpen: () => boolean;
  /** Opens the page, as a press on the card does. */
  open: () => void;
  /** Lets the page go back into its card, as Escape does. */
  close: () => void;
}

/** What the root shares with its parts, so that each of them can stand anywhere inside. */
export interface ArtifactCardContextValue {
  /** Whether the page is open, and what opens and closes it. */
  card: ArtifactCardState;
  /** The page is there, also on its way back. */
  isShown: () => boolean;
  /** The name of the document, for `ArtifactCard.Title` and the name of the open button. */
  title: () => string;
  /** The line about the document, for `ArtifactCard.Description`. */
  description: () => string | undefined;
  /** The icon of the app, `undefined` where the sheet of paper stands. */
  icon: () => Content;
  /** All words, those of the app in place of ours. */
  labels: () => ArtifactCardLabels;
  /** The id of the title, which names the card and the open page for screen readers. */
  titleId: string;
}

/** Connects the card with the parts inside. */
export const ArtifactCardContext = createContext<ArtifactCardContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useCard = (part: string): ArtifactCardContextValue => {
  const context = useContext(ArtifactCardContext);
  if (!context) throw new Error(`${part} outside ArtifactCard`);
  return context;
};

/** Opens and closes the page, for a component of yours inside. */
export const useArtifactCard = (): ArtifactCardState => useCard("useArtifactCard").card;

/** Props of a part that is a `div`: its attributes, a class and what stands in it. */
export type ArtifactCardDivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children" | "title"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in this part, in your order. Some parts have content of their own without it. */
  children?: Content;
};

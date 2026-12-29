import { createContext, useContext } from "@rivetjs/reactivity";

/** The message that is being answered. */
export interface QuotedMessage {
  /** One line of the message, nothing for a picture. */
  text?: string | null;
  /** Who wrote it, when the app says so. */
  author?: string | null;
}

/** What the box shares with the parts in it. */
export interface QuoteContextValue {
  /** The message that is answered. Its words stay while the box closes. */
  shown: () => QuotedMessage;
  /** Names the cross for screen readers. */
  label: () => string;
  /** Ends the answer and moves the focus to the text field. */
  dismiss: () => void;
}

export const QuoteContext = createContext<QuoteContextValue | undefined>(undefined);

/** Gives a part the box around it, and names the part when there is none. */
export const useQuote = (part: string): QuoteContextValue => {
  const quote = useContext(QuoteContext);
  if (!quote) throw new Error(`${part} outside SwipeReply.Quote`);
  return quote;
};

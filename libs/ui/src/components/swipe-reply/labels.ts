/** The words around a message, to replace with those of your language. */
export interface SwipeReplyLabels {
  /** Names the button that answers the message. */
  reply: string;
  /** Names the button that opens the reactions; gets the name of the reaction on the message. */
  react: (current: string | undefined) => string;
  /** Names the bar of reactions for screen readers. */
  reactions: string;
  /** Names the button `SwipeReply.More` in the bar. */
  more: string;
  /** Names a reaction with a number; gets the name of the reaction. */
  count: (reaction: string, count: number) => string;
}

/** The words in the box above the composer. */
export interface SwipeReplyQuoteLabels {
  /** Names the cross that ends the answer. */
  dismiss: string;
}

export const DEFAULT_LABELS: SwipeReplyLabels = {
  reply: "Reply",
  react: (current) => (current ? `React, now ${current}` : "React"),
  reactions: "Reactions",
  more: "More reactions",
  count: (reaction, count) => `${reaction}, ${count}`,
};

export const DEFAULT_QUOTE_LABELS: SwipeReplyQuoteLabels = { dismiss: "Cancel reply" };

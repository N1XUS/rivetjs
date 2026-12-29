/** What the app gives to the bubble, each read at the moment it is needed. */
export interface TypingPresenceOptions {
  /** What takes the place in the list: the bubble with its avatar. @default the bubble */
  row?: () => HTMLElement | null;
  /** The picture beside the bubble. It comes in with it and slides along when it grows. */
  avatar?: () => HTMLElement | null;
  /** Called when `data-typing` was set or removed. */
  onChange?: (isTyping: boolean) => void;
  /** The person stopped without a message, and the gap is closed: take the row out. */
  onLeft?: () => void;
}

/** Moves one bubble between its dots and its message. */
export interface TypingPresenceController {
  /**
   * `true`: the dots. `false`: the bubble grows into the message that is in its content; without one the row
   * leaves. `isNew`: the row was added just now and comes in.
   */
  show(isTyping: boolean, isNew?: boolean): void;
  /** Ends every motion and puts all parts in their place. */
  destroy(): void;
}

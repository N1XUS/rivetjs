import type { Gesture } from "../gestures/index.tsx";

/** What an app passes to `attachSwipeReply` to hear about answers and reactions. */
export interface SwipeReplyOptions {
  /** Called when the message was pulled far enough and let go. Without it the message cannot be pulled. */
  onReply?: () => void;
  /** Whether holding the message opens the bar. @default true */
  hasReactions?: boolean;
  /** Render the bar while this is true. It is called with `false` once the bar has left. */
  onOpenChange?: (isOpen: boolean) => void;
  /**
   * An id was picked, or `null`: the one that was there was picked again. Render the reaction now, it lands on the message.
   */
  onReact?: (id: string | null) => void;
  /** Lets a mouse select the text. The mouse then neither pulls nor holds. */
  isSelectable?: boolean;
  /** Keeps people from answering and reacting. */
  isDisabled?: boolean;
  /** Turns off the ticks in the hand. */
  isSilent?: boolean;
}

/** Drives an attached message from code. `press` and `cancel` come from its gestures. */
export interface SwipeReplyController extends Gesture {
  /** Whether the bar of reactions is out at this moment. */
  readonly isOpen: boolean;
  /** Answers the message like a pull does, for a button. */
  reply(): void;
  /** Opens the bar and puts the focus on it, for a button. */
  open(): void;
  /** Closes the bar and gives the focus back to where it was. */
  close(): void;
  /** Picks the reaction of a button in the bar. */
  pick(button: HTMLElement): void;
  /** Takes arrow keys, Home, End and Escape while the bar is open. */
  key(event: KeyboardEvent): void;
}

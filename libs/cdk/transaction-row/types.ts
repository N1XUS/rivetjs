/** What an app passes to `attachTransactionRow` to hear about the receipt. */
export interface TransactionRowOptions {
  /** Pressed, closed by Escape, or closed because another row of the list opened. */
  onOpenChange?: (isOpen: boolean) => void;
}

/** Drives an attached row from code, and lets go of it. */
export interface TransactionRowController {
  /** Tells whether the receipt is open, or on its way there. */
  readonly isOpen: boolean;
  /** Without an argument the other way round. On the way it turns around where it is. */
  toggle(isOpen?: boolean): void;
  /** Takes a click, which counts only on the button. */
  press(event: MouseEvent): void;
  /** Takes `keydown` anywhere in the row: Escape closes the receipt. */
  key(event: KeyboardEvent): void;
  /** Comes in from above and pushes the others down. For a row that was just added. */
  arrive(): void;
  /** Stops all motion and takes the styles away that it wrote. */
  destroy(): void;
}

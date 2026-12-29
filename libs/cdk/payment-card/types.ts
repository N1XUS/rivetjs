/** What an app passes to `attachPaymentCard`, all of it optional. */
export interface PaymentCardOptions {
  /**
   * It is on its way to this face: a press, a throw, or the finger took it over the edge. The moment to ask for what is on the
   * back.
   */
  onAim?: (isBack: boolean) => void;
  /** The other face can be seen now. */
  onTurn?: (isBack: boolean) => void;
  /** It lies still. The moment to take away what was on the back. */
  onRest?: (isBack: boolean) => void;
  /** Leaves out the ticks in the hand. */
  isSilent?: boolean;
}

/** Drives an attached card from code, and lets go of it. */
export interface PaymentCardController {
  /** Whether the back can be seen right now. */
  readonly isBack: boolean;
  /** How far the card is turned, in degrees. Grows with every turn. */
  readonly angle: number;
  /** Takes a `pointerdown` on the stage that came before the controller, or a `click` on it. */
  press(event: PointerEvent | MouseEvent): void;
  /** Turns to a face; without an argument to the other one. */
  turn(isBack?: boolean): void;
  /** Lets frost grow in from the edges, or melts it. `isInstant`: it was frozen already. */
  freeze(isFrozen: boolean, isInstant?: boolean): void;
  /** Stops all motion, removes the frost and lets go of the finger. */
  destroy(): void;
}

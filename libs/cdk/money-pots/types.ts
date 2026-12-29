/** One pot as the app keeps it. */
export interface PotAmount {
  /** Names the pot. The element with the same `data-pot` belongs to it. */
  id: string;
  /** What is in it, in the smallest unit. */
  amount: number;
  /** What it should hold, in the smallest unit. Without it the pot is measured against all the money there is. */
  goal?: number;
}

/** What an event says about a drop. */
interface DropNews {
  /** The pot it was taken from, by id. */
  from: string;
  /** How much it is, in the smallest unit. */
  amount: number;
}

/** What an event says about a drop that went to another pot. */
interface MoveNews extends DropNews {
  /** The pot it fell into, by id. */
  to: string;
}

/** Something that happened to a drop. */
export type MoneyPotsEvent =
  /** A drop left a pot. It is in no pot now. */
  | ({ type: "lift" } & DropNews)
  /** It fell into another one. */
  | ({ type: "move" } & MoveNews)
  /** It fell back into its own. */
  | ({ type: "return" } & DropNews)
  /** The pot is empty. */
  | ({ type: "refuse" } & Pick<DropNews, "from">)
  /** `onMove` did not work out: the drop goes back. */
  | ({ type: "fail" } & MoveNews);

/** What the pots show right now. */
export interface MoneyPotsState {
  /** What is in the pots, by id. */
  amounts: Readonly<Record<string, number>>;
  /** The pot a drop was taken from. */
  held: string | undefined;
  /** Pots whose move `onMove` has not answered yet. */
  waiting: readonly string[];
}

/** What an app passes to `attachMoneyPots`. All of it is read anew whenever it is needed. */
export interface MoneyPotsOptions {
  /** The pots in their order. When an amount in here changes, it is shown; what a drop did stays on show until then. */
  pots: readonly PotAmount[];
  /** How much one drop takes, in the smallest unit. A pot with less gives what it has. */
  drop: number;
  /** How an amount is written. */
  format: (amount: number) => string;
  /** The decimal sign that `format` writes. @default "." */
  decimal?: string;
  /** The words of a pot for somebody who does not see it. */
  describe: (id: string, amount: number) => string;
  /** Moves the money. When the promise fails the drop flies back. */
  onMove?: (from: string, to: string, amount: number) => unknown;
  /** A drop was lifted, moved, returned or refused, or a move failed. */
  onEvent?: (event: MoneyPotsEvent) => void;
  /** With every change of what is in the pots, of the pot that is held, and of those that wait. */
  onState?: (state: MoneyPotsState) => void;
  /** Whether nobody can move anything right now. */
  isDisabled?: boolean;
  /** Leaves out the ticks in the hand. */
  isSilent?: boolean;
}

/** Drives attached pots from code, and lets go of them. */
export interface MoneyPotsController {
  /** What is in the pots now, by id. A drop in the air is in none of them. */
  readonly amounts: Readonly<Record<string, number>>;
  /** The pot a drop was taken from. */
  readonly held: string | undefined;
  /** Takes a `pointerdown` that came before the controller, or a `click`. */
  press(event: PointerEvent | MouseEvent): void;
  /** Takes a `keydown`: Escape puts the drop back. */
  key(event: KeyboardEvent): void;
  /** Takes a drop out of this pot, or lets the one in the air fall into it. */
  choose(id: string): void;
  /**
   * Moves money the way two presses do. `amount`: one drop when it is not given. `true`: it is in the other pot and `onMove` agreed.
   * `false`: it is not, because a pot is empty, disabled or unknown, somebody took the drop, or `onMove` failed. There is no `lift`.
   */
  move(from: string, to: string, amount?: number): Promise<boolean>;
  /** Shows other pots, or the words of another language. */
  refresh(): void;
  /** Stops all motion and lets go of the pots. */
  destroy(): void;
}

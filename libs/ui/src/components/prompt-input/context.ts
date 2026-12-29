import type { ControlledState } from "@rivetjs/cdk/interactions";
import { createContext } from "@rivetjs/reactivity";

/** How the run of the assistant stands. */
export type PromptInputStatus = "ready" | "submitted" | "streaming" | "error";

/** How the parts stand: the toolbar below, one row that grows, or always one row. */
export type PromptInputLayout = "stacked" | "compact" | "inline";

/** What the composer shares with its parts. */
export interface PromptInputContextValue {
  /** The text, held here or by the app. */
  state?: ControlledState<string, string>;
  /** Reads how the run stands now. */
  status?: () => PromptInputStatus;
  /** Tells whether the whole composer is off. */
  disabled?: () => boolean;
  /** Tells whether nobody can type while an answer runs. */
  lockInputOnRun?: boolean;
  /** How the parts stand, read once. */
  layout?: PromptInputLayout;
  /** Sends the text, if there is any. `from` is anything inside the composer. */
  submit?: (from?: EventTarget | null) => void;
  /** Asks the app to stop the run. */
  stop?: () => void;
  /** The text of a token field, which owns the prompt while it is there. */
  text?: () => string;
  /** Empties a token field after its text is sent. */
  reset?: () => void;
}

export const PromptInputContext = createContext<PromptInputContextValue>({});

/** Tells whether an answer is on its way, so that Send stops it. */
export const isRunning = (status: PromptInputStatus = "ready"): boolean =>
  status === "submitted" || status === "streaming";

/** Tells whether nobody can type now. */
export const isLocked = (context: PromptInputContextValue): boolean =>
  !!context.disabled?.() || (context.lockInputOnRun !== false && isRunning(context.status?.()));

/** Reads what would be sent: the text of a token field, else the text of the composer. */
export const textOf = (context: PromptInputContextValue): string =>
  context.text ? context.text() : (context.state?.value() ?? "");

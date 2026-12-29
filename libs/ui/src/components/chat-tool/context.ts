import { createContext } from "@rivetjs/reactivity";

import { DEFAULT_LABELS } from "./labels.ts";
import type { ChatToolLabels } from "./labels.ts";

/** How a call stands. `requires-action`: it waits for an answer. `output-denied`: somebody was asked and said no. */
export type ChatToolState =
  | "input-streaming"
  | "input-available"
  | "output-available"
  | "output-error"
  | "output-denied"
  | "requires-action";

/** What a tool call shares with its parts. */
interface ChatToolContextValue {
  /** How the call stands right now, live. */
  state: () => ChatToolState;
  /** Whether the call waits for an answer right now. */
  asks: () => boolean;
  /** Looks up a text: the one of the app, or ours. */
  label: (key: keyof ChatToolLabels) => string;
}

/** Has a value of its own, so that parts outside a `ChatTool` still draw themselves. */
export const ChatToolContext = createContext<ChatToolContextValue>({
  state: () => "input-available",
  asks: () => true,
  label: (key) => DEFAULT_LABELS[key],
});

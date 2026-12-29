import { createContext } from "@rivetjs/reactivity";

import type { CommandVariants } from "../../../styles/src/components/command/index.ts";

/** What the container shares with the dialog inside it. */
export interface CommandContext {
  /** How wide and how high the palette may be. */
  size?: CommandVariants["size"];
}
/** Connects the container with the dialog inside. */
export const CommandContext = createContext<CommandContext>({});

/** What the backdrop tells the list inside it about motion. */
export interface CommandMotionContext {
  /** Whether the rows move to their new places while somebody types. */
  isAnimated?: boolean;
}
/** Connects the backdrop with the list inside. */
export const CommandMotionContext = createContext<CommandMotionContext>({});

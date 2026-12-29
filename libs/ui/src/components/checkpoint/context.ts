import { createContext, useContext } from "@rivetjs/reactivity";

/** What a component of yours inside `Checkpoint` can read and do. */
export interface CheckpointState {
  /** Whether the later messages are set aside. */
  isBack: () => boolean;
  /** The words of the line: when it was saved, or how many messages are set aside. */
  text: () => string;
  /** Sets the later messages aside. Nothing is deleted. */
  goBack: () => void;
  /** Unfolds the messages that were set aside. */
  bringBack: () => void;
}

/** What the root shares with its parts, more than an app gets. */
export interface CheckpointContextValue extends CheckpointState {
  /** The words on the button, which go one way or the other. */
  actionLabel: () => string;
}

export const CheckpointContext = createContext<CheckpointContextValue | undefined>(undefined);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useCheckpointContext = (part: string): CheckpointContextValue => {
  const context = useContext(CheckpointContext);
  if (!context) throw new Error(`${part} outside Checkpoint`);
  return context;
};

/** State and actions of the checkpoint, for your own parts inside a `Checkpoint`. */
export const useCheckpoint = (): CheckpointState => useCheckpointContext("useCheckpoint()");

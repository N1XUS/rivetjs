import { untrack } from "@rivetjs/reactivity";

import { createAnswer } from "../../utils/answer.ts";
import type { CameraTileRootProps } from "./types.ts";

/** Whether the camera answers, and what became of asking it again. */
export interface Connection {
  /** Whether the camera does not answer at the moment. */
  isLost: () => boolean;
  /** Whether a lost camera is being asked again right now. */
  isRetrying: () => boolean;
  /** Whether asking again did not help. */
  isRetryFailed: () => boolean;
  /** Asks a lost camera again, unless that is happening already. */
  retry: () => void;
  /** Forgets the last try, because the camera answers again. */
  forgetRetry: () => void;
}

/** Creates what is known about the way to the camera. */
export function createConnection(props: Pick<CameraTileRootProps, "isUnanswered" | "onRetry">): Connection {
  const again = createAnswer<true>();
  /** Tells whether the app says that the camera does not answer. */
  const isLost = (): boolean => props.isUnanswered ?? false;
  /** Tells whether the app is still asking the camera again. */
  const isRetrying = (): boolean => isLost() && again.asked() !== undefined;
  const connection: Connection = {
    isLost,
    isRetrying,
    isRetryFailed: () => again.isUnanswered(),
    retry: () =>
      untrack(() => {
        if (isLost() && !isRetrying()) again.wait(true, props.onRetry?.());
      }),
    forgetRetry: () => untrack(() => again.clear()),
  };
  return connection;
}

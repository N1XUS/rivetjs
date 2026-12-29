import { batch, signal, untrack } from "@rivetjs/reactivity";

/** From here on nobody touches it: the day comes back. */
const REST_AFTER = 1300;
/** The words wait this long after a touch: who turns at once reads one change, not two. */
const WORDS_AFTER = 220;

/** What decides whether the thermostat may rest. */
interface RestConditions {
  /** There is a plan, the room is right and nothing is wrong. Tracked. */
  canRest: () => boolean;
  /** A hand, a key or the dial itself is still at work. */
  isBusy: () => boolean;
}

/** The two faces of the thermostat: the dial while somebody uses it, the day at rest. */
export interface Rest {
  /** Whether the ring shows the day. */
  isResting: () => boolean;
  /** Whether the words are those of rest. They follow the ring a little later. */
  isTold: () => boolean;
  /** Brings the day back after a while, if nothing speaks against it by then. */
  settle: () => void;
  /** Brings the dial back now, and its words soon after. */
  wake: () => void;
  /** Brings the dial and its words back at once: the room is no longer right. */
  leave: () => void;
  /** Shows the day at once, if it may. For the moment the clock starts. */
  showDay: () => void;
  /** Forgets all that was still to come. */
  destroy: () => void;
}

/** Goes from the dial to the day and back. */
export function createRest({ canRest, isBusy }: RestConditions): Rest {
  const isResting = signal(untrack(canRest));
  const isTold = signal(untrack(canRest));
  let restTimer: ReturnType<typeof setTimeout> | undefined;
  let wordsTimer: ReturnType<typeof setTimeout> | undefined;

  /** Shows the day and says so, in one step. */
  const showDay = (): void => {
    if (!untrack(canRest)) return;
    clearTimeout(wordsTimer);
    batch(() => {
      isResting.set(true);
      isTold.set(true);
    });
  };
  /** Shows the dial. The words of rest stay for a moment. */
  const wake = (): void => {
    clearTimeout(restTimer);
    if (!untrack(isResting)) return;
    isResting.set(false);
    clearTimeout(wordsTimer);
    wordsTimer = setTimeout(() => isTold.set(false), WORDS_AFTER);
  };

  return {
    isResting,
    isTold,
    showDay,
    wake,
    settle() {
      clearTimeout(restTimer);
      restTimer = setTimeout(() => {
        if (!isBusy()) showDay();
      }, REST_AFTER);
    },
    leave() {
      wake();
      clearTimeout(wordsTimer);
      isTold.set(false);
    },
    destroy() {
      clearTimeout(restTimer);
      clearTimeout(wordsTimer);
    },
  } satisfies Rest;
}

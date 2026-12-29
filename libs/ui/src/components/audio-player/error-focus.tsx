import type { AudioPlayer } from "@rivetjs/cdk/audio-player";
import { moveFocus } from "@rivetjs/cdk/gestures";
import { clientEffect } from "@rivetjs/runtime/dom";

/** Moves the focus with the control it was on: to "Retry" when the file fails, back to "Play" once it loads. */
export function followErrorFocus(
  player: AudioPlayer,
  root: () => HTMLElement | undefined,
  when: "interaction" | "visible",
): void {
  let hadError = false;
  /** Whether we took the focus from a control, so that it has to go back. */
  let hasMoved = false;
  /** Moves it once the controls or the error are in the page. */
  const move = (element: HTMLElement, hasError: boolean, wasInside: boolean): void => {
    if (hasError) {
      hasMoved = wasInside;
      if (hasMoved) moveFocus(errorTarget(element));
    } else if (hasMoved && (wasInside || document.activeElement === document.body)) {
      hasMoved = false;
      moveFocus(playButtonOf(element));
    }
  };
  clientEffect(
    () => {
      const hasError = player.status() === "error";
      const element = root();
      if (!element || hasError === hadError) return;
      hadError = hasError;
      const wasInside = element.contains(document.activeElement);
      queueMicrotask(() => move(element, hasError, wasInside));
    },
    { when },
  );
}

/** Finds the button that plays, ours or one that an app marks. */
const playButtonOf = (player: Element): HTMLElement | null => player.querySelector("[data-audio-play]");

/** Finds where the focus goes in an error: "Retry", else whatever the app offers, else the message. */
const errorTarget = (player: Element): HTMLElement | null => {
  const error = player.querySelector<HTMLElement>("[data-audio-error]");
  const retry = (error ?? player).querySelector<HTMLElement>("[data-audio-retry]");
  const control = retry ?? error?.querySelector<HTMLElement>("a[href], button:enabled");
  if (control || !error) return control ?? null;
  error.tabIndex = -1;
  return error;
};

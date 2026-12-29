import { untrack } from "@rivetjs/reactivity";

import { cancelSpeech, finishSpeech, startSpeech } from "./recording.ts";
import { isSpeechActive } from "./state.ts";
import type { SpeechRoot, SpeechState } from "./types.ts";

/** A hold shorter than this many milliseconds was a tap. */
const TAP = 300;
/** Events of the window that end a hold, wherever they happen. */
const RELEASES = ["pointerup", "pointercancel", "keyup", "pagehide"];

/**
 * Records until the pointer or the key is released. Letting go ends it wherever the pointer is; so do leaving the window and
 * hiding the page. A tap, or letting go while the browser is still asking, records nothing. Escape discards.
 */
export function holdSpeech(state: SpeechState, root?: SpeechRoot): void {
  const { run } = state;
  if (state.props.isDisabled || isSpeechActive(untrack(state.step))) return;

  run.letGo = listenForRelease({
    onRelease() {
      run.letGo?.();
      run.letGo = undefined;
      const step = untrack(state.step);
      const isTap = performance.now() - run.startedAt < TAP;
      if (step === "recording" && !isTap) void finishSpeech(state, root);
      else if (isSpeechActive(step)) cancelSpeech(state, root);
    },
    onEscape: () => cancelSpeech(state, root),
  });
  void startSpeech(state, root);
}

/** Who hears how a hold ends. */
interface HoldListeners {
  /** The button or the key is up, or the visitor left the page. */
  onRelease: () => void;
  /** Escape was pressed during the hold. */
  onEscape: () => void;
}

/** Listens for the end of a hold on the whole page. Returns a function that stops it. */
function listenForRelease({ onRelease, onEscape }: HoldListeners): () => void {
  /** Ends the hold when the page is hidden. */
  const onHide = (): void => {
    if (document.visibilityState === "hidden") onRelease();
  };
  /** Keeps Escape from the dialog around. */
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    onEscape();
  };
  for (const type of RELEASES) window.addEventListener(type, onRelease, true);
  // Not in the capture phase: there it would hear every element that loses focus.
  window.addEventListener("blur", onRelease);
  window.addEventListener("keydown", onKeyDown, true);
  document.addEventListener("visibilitychange", onHide);
  return () => {
    for (const type of RELEASES) window.removeEventListener(type, onRelease, true);
    window.removeEventListener("blur", onRelease);
    window.removeEventListener("keydown", onKeyDown, true);
    document.removeEventListener("visibilitychange", onHide);
  };
}

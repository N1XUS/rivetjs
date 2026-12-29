import type { AudioPlayer } from "@rivetjs/cdk/audio-player";
import { untrack } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";

/** Tells the app each whole second that is shown, once somebody uses the page. */
export function reportTime(player: AudioPlayer, onTimeChange: (seconds: number) => void): void {
  let last = 0;
  clientEffect(
    () => {
      const seconds = player.seconds();
      if (seconds === last) return;
      last = seconds;
      untrack(() => onTimeChange(seconds));
    },
    { when: "interaction" },
  );
}

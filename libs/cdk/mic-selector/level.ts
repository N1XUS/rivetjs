import { untrack } from "@rivetjs/reactivity";

import { followStream } from "../voice/index.ts";
import type { VoiceFrame, VoiceSource } from "../voice/index.ts";
import { isMicMuted } from "./selection.ts";
import type { MicSelectorState } from "./types.ts";

const SILENCE: VoiceFrame = { level: 0, bands: [0, 0, 0, 0, 0] };

/** The level as a `VoiceSource`: your `voice`, your `stream` or the preview; silence while muted. Call it while drawing. */
export function micVoice(state: MicSelectorState): VoiceSource {
  return () =>
    untrack(() => {
      const { voice, stream } = state.props;
      if (isMicMuted(state)) return SILENCE;
      if (voice) return voice();
      followAppStream(state, stream ?? undefined);
      return state.run.input?.read() ?? SILENCE;
    });
}

/** Reads another stream of the app as soon as it gives one. */
function followAppStream({ run }: MicSelectorState, stream: MediaStream | undefined): void {
  if (stream === run.followed) return;
  run.input?.stop();
  run.followed = stream;
  run.input = stream && followStream(stream);
}

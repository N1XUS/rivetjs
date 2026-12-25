import { simulateVoice } from "@rivetjs/cdk/voice";
import { VoiceOrb } from "@rivetjs/ui/voice-orb";

export const head = { title: "VoiceOrb: Looks and Sizes" };

// #region demo
function Looks() {
  return (
    <div class="flex flex-wrap items-center justify-center gap-6">
      <VoiceOrb id="o-glow" look="glow" size={200} state="speaking" palette="brand" voice={simulateVoice()} />
      <VoiceOrb id="o-pixel" look="pixel" size={160} state="listening" palette="ember" voice={simulateVoice({ seed: 1 })} />
      <VoiceOrb id="o-small" size={96} state="listening" palette="ocean" label="Support agent is listening" voice={simulateVoice({ seed: 2 })} />
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Looks />
    </div>
  );
}

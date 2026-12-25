import { simulateVoice } from "@rivetjs/cdk/voice";
import { VoiceOrb } from "@rivetjs/ui/voice-orb";

export const head = { title: "VoiceOrb: Usage" };

// #region demo
function Basic() {
  return <VoiceOrb id="orb" state="speaking" voice={simulateVoice()} />;
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Basic />
    </div>
  );
}

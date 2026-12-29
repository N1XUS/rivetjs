import { simulateVoice } from "@rivetjs/cdk/voice";
import { VoiceOrb } from "@rivetjs/ui/voice-orb";

export const head = { title: "VoiceOrb: Tailwind CSS" };

// #region demo
export function CustomStyles() {
  return (
    <VoiceOrb
      id="orb"
      class="rounded-full ring-1 ring-separator [--voice-orb-size:160px] sm:[--voice-orb-size:220px]"
      palette={{ dark: ["#6ee7b7", "#67e8f9"], light: ["#047857", "#0e7490"] }}
      state="listening"
      voice={simulateVoice()}
    />
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CustomStyles />
    </div>
  );
}

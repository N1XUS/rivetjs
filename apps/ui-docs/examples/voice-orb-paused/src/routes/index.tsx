import { simulateVoice } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { Switch } from "@rivetjs/ui/switch";
import { VoiceOrb } from "@rivetjs/ui/voice-orb";

export const head = { title: "VoiceOrb: Pause, Speed and Names" };

// #region demo
const voice = simulateVoice();
const NAMES = { listening: "Mila hört zu", thinking: "Mila denkt nach", speaking: "Mila spricht" };

export function Calm() {
  const isPaused = signal(false);
  const isSlow = signal(false);
  return (
    <div class="grid justify-items-center gap-6">
      <VoiceOrb id="orb" size={200} state="speaking" voice={voice} labels={NAMES} isPaused={isPaused()} speed={isSlow() ? 0.4 : 1} />
      <div class="flex gap-6">
        <Switch isSelected={isPaused}>
          <Switch.Content>
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
            Hold still
          </Switch.Content>
        </Switch>
        <Switch isSelected={isSlow}>
          <Switch.Content>
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
            Slower
          </Switch.Content>
        </Switch>
      </div>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Calm />
    </div>
  );
}

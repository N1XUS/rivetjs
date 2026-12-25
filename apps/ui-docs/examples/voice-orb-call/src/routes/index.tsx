import { followStream, openMicrophone, simulateVoice, type VoiceInput } from "@rivetjs/cdk/voice";
import { Icon } from "@rivetjs/kit/icon";
import { onCleanup, signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { VoiceOrb } from "@rivetjs/ui/voice-orb";
import { Mic, MicOff, Phone, X } from "lucide";

export const head = { title: "VoiceOrb: Call" };

// #region demo
type State = "idle" | "listening" | "thinking" | "speaking" | "ended";
const SAY: Record<State, string> = {
  idle: "Ready when you are",
  listening: "I am listening",
  thinking: "Let me check your calendar",
  speaking: "You are free on Thursday after 3 pm. Shall I book the table?",
  ended: "Call ended",
};
/** The demo call: how long each part takes, in ms. */
const TURNS: [State, number][] = [
  ["listening", 4000],
  ["thinking", 2600],
  ["speaking", 5000],
];

function Call() {
  const state = signal<State>("idle");
  const isMuted = signal(false);
  const usesMicrophone = signal(false);
  const isAsking = signal(false);
  const problem = signal("");
  const demo = simulateVoice();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let input: VoiceInput | undefined;
  let close: (() => void) | undefined;
  // Every call has its own number: an answer to an earlier call is thrown away.
  let call = 0;

  const turn = (at: number) => {
    const [next, duration] = TURNS[at % TURNS.length]!;
    state.set(next);
    timer = setTimeout(() => turn(at + 1), duration);
  };
  const hangUp = () => {
    call++;
    isAsking.set(false);
    clearTimeout(timer);
    input?.stop();
    close?.();
    input = close = undefined;
  };
  onCleanup(hangUp);

  const start = () => {
    isMuted.set(false);
    turn(0);
  };
  const end = () => {
    hangUp();
    usesMicrophone.set(false);
    state.set("ended");
  };
  const isOnCall = () => state() !== "idle" && state() !== "ended";
  const useMicrophone = async () => {
    const asked = call;
    problem.set("");
    isAsking.set(true);
    try {
      const microphone = await openMicrophone();
      // The call may have ended while the browser asked.
      if (asked !== call) return microphone.stop();
      input = followStream(microphone.stream);
      close = microphone.stop;
      usesMicrophone.set(true);
    } catch {
      if (asked === call) problem.set("The microphone is not available. The demo voice goes on.");
    } finally {
      if (asked === call) isAsking.set(false);
    }
  };
  const read = () => {
    if (state() === "listening") {
      if (isMuted()) return { level: 0, bands: [0, 0, 0, 0, 0] };
      if (input) return input.read();
    }
    return demo();
  };

  return (
    <div class="flex w-full max-w-md flex-col items-center gap-6 text-center">
      <VoiceOrb id="orb" state={state()} voice={read} />
      <p id="say" role="status" class="min-h-14 text-lg text-balance">
        {isMuted() && state() === "listening" ? "You are muted" : SAY[state()]}
      </p>
      <div class="flex items-center gap-3">
        {isOnCall() ? (
          <>
            <Button id="mic" isIconOnly variant="secondary" aria-label={isMuted() ? "Turn microphone on" : "Mute"} onPress={() => isMuted.set(!isMuted())}>
              {isMuted() ? <Icon icon={MicOff} size={16} /> : <Icon icon={Mic} size={16} />}
            </Button>
            <Button variant="secondary" isDisabled={usesMicrophone()} isPending={isAsking()} onPress={useMicrophone}>
              Use my microphone
            </Button>
            <Button id="end" isIconOnly variant="danger" aria-label="End call" onPress={end}>
              <Icon icon={X} size={16} />
            </Button>
          </>
        ) : (
          <Button id="start" onPress={start}>
            <Icon icon={Phone} size={16} />
            {state() === "ended" ? "Call again" : "Start call"}
          </Button>
        )}
      </div>
      <p role="alert" class="text-sm text-muted">
        {problem()}
      </p>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Call />
    </div>
  );
}

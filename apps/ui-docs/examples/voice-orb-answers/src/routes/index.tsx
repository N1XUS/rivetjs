import { simulateVoice } from "@rivetjs/cdk/voice";
import { onCleanup, signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { VoiceOrb, type OrbShape } from "@rivetjs/ui/voice-orb";

export const head = { title: "VoiceOrb: Answers" };

// #region demo
type Turn = { question: string; answer: string; shape: OrbShape };

/** The model answers with a text and, from a short list, the shape that fits it. */
const TURNS: Turn[] = [
  { question: "I got the job!", answer: "That is wonderful. You worked hard for it.", shape: "star" },
  { question: "Thank you for all the practice.", answer: "Any time. I enjoyed it too.", shape: "heart" },
  { question: "Oh no, my train is cancelled.", answer: "I am sorry. The next one leaves at 18:40.", shape: "sad" },
  { question: "Can I pay this invoice?", answer: "Careful. The sender is new.", shape: "triangle" },
];

function Answers() {
  const state = signal<"idle" | "listening" | "thinking" | "speaking">("idle");
  const at = signal(-1);
  const shape = signal<OrbShape>("circle");
  let timers: ReturnType<typeof setTimeout>[] = [];
  const stop = () => timers.splice(0).forEach(clearTimeout);
  onCleanup(stop);

  const next = () => {
    stop();
    const turn = (at() + 1) % TURNS.length;
    at.set(turn);
    shape.set("circle");
    state.set("listening");
    timers = [
      setTimeout(() => state.set("thinking"), 1500),
      setTimeout(() => {
        shape.set(TURNS[turn]!.shape);
        state.set("speaking");
      }, 2400),
      setTimeout(() => state.set("idle"), 5600),
    ];
  };
  const say = () => {
    const turn = TURNS[at()];
    if (!turn) return "Four messages are waiting";
    return shape() === "circle" ? turn.question : turn.answer;
  };
  return (
    <div class="flex w-full max-w-sm flex-col items-center gap-6 text-center">
      <VoiceOrb id="orb" look="glow" size={280} state={state()} shape={shape()} voice={simulateVoice()} />
      <p id="say" role="status" class="min-h-16 text-xl text-balance">
        {say()}
      </p>
      <Button id="next" onPress={next}>
        {at() < 0 ? "Play the first" : "Next message"}
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Answers />
    </div>
  );
}

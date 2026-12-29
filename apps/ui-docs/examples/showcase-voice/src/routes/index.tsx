// Rivet-authored showcase (own content: an invented assistant with a scripted call; no model, no microphone; the recording is generated speech).
import { simulateVoice } from "@rivetjs/cdk/voice";
import { Icon } from "@rivetjs/kit/icon";
import { onCleanup, signal } from "@rivetjs/reactivity";
import { AgentPlan } from "@rivetjs/ui/agent-plan";
import type { AgentPlanStatus } from "@rivetjs/ui/agent-plan";
import { ApprovalCard } from "@rivetjs/ui/approval-card";
import { AudioPlayer } from "@rivetjs/ui/audio-player";
import { Aurora } from "@rivetjs/ui/aurora";
import { BorderBeam } from "@rivetjs/ui/border-beam";
import { Button } from "@rivetjs/ui/button";
import { PromptInput } from "@rivetjs/ui/prompt-input";
import { PromptSuggestion } from "@rivetjs/ui/prompt-suggestion";
import { Separator } from "@rivetjs/ui/separator";
import { SpeechInput } from "@rivetjs/ui/speech-input";
import { TextSwap } from "@rivetjs/ui/text-swap";
import { Transcript } from "@rivetjs/ui/transcript";
import { VoiceOrb } from "@rivetjs/ui/voice-orb";
import { WaveTransition } from "@rivetjs/ui/wave-transition";
import { Mic, MicOff, UtensilsCrossed } from "lucide";
import lastCallSound from "../assets/last-call.mp3?url";
import { LAST_CALL, LAST_CALL_DURATION, LAST_CALL_PEAKS } from "../talk.ts";

export const head = { title: "Showcase: Voice assistant" };

// #region demo
type OrbState = "idle" | "listening" | "thinking" | "speaking";

const REQUEST = "Find a table for four on Friday, near the river";
const OFFER = "Casa Rio has a table at 19:30. They ask for a $40 deposit.";
/** One made-up voice drives the orb, the composer and the dictation, so nothing asks for a microphone. */
const demoVoice = simulateVoice({ pace: 1.5 });
const silence = () => ({ level: 0, bands: [0, 0, 0, 0, 0] as [number, number, number, number, number] });

function LastCall() {
  return (
    <AudioPlayer
      id="last-call"
      class="w-full"
      src={lastCallSound}
      preload="none"
      duration={LAST_CALL_DURATION}
      peaks={LAST_CALL_PEAKS}
      mediaMetadata={{ title: "Train to Porto" }}
    >
      <AudioPlayer.Meta>
        <AudioPlayer.Title>Train to Porto</AudioPlayer.Title>
        <AudioPlayer.Description>Your last call. Press a word to jump there.</AudioPlayer.Description>
      </AudioPlayer.Meta>
      <AudioPlayer.Controls />
      <AudioPlayer.Error />
      <Separator />
      <Transcript words={LAST_CALL} />
    </AudioPlayer>
  );
}

export default function VoiceShowcase() {
  const isOnCall = signal(false);
  const isMuted = signal(false);
  const isDictating = signal(false);
  const orb = signal<OrbState>("idle");
  const say = signal("What can I do for you?");
  const text = signal("");
  // The plan. `undefined`: nobody has asked for anything yet.
  const search = signal<AgentPlanStatus | undefined>(undefined);
  const booking = signal<AgentPlanStatus>("pending");
  const calendar = signal<AgentPlanStatus>("pending");

  let timers: ReturnType<typeof setTimeout>[] = [];
  const later = (ms: number, run: () => void) => void timers.push(setTimeout(run, ms));
  const stop = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };
  onCleanup(stop);

  const isWorking = () => search() === "running" || booking() === "running" || calendar() === "running";
  /** Says a line, then listens again. */
  const answer = (line: string) => {
    say.set(line);
    orb.set("speaking");
    later(4200, () => orb.set("listening"));
  };

  /** The same request, spoken or typed. */
  const find = () => {
    stop();
    search.set("running");
    booking.set("pending");
    calendar.set("pending");
    say.set("Looking for a table");
    orb.set("thinking");
    later(2200, () => {
      search.set("done");
      booking.set("waiting");
      answer(OFFER);
    });
  };
  const book = () => {
    stop();
    booking.set("running");
    say.set("Booking the table");
    orb.set("thinking");
    later(1600, () => {
      booking.set("done");
      calendar.set("running");
    });
    later(2800, () => {
      calendar.set("done");
      answer("Booked. Friday at 19:30, and it is in your calendar.");
    });
  };
  const decline = () => {
    stop();
    booking.set("failed");
    answer("All right, I did not book it.");
  };

  /** The Stop button of the composer. */
  const halt = () => {
    stop();
    if (search() === "running") search.set(undefined);
    if (booking() === "running") booking.set("failed");
    if (calendar() === "running") calendar.set("failed");
    say.set("Stopped. What can I do for you?");
    orb.set(isOnCall() ? "listening" : "idle");
  };

  const onCallChange = (next: boolean) => {
    isOnCall.set(next);
    isMuted.set(false);
    if (!next) {
      orb.set("idle");
      // Hung up before the request was spoken: nothing was asked for. A request that is under way goes on.
      if (!search()) stop();
      return;
    }
    orb.set(isWorking() ? "thinking" : "listening");
    // The caller asks for the table, unless that was done before.
    if (search()) return;
    say.set("I am listening");
    later(1400, () => say.set(REQUEST));
    later(4200, find);
  };
  const send = () => {
    text.set("");
    find();
  };

  return (
    <div class="mx-auto grid w-full max-w-5xl gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:p-8">
      <WaveTransition id="assistant" isActive={isOnCall()} onChange={onCallChange}>
        <WaveTransition.Content>
          <WaveTransition.From class="flex min-h-120 flex-col justify-end gap-4 p-4 sm:p-6">
            <div class="flex flex-1 flex-col justify-center gap-2 py-6">
              <h1 class="text-2xl font-medium tracking-tight">Book a table or a train</h1>
              <p class="text-muted text-balance">{search() ? say() : "Type, dictate, or start a call."}</p>
            </div>
            <PromptSuggestion>
              <PromptSuggestion.Items>
                <PromptSuggestion.Item id="suggest" onPress={() => text.set(REQUEST)}>
                  {REQUEST}
                </PromptSuggestion.Item>
              </PromptSuggestion.Items>
            </PromptSuggestion>
            <PromptInput id="composer" value={text} status={isWorking() ? "streaming" : "ready"} onSubmit={send} onStop={halt}>
              <PromptInput.Shell>
                <Aurora voice={demoVoice} isActive={isDictating()} />
                <BorderBeam isActive={isWorking() && !isOnCall()} />
                <PromptInput.Content>
                  <PromptInput.TextArea id="message" aria-label="Message" placeholder="Ask, or press the mic" />
                </PromptInput.Content>
                <PromptInput.Toolbar>
                  <PromptInput.ToolbarEnd>
                    <SpeechInput
                      id="dictation"
                      variant="composer"
                      voice={demoVoice}
                      getStream={() => Promise.resolve(null)}
                      isDisabled={isWorking()}
                      onStatusChange={(status) => isDictating.set(status === "recording")}
                      onTranscribe={() => new Promise<string>((resolve) => setTimeout(() => resolve(REQUEST), 900))}
                      onText={(words) => text.set(words)}
                    />
                    <PromptInput.Send id="send" />
                  </PromptInput.ToolbarEnd>
                </PromptInput.Toolbar>
              </PromptInput.Shell>
            </PromptInput>
          </WaveTransition.From>
          <WaveTransition.To class="flex min-h-120 flex-col items-center justify-center gap-6 p-6 text-center">
            <VoiceOrb id="orb" state={orb()} voice={isMuted() ? silence : demoVoice} isPaused={!isOnCall()} />
            <p class="flex min-h-20 max-w-80 items-start justify-center text-lg text-balance">
              <TextSwap id="say">{isMuted() && orb() === "listening" ? "You are muted" : say()}</TextSwap>
            </p>
            <Button id="mute" isIconOnly variant="secondary" aria-label={isMuted() ? "Turn microphone on" : "Mute"} onPress={() => isMuted.set(!isMuted())}>
              {isMuted() ? <Icon icon={MicOff} size={16} /> : <Icon icon={Mic} size={16} />}
            </Button>
          </WaveTransition.To>
        </WaveTransition.Content>
        <WaveTransition.Trigger id="call" variant={isOnCall() ? "secondary" : "primary"}>
          {isOnCall() ? "End the call" : "Start a call"}
        </WaveTransition.Trigger>
      </WaveTransition>
      <p class="sr-only" role="status">
        {search() || isOnCall() ? say() : ""}
      </p>

      <aside aria-label="Tasks and calls" class="grid min-w-0 gap-4">
        {search() ? (
          <AgentPlan
            id="plan"
            title="Dinner on Friday"
            steps={[
              { id: "search", title: "Find a table near the river", status: search() ?? "pending" },
              { id: "book", title: "Book Casa Rio", status: booking() },
              { id: "calendar", title: "Add it to the calendar", status: calendar() },
            ]}
          >
            <BorderBeam isActive={isWorking()} />
          </AgentPlan>
        ) : null}
        {search() === "done" ? (
          <ApprovalCard
            id="deposit"
            icon={UtensilsCrossed}
            title="Pay a $40 deposit?"
            description="Casa Rio, Friday at 19:30, four people. Free to cancel until Thursday."
            approveLabel="Book and pay"
            labels={{ reject: "Do not book" }}
            result={(status) => (status === "approved" ? "Deposit approved" : "Not booked")}
            resultDescription="Casa Rio, $40"
            onApprove={book}
            onReject={decline}
          />
        ) : null}
        <LastCall />
      </aside>
    </div>
  );
}
// #endregion

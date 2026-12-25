import { signal } from "@rivetjs/reactivity";
import { Avatar } from "@rivetjs/ui/avatar";
import { Label } from "@rivetjs/ui/label";
import { Slider } from "@rivetjs/ui/slider";
import { Transcript } from "@rivetjs/ui/transcript";

export const head = { title: "Transcript: Your own player" };

// #region demo
const speaker = (initials: string, name: string) => (
  <span class="flex items-center gap-2 pb-1">
    <Avatar size="sm">
      <Avatar.Fallback>{initials}</Avatar.Fallback>
    </Avatar>
    {name}
  </span>
);

export function OwnPlayer() {
  const time = signal(2);
  return (
    <div class="flex w-full max-w-md flex-col gap-6">
      <Slider value={time} minValue={0} maxValue={6} step={0.5}>
        <Label>Time in seconds</Label>
        <Slider.Output />
        <Slider.Track>
          <Slider.Fill />
          <Slider.Thumb />
        </Slider.Track>
      </Slider>
      <Transcript currentTime={time()} onSeek={(start) => time.set(start)}>
        <Transcript.Turn speaker={speaker("LB", "Luca")}>
          <Transcript.Word start={0}>Sofia,</Transcript.Word> <Transcript.Word start={0.5}>when</Transcript.Word>{" "}
          <Transcript.Word start={1}>is</Transcript.Word> <Transcript.Word start={1.5}>the</Transcript.Word>{" "}
          <Transcript.Word start={2}>delivery?</Transcript.Word>
        </Transcript.Turn>
        <Transcript.Turn speaker={speaker("SM", "Sofia")}>
          <Transcript.Word start={3.5}>It</Transcript.Word> <Transcript.Word start={4}>comes</Transcript.Word> <Transcript.Word start={4.5}>on</Transcript.Word>{" "}
          <Transcript.Word start={5}>Friday.</Transcript.Word>
        </Transcript.Turn>
      </Transcript>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <OwnPlayer />
    </div>
  );
}

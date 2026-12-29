import { signal } from "@rivetjs/reactivity";
import { Transcript } from "@rivetjs/ui/transcript";

export const head = { title: "Transcript: Tailwind CSS" };

// #region demo
const words = "Sign-in is moved to sessions and the tests pass.".split(" ").map((text, i) => ({ text, start: i * 0.4, speaker: "Maya" }));

export function CustomStyles() {
  const time = signal(1.3);
  return (
    <Transcript
      class="max-w-sm font-serif text-xl [&_[data-active]]:bg-transparent [&_[data-active]]:underline [&_[data-active]]:decoration-accent [&_[data-active]]:decoration-2 [&_[data-active]]:underline-offset-4"
      words={words}
      currentTime={time()}
      onSeek={time.set}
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

import { TvRemote } from "@rivetjs/ui/tv-remote";

export const head = { title: "TvRemote: States" };

// #region demo
export function States() {
  const send = () => {};
  return (
    <div class="flex w-full max-w-sm flex-col gap-8">
      <TvRemote id="off" name="Off" value={false} onPowerChange={send} volume={0.3} />
      <TvRemote id="asked" name="Asked" value={false} asked={true} onPowerChange={send} volume={0.3} />
      <TvRemote id="lost" name="No answer" value={true} isUnanswered onPowerChange={send} volume={0.3} />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <States />
    </div>
  );
}

import { ClimateDial } from "@rivetjs/ui/climate-dial";

export const head = { title: "ClimateDial: States" };

// #region demo
export function States() {
  return (
    <div class="grid w-full max-w-3xl gap-4 sm:grid-cols-2">
      <ClimateDial id="cold" label="Too cold" defaultValue={21} room={17.5} minutesLeft={75} />
      <ClimateDial id="warm" label="Too warm" defaultValue={21} room={26} />
      <ClimateDial id="asked" label="Asked, not set yet" value={19} asked={23} room={19} />
      <ClimateDial id="lost" label="No answer" value={19} room={19} isUnanswered onRetry={() => {}} />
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

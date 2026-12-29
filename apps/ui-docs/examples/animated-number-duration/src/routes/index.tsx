import { signal } from "@rivetjs/reactivity";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Button } from "@rivetjs/ui/button";

export const head = { title: "AnimatedNumber: Custom Text" };

// #region demo
const duration = (minutes: number) => `${Math.floor(minutes / 60)} h ${minutes % 60} min`;

export function Ride() {
  const minutes = signal(119);
  return (
    <div class="grid justify-items-center gap-6">
      <AnimatedNumber id="ride" class="text-4xl font-semibold" value={minutes} formatText={duration} />
      <Button id="more" variant="secondary" onPress={() => minutes.set(minutes() + 1)}>
        One minute later
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Ride />
    </div>
  );
}

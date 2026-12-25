import { signal } from "@rivetjs/reactivity";
import { Aurora } from "@rivetjs/ui/aurora";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";

export const head = { title: "Aurora: Looks and Pause" };

// #region demo
/** Thin scan lines: every third row stays dark. */
const lines = (strength: number, _x: number, y: number) => (y % 3 ? strength : 0);

function Looks() {
  const isPaused = signal(false);
  return (
    <div class="flex w-full max-w-2xl flex-col items-start gap-4">
      <div class="grid w-full  gap-4 sm:grid-cols-2">
        <Card id="glow" class="min-h-44">
          <Aurora look="glow" motion="rotate" isPaused={isPaused()} />
          <Card.Header>
            <Card.Title>Glow</Card.Title>
          </Card.Header>
        </Card>
        <Card id="dither" class="min-h-44">
          <Aurora look="dither" motion="rotate" palette="ocean" isPaused={isPaused()} />
          <Card.Header>
            <Card.Title>Dither</Card.Title>
          </Card.Header>
        </Card>
        <Card id="pixel" class="min-h-44">
          <Aurora look="pixel" motion="rotate" palette="ember" isPaused={isPaused()} />
          <Card.Header>
            <Card.Title>Pixel</Card.Title>
          </Card.Header>
        </Card>
        <Card id="own" class="min-h-44">
          <Aurora look={lines} motion="rotate" palette="brand" isPaused={isPaused()} />
          <Card.Header>
            <Card.Title>Your own function</Card.Title>
          </Card.Header>
        </Card>
      </div>
      <Button id="pause" size="sm" variant="secondary" onPress={() => isPaused.set(!isPaused())}>
        {isPaused() ? "Play motion" : "Pause motion"}
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Looks />
    </div>
  );
}

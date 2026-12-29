import { Card } from "@rivetjs/ui/card";
import { Veil } from "@rivetjs/ui/veil";

export const head = { title: "Veil: Clear Side" };

// #region demo
// `isPaused` from the start: still pictures, so no pause button is needed.
function Fade() {
  return (
    <div class="grid w-full max-w-3xl gap-4 sm:grid-cols-2">
      <Card id="top" class="min-h-64">
        <Veil fade="top" isPaused />
        <Card.Header>
          <Card.Title>Text at the top</Card.Title>
          <p class="text-sm">The first third of the card stays clear.</p>
        </Card.Header>
      </Card>
      <Card id="bottom" class="min-h-64 justify-end">
        <Veil fade="bottom" isPaused />
        <Card.Header>
          <Card.Title>Text at the bottom</Card.Title>
          <p class="text-sm">The last third of the card stays clear.</p>
        </Card.Header>
      </Card>
      <Card id="full" class="min-h-64 items-center justify-center text-center sm:col-span-2">
        <Veil fade="none" intensity={0.35} isPaused />
        <Card.Header>
          <Card.Title>Text over the whole field</Card.Title>
          <p class="text-sm">No clear side, but about a third of the strength.</p>
        </Card.Header>
      </Card>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Fade />
    </div>
  );
}

import { Card } from "@rivetjs/ui/card";
import { Spotlight } from "@rivetjs/ui/spotlight";

export const head = { title: "Spotlight: Looks" };

// #region demo
function Looks() {
  return (
    <div class="grid w-full max-w-2xl gap-4 sm:grid-cols-2">
      <Card id="glow" class="min-h-44">
        <Spotlight palette="ocean" />
        <Card.Header>
          <Card.Title>Glow, ocean</Card.Title>
        </Card.Header>
      </Card>
      <Card id="dither" class="min-h-44">
        <Spotlight look="dither" />
        <Card.Header>
          <Card.Title>Dither</Card.Title>
        </Card.Header>
      </Card>
      <Card id="pixel" class="min-h-44">
        <Spotlight look="pixel" palette="ember" />
        <Card.Header>
          <Card.Title>Pixel, ember</Card.Title>
        </Card.Header>
      </Card>
      <Card id="own" class="min-h-44">
        <Spotlight palette={["var(--accent)", "oklch(0.75 0.15 200)"]} size={1.6} />
        <Card.Header>
          <Card.Title>Your colours, wider</Card.Title>
        </Card.Header>
      </Card>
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

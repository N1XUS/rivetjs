import { Card } from "@rivetjs/ui/card";
import { GlowLine } from "@rivetjs/ui/glow-line";

export const head = { title: "GlowLine: Looks" };

// #region demo
function Looks() {
  return (
    <div class="grid w-full max-w-sm gap-4 ">
      <Card id="dither">
        <GlowLine />
        <Card.Header>
          <Card.Title>Dither, travelling</Card.Title>
        </Card.Header>
      </Card>
      <Card id="pixel">
        <GlowLine look="pixel" motion="pulse" palette="ember" size={1.5} />
        <Card.Header>
          <Card.Title>Pixel, pulsing, taller halo</Card.Title>
        </Card.Header>
      </Card>
      <Card id="glow">
        <GlowLine look="glow" motion="none" palette="ocean" size={2} />
        <Card.Header>
          <Card.Title>Glow, still</Card.Title>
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

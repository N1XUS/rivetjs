import { BorderBeam } from "@rivetjs/ui/border-beam";
import { Card } from "@rivetjs/ui/card";

export const head = { title: "BorderBeam: Looks" };

// #region demo
/** Diagonal stripes: a cell lights up when its strength beats its place in the stripe. */
const stripes = (strength: number, x: number, y: number) => (((x + y) % 4) / 4 < strength ? 0.9 : 0);

function Looks() {
  return (
    <div class="grid w-full max-w-2xl gap-4 sm:grid-cols-2">
      <Card id="dither">
        <BorderBeam look="dither" />
        <Card.Header>
          <Card.Title>Dither</Card.Title>
          <Card.Description>Fine dots, denser at the edge.</Card.Description>
        </Card.Header>
      </Card>
      <Card id="pixel">
        <BorderBeam look="pixel" />
        <Card.Header>
          <Card.Title>Pixel</Card.Title>
          <Card.Description>Small squares in a few steps.</Card.Description>
        </Card.Header>
      </Card>
      <Card id="glow">
        <BorderBeam look="glow" />
        <Card.Header>
          <Card.Title>Glow</Card.Title>
          <Card.Description>Soft light, CSS alone.</Card.Description>
        </Card.Header>
      </Card>
      <Card id="line">
        <BorderBeam look="line" />
        <Card.Header>
          <Card.Title>Line</Card.Title>
          <Card.Description>One crisp ring that turns.</Card.Description>
        </Card.Header>
      </Card>
      <Card id="own">
        <BorderBeam look={stripes} />
        <Card.Header>
          <Card.Title>Your own</Card.Title>
          <Card.Description>A function decides each cell.</Card.Description>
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

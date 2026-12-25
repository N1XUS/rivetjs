import { BorderBeam } from "@rivetjs/ui/border-beam";
import { Card } from "@rivetjs/ui/card";

export const head = { title: "BorderBeam: Glow" };

// #region demo
function Glow() {
  return (
    <div class="grid w-full max-w-sm gap-6">
      <Card id="rotate">
        <BorderBeam look="glow" />
        <Card.Header>
          <Card.Title>Rotate</Card.Title>
          <Card.Description>Two lights chase each other along the edge.</Card.Description>
        </Card.Header>
      </Card>
      <Card id="pulse">
        <BorderBeam look="glow" motion="pulse" />
        <Card.Header>
          <Card.Title>Pulse</Card.Title>
          <Card.Description>The whole edge breathes.</Card.Description>
        </Card.Header>
      </Card>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Glow />
    </div>
  );
}

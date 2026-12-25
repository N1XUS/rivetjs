import { BorderBeam } from "@rivetjs/ui/border-beam";
import { Card } from "@rivetjs/ui/card";

export const head = { title: "BorderBeam: Usage" };

// #region demo
function Basic() {
  return (
    <Card id="deploy" class="w-full max-w-sm">
      <BorderBeam />
      <Card.Header>
        <Card.Title>Deploying to production</Card.Title>
        <Card.Description>Build 4812 is rolling out to 6 servers. This usually takes two minutes.</Card.Description>
      </Card.Header>
    </Card>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Basic />
    </div>
  );
}

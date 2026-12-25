import { Card } from "@rivetjs/ui/card";
import { DotMatrix } from "@rivetjs/ui/dot-matrix";

export const head = { title: "DotMatrix: Usage" };

// #region demo
function Basic() {
  return (
    <Card id="memo" class="min-h-52 w-full max-w-sm">
      <DotMatrix />
      <Card.Header>
        <Card.Title>Voice memo</Card.Title>
        <Card.Description>Ready to record. Memos stay on this device.</Card.Description>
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

import { Card } from "@rivetjs/ui/card";
import { GlowLine } from "@rivetjs/ui/glow-line";

export const head = { title: "GlowLine: Usage" };

// #region demo
function Basic() {
  return (
    <Card id="backup" class="w-full max-w-sm">
      <GlowLine />
      <Card.Header>
        <Card.Title>Backing up your library</Card.Title>
        <Card.Description>Large folders take a few minutes.</Card.Description>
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

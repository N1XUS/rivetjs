import { Aurora } from "@rivetjs/ui/aurora";
import { Card } from "@rivetjs/ui/card";

export const head = { title: "Aurora: Usage" };

// #region demo
function Basic() {
  return (
    <Card id="session" class="min-h-52 w-full max-w-sm">
      <Aurora />
      <Card.Header>
        <Card.Title>Reading session</Card.Title>
        <Card.Description>Chapter 7 of 24. Pick up where you stopped last night.</Card.Description>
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

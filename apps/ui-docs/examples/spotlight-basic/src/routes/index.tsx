import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { Spotlight } from "@rivetjs/ui/spotlight";

export const head = { title: "Spotlight: Usage" };

// #region demo
function Basic() {
  return (
    <Card id="plan" class="w-full max-w-md gap-6">
      <Spotlight />
      <Card.Header>
        <Card.Title>Team plan</Card.Title>
        <Card.Description>Shared projects, 10 seats and a year of history.</Card.Description>
      </Card.Header>
      <Card.Content>
        <p class="text-3xl font-semibold tabular-nums">
          $24 <span class="text-sm font-normal">per month</span>
        </p>
      </Card.Content>
      <Card.Footer>
        <Button>Choose Team</Button>
      </Card.Footer>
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

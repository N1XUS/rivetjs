// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/card/horizontal.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { CloseButton } from "@rivetjs/ui/close-button";
import cherriesImage from "../assets/cherries.jpg?image";

export const head = { title: "Card: Horizontal Layout" };

// #region demo
export function Horizontal() {
  return (
    <Card class="w-full items-stretch md:flex-row">
      <div class="relative h-[140px] w-full shrink-0 overflow-hidden rounded-2xl sm:h-[120px] sm:w-[120px]">
        <img
          alt="Cherries"
          class="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover select-none"
          loading="lazy"
          src={cherriesImage.src}
        />
      </div>
      <div class="flex flex-1 flex-col gap-3">
        <Card.Header class="gap-1">
          <Card.Title class="pe-8">Pick your own cherries</Card.Title>
          <Card.Description>The orchard on Mill Lane is open on Saturday from 9:00. Baskets are at the gate, you pay by weight.</Card.Description>
          <CloseButton aria-label="Close banner" class="absolute end-3 top-3" />
        </Card.Header>
        <Card.Footer class="mt-auto flex w-full flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex flex-col">
            <span class="text-sm font-medium text-foreground">10 places left</span>
            <span class="text-xs text-muted">Book until October 10</span>
          </div>
          <Button class="w-full sm:w-auto">Book a place</Button>
        </Card.Footer>
      </div>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <Horizontal />
    </div>
  );
}

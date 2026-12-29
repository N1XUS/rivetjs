import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { TicketStub } from "@rivetjs/ui/ticket-stub";

export const head = { title: "TicketStub: Controlled" };

// #region demo
export function Door() {
  const isInside = signal(false);
  return (
    <section class="grid w-full justify-items-center gap-6">
      <TicketStub isTorn={isInside}>
        <TicketStub.Main class="p-5 pb-8">
          <h2 class="text-lg font-semibold">Museum of Tides</h2>
          <p class="text-sm text-muted">Any day in June</p>
        </TicketStub.Main>
        <TicketStub.Stub>Tear at the door</TicketStub.Stub>
      </TicketStub>
      <Button id="scan" variant="secondary" onPress={() => isInside.set(!isInside())}>
        {isInside() ? "New ticket" : "Scan at the door"}
      </Button>
      <p id="count" class="text-sm text-muted">
        {isInside() ? "1 guest inside" : "Nobody inside"}
      </p>
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Door />
    </div>
  );
}

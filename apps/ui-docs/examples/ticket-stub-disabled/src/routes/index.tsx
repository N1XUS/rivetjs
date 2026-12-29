import { TicketStub } from "@rivetjs/ui/ticket-stub";

export const head = { title: "TicketStub: Disabled" };

// #region demo
export function NotYet() {
  return (
    <TicketStub isDisabled>
      <TicketStub.Main class="p-5 pb-8">
        <h2 class="text-lg font-semibold">Low Tide, live</h2>
        <p class="text-sm text-muted">The Boathouse, Sat 9 May</p>
        <p class="mt-6 text-sm">Row 4, seat 12</p>
      </TicketStub.Main>
      <TicketStub.Stub>Doors open at 19:00</TicketStub.Stub>
    </TicketStub>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <NotYet />
    </div>
  );
}

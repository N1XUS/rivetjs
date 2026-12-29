import { Icon } from "@rivetjs/kit/icon";
import { TicketStub } from "@rivetjs/ui/ticket-stub";
import { Coffee } from "lucide";

export const head = { title: "TicketStub: Custom stamp" };

// #region demo
export function Voucher() {
  return (
    <TicketStub labels={{ used: "Coffee served" }}>
      <TicketStub.Main class="p-5 pb-16">
        <h2 class="text-lg font-semibold">Coffee on the house</h2>
        <p class="text-sm text-muted">Any size, at the bar</p>
        <TicketStub.Stamp class="grid size-24 place-items-center content-center gap-0.5 rounded-full border-2 p-0 text-xs text-danger-soft-foreground">
          <Icon class="size-6" icon={Coffee} />
          Served
          <span class="font-normal">14 June</span>
        </TicketStub.Stamp>
      </TicketStub.Main>
      <TicketStub.Stub>Tear at the bar</TicketStub.Stub>
    </TicketStub>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Voucher />
    </div>
  );
}

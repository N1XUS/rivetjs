import { TicketStub } from "@rivetjs/ui/ticket-stub";

export const head = { title: "TicketStub: Tailwind CSS" };

// #region demo
export function CustomStyles() {
  return (
    <TicketStub class="max-w-80 [--ticket-stub-background:var(--accent-soft)] [--ticket-stub-hole:7px] [--ticket-stub-pitch:28px] [--ticket-stub-radius:4px]">
      <TicketStub.Main class="p-6 pb-10 font-mono">
        <p class="text-xs uppercase">Ferry, one way</p>
        <p class="mt-4 text-2xl font-bold">SKY 07:40</p>
        <TicketStub.Stamp class="rounded-none text-base tracking-widest text-accent-soft-foreground uppercase" />
      </TicketStub.Main>
      <TicketStub.Stub class="justify-center font-mono text-xs uppercase">Tear here</TicketStub.Stub>
    </TicketStub>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomStyles />
    </div>
  );
}

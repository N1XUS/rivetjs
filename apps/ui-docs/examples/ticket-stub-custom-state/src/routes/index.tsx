import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Chip } from "@rivetjs/ui/chip";
import { TicketStub, useTicketStub } from "@rivetjs/ui/ticket-stub";
import type { TicketStubState } from "@rivetjs/ui/ticket-stub";

export const head = { title: "TicketStub: State outside" };

// #region demo
const WORDS = { whole: "Valid today", waiting: "Checking…", used: "Welcome aboard", failed: "Refused" } as const;

function NewTicket() {
  const { state, reset } = useTicketStub();
  return (
    <Button id="again" size="sm" variant="tertiary" class={state() === "used" ? "" : "invisible"} onPress={reset}>
      New ticket
    </Button>
  );
}

export function Pier() {
  const state = signal<TicketStubState>("whole");
  let tries = 0;
  const check = async () => {
    await new Promise((resolve) => setTimeout(resolve, 900));
    if (tries++ === 0) throw new Error("Gate 3 is closed. Go to gate 4.");
  };
  return (
    <section class="grid w-full justify-items-center gap-6">
      <Chip id="state" color={state() === "failed" ? "danger" : state() === "used" ? "success" : "default"}>
        {WORDS[state()]}
      </Chip>
      <TicketStub labels={{ failed: (error) => (error as Error).message }} onStateChange={(next) => state.set(next)} onTear={check}>
        <TicketStub.Main class="flex items-start justify-between p-5 pb-16">
          <span>
            <span class="block text-lg font-semibold">Harbour cruise</span>
            <span class="text-sm text-muted">Sun 15 June, 11:00</span>
          </span>
          <NewTicket />
        </TicketStub.Main>
        <TicketStub.Stub>Tear at the pier</TicketStub.Stub>
      </TicketStub>
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Pier />
    </div>
  );
}

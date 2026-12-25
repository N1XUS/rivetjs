import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { TicketStub } from "@rivetjs/ui/ticket-stub";

import ember from "../../../_assets/cover-ember.jpg";

export const head = { title: "TicketStub: Usage" };

// #region demo
/** Widths of the lines of a code. */
const CODE = [3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 3, 1, 2, 4, 1, 2];

export function Concert() {
  const isTorn = signal(false);
  return (
    <section class="grid w-full justify-items-center gap-8">
      <TicketStub id="ticket" isTorn={isTorn}>
        <TicketStub.Main>
          <img src={ember} alt="" class="h-30 w-full object-cover" />
          <div class="grid grid-cols-[1fr_auto] gap-x-3 px-4 pt-3.5 pb-5 text-sm">
            <h2 class="text-base font-semibold">Low Tide, live</h2>
            <span class="leading-6 text-muted">20:00</span>
            <p class="text-muted">
              The Boathouse
              <br />
              Sat 9 May
            </p>
          </div>
        </TicketStub.Main>
        <TicketStub.Stub>
          <span>
            <span class="block font-semibold">Tear to enter</span>
            <span class="text-muted">Row 4, seat 12</span>
          </span>
          <span aria-hidden="true" class="flex h-12 gap-0.5">
            {CODE.map((width) => (
              <span class="bg-foreground" style={{ width: `${width}px` }} />
            ))}
          </span>
        </TicketStub.Stub>
      </TicketStub>
      <Button id="again" variant="tertiary" class={isTorn() ? "" : "invisible"} onPress={() => isTorn.set(false)}>
        New ticket
      </Button>
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="grid min-h-dvh place-items-center overflow-hidden p-4">
      <Concert />
    </div>
  );
}

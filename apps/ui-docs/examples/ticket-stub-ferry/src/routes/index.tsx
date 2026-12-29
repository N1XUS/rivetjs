import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Switch } from "@rivetjs/ui/switch";
import { TicketStub } from "@rivetjs/ui/ticket-stub";
import { ArrowRight, Ship } from "lucide";

export const head = { title: "TicketStub: Ask before the stamp" };

// #region demo
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function Ferry() {
  const isOnline = signal(false);
  const board = async () => {
    await wait(1200);
    if (!isOnline()) throw new Error("offline");
  };
  return (
    <section class="grid w-full justify-items-center gap-6">
      <TicketStub id="ferry" labels={{ used: "On board", failed: "No connection. Your ticket is still good." }} onTear={board}>
        <TicketStub.Main class="p-5 pb-7">
          <p class="flex items-center gap-2 text-sm text-muted">
            <Icon icon={Ship} size={16} /> Morning boat
          </p>
          <h2 class="mt-6 flex items-center gap-2 text-2xl font-semibold">
            Skye <Icon icon={ArrowRight} size={20} /> Mallaig
          </h2>
          <p class="mt-1 text-sm text-muted">Fri 14 June, 07:40</p>
          <p class="mt-6 text-sm">
            1 adult
            <br />1 bicycle
          </p>
        </TicketStub.Main>
        <TicketStub.Stub>
          <span>
            <span class="block font-semibold">Tear at the ramp</span>
            <span class="text-muted">Gate 2, lane B</span>
          </span>
        </TicketStub.Stub>
      </TicketStub>
      <Switch id="online" isSelected={isOnline()} onChange={(next) => isOnline.set(next)}>
        <Switch.Content>
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
          Connection
        </Switch.Content>
      </Switch>
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="grid min-h-dvh place-items-center overflow-hidden p-4">
      <Ferry />
    </div>
  );
}

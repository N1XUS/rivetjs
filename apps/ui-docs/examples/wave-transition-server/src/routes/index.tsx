import { onCleanup, signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { BorderBeam } from "@rivetjs/ui/border-beam";
import { Spinner } from "@rivetjs/ui/spinner";
import { WaveTransition } from "@rivetjs/ui/wave-transition";
import { CalendarCheck, UtensilsCrossed } from "lucide";

export const head = { title: "WaveTransition: Wait for the server" };

// #region demo
function Booking() {
  const isBooked = signal(false);
  const isSending = signal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(timer));

  // The state does not change here, so the content springs back. It changes when the answer is in.
  const send = (next: boolean) => {
    isSending.set(true);
    timer = setTimeout(() => {
      isBooked.set(next);
      isSending.set(false);
    }, 1600);
  };

  return (
    <div class="relative w-72 rounded-3xl">
      <WaveTransition id="order" isActive={isBooked()} onChange={send}>
        <WaveTransition.Content>
          <WaveTransition.From class="flex flex-col gap-1 p-6">
            <Icon icon={UtensilsCrossed} size={24} class="mb-3 text-muted" aria-hidden="true" />
            <h2 class="text-xl font-medium">Table for four</h2>
            <p class="text-sm text-muted">Friday, 19:30, by the window. The kitchen closes at 22:00.</p>
          </WaveTransition.From>
          <WaveTransition.To class="flex flex-col gap-1 p-6">
            <Icon icon={CalendarCheck} size={24} class="mb-3 text-success-soft-foreground" aria-hidden="true" />
            <h2 class="text-xl font-medium">See you on Friday</h2>
            <p class="text-sm text-muted">19:30, table 12. We hold it for 15 minutes.</p>
          </WaveTransition.To>
        </WaveTransition.Content>
        <WaveTransition.Trigger id="order-button" isPending={isSending()}>
          {isSending() ? <Spinner aria-label="Sending" color="current" size="sm" /> : null}
          {isBooked() ? "Cancel the booking" : "Book the table"}
        </WaveTransition.Trigger>
      </WaveTransition>
      {/* Above the card, because the views have their own background. */}
      <BorderBeam class="z-1" isActive={isSending()} look="glow" size={0.5} />
      <p id="order-status" class="sr-only" role="status">
        {isBooked() ? "The table is booked." : ""}
      </p>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Booking />
    </div>
  );
}

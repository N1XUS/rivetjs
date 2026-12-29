import { OrderTracker } from "@rivetjs/ui/order-tracker";

export const head = { title: "OrderTracker: Tailwind CSS" };

// #region demo
export function CustomStyles() {
  return (
    <OrderTracker
      class="w-full max-w-sm rounded-3xl bg-surface p-6 shadow-surface [--order-color:var(--success)] [--order-tile:40px] [--order-window:12px]"
      steps={[
        { id: "packed", label: "Packed" },
        { id: "sent", label: "Sent" },
        { id: "near", label: "Nearby" },
        { id: "home", label: "Home" },
      ]}
      step="near"
      title="Nearby"
      detail={(window) => `${window}, 4 stops before you`}
      window={["2026-12-29T13:35:00+01:00", "2026-12-29T14:30:00+01:00"]}
      promised={["2026-12-29T12:00:00+01:00", "2026-12-29T17:00:00+01:00"]}
      notes={[
        { time: "2026-12-29T13:10:00+01:00", text: "In the van with Jonas" },
        { time: "2026-12-29T07:10:00+01:00", text: "Left the warehouse" },
      ]}
      timeZone="Europe/Berlin"
    >
      <OrderTracker.Header>
        <OrderTracker.Title class="text-base" />
        <OrderTracker.Detail class="font-mono text-xs" />
      </OrderTracker.Header>
      <OrderTracker.Road />
      <OrderTracker.Window />
      <OrderTracker.Notes count={2} class="border-t border-separator pt-4" />
    </OrderTracker>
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

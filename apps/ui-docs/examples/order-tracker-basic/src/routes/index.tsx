import { OrderTracker } from "@rivetjs/ui/order-tracker";

export const head = { title: "OrderTracker: Usage" };

// #region demo
export function Order() {
  return (
    <OrderTracker
      class="w-full max-w-sm"
      steps={[
        { id: "packed", label: "Packed" },
        { id: "sent", label: "Sent" },
        { id: "near", label: "Nearby" },
        { id: "home", label: "Home" },
      ]}
      step="sent"
      title="On the way"
      detail={(window) => `Tuesday, ${window}`}
      window={["2026-12-29T12:35:00+01:00", "2026-12-29T15:55:00+01:00"]}
      promised={["2026-12-29T12:00:00+01:00", "2026-12-29T17:00:00+01:00"]}
      notes={[
        { time: "2026-12-29T07:10:00+01:00", text: "Left the warehouse" },
        { time: "2026-12-28T21:12:00+01:00", text: "Packed in one parcel" },
        { time: "2026-12-28T20:31:00+01:00", text: "Paid with the card ending 7702" },
      ]}
      timeZone="Europe/Berlin"
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Order />
    </div>
  );
}

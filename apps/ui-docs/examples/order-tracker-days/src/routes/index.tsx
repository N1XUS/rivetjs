import { Card } from "@rivetjs/ui/card";
import { OrderTracker } from "@rivetjs/ui/order-tracker";

import runner from "../../../_assets/shop-runner.jpg?image";

export const head = { title: "OrderTracker: Six stops, days" };

// #region demo
export function Abroad() {
  return (
    <Card class="w-full max-w-sm">
      <OrderTracker
        steps={[
          { id: "packed", label: "Packed" },
          { id: "sent", label: "Sent" },
          { id: "customs", label: "Customs" },
          { id: "country", label: "Arrived" },
          { id: "van", label: "In the van" },
          { id: "home", label: "Home" },
        ]}
        step="customs"
        title="At customs"
        detail={(days) => `${days}, nothing for you to do`}
        window={["2026-12-28T08:00:00+01:00", "2026-12-30T20:00:00+01:00"]}
        promised={["2026-12-27T08:00:00+01:00", "2026-12-31T20:00:00+01:00"]}
        notes={[
          { time: "2026-12-23T16:40:00+01:00", text: "Papers are being checked" },
          { time: "2026-12-22T05:15:00+01:00", text: "Landed in Leipzig" },
          { time: "2026-12-20T18:05:00+01:00", text: "Left the shop in Porto" },
        ]}
        timeZone="Europe/Berlin"
      >
        <OrderTracker.Header />
        <OrderTracker.Road>
          <img src={runner.src} alt="" />
        </OrderTracker.Road>
        <OrderTracker.Window />
        <OrderTracker.Notes />
      </OrderTracker>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Abroad />
    </div>
  );
}

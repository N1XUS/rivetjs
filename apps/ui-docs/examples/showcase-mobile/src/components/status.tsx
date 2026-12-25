import { Icon } from "@rivetjs/kit/icon";
import type { Signal } from "@rivetjs/reactivity";
import { LivePill } from "@rivetjs/ui/live-pill";
import { Check, Ship } from "lucide";
import type { Photo } from "./data.ts";

/** One pill for the whole app: the ferry that comes next, and in between what has just happened. */
export function Status(props: { scene: Signal<string>; sent: Photo[]; onOpenChat: () => void }) {
  return (
    <LivePill id="status" aria-label="Trip" scene={props.scene()} onSceneChange={(next) => props.scene.set(next)}>
      <LivePill.Part pull={{ from: "ferry", to: "ticket" }}>
        <LivePill.Scene name="ferry" label="Ferry at 14:10" to="ticket" pressLabel="Show the ticket" class="px-4">
          <LivePill.Item name="icon">
            <Icon icon={Ship} size={16} />
          </LivePill.Item>
          <LivePill.Item name="what">Ferry</LivePill.Item>
          <LivePill.Item name="time" class="font-semibold tabular-nums">
            14:10
          </LivePill.Item>
        </LivePill.Scene>

        <LivePill.Scene name="ticket" label="Ferry at 14:10, gate 3, seats 41 to 45" class="w-80 flex-col items-stretch gap-4 p-5">
          <div class="flex items-center gap-3">
            <LivePill.Item name="icon" class="grid size-11 place-items-center rounded-full bg-white/15">
              <Icon icon={Ship} size={20} />
            </LivePill.Item>
            <div class="flex-1">
              <LivePill.Item name="what" class="font-medium">
                Ferry to the island
              </LivePill.Item>
              <LivePill.Item name="seats" class="text-white/70">
                Gate 3, seats 41 to 45
              </LivePill.Item>
            </div>
            <LivePill.Item name="time" class="text-2xl leading-8 font-semibold tabular-nums">
              14:10
            </LivePill.Item>
          </div>
          <LivePill.Action name="main" to="ferry">
            Close
          </LivePill.Action>
        </LivePill.Scene>

        <LivePill.Scene name="paid" label="Your share is paid" class="pe-4">
          <LivePill.Item name="icon" class="grid size-7 place-items-center rounded-full bg-success-strong text-success-strong-foreground">
            <Icon icon={Check} size={16} />
          </LivePill.Item>
          <LivePill.Item name="what">Your share is paid</LivePill.Item>
        </LivePill.Scene>

        <LivePill.Scene name="sent" label="Photos sent" onPress={() => props.onOpenChat()} pressLabel="Open the chat" class="pe-4">
          <LivePill.Item name="icon" class="size-7 overflow-hidden rounded-full">
            <img src={props.sent[0]?.src} alt="" class="size-full object-cover" />
          </LivePill.Item>
          <LivePill.Item name="what">{props.sent.length === 1 ? "Photo sent" : `${props.sent.length} photos sent`}</LivePill.Item>
        </LivePill.Scene>
      </LivePill.Part>
    </LivePill>
  );
}

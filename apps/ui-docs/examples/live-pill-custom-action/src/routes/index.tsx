import { Icon } from "@rivetjs/kit/icon";
import { LivePill, useLivePill } from "@rivetjs/ui/live-pill";
import { CarFront, ChevronDown, ChevronUp, Map } from "lucide";

export const head = { title: "LivePill: Links" };

// #region demo
/** Any component inside of the pill can ask which scene shows, and go to another one. */
function Toggle(props: { id: string }) {
  const pill = useLivePill();
  const isOpen = () => pill.scene() === "open";
  return (
    <button
      id={props.id}
      type="button"
      aria-label={isOpen() ? "Less" : "More"}
      class="grid size-9 place-items-center rounded-full bg-default"
      onClick={() => pill.go(isOpen() ? "small" : "open")}
    >
      <Icon icon={props.id === "less" ? ChevronUp : ChevronDown} size={18} />
    </button>
  );
}

export function Links() {
  return (
    <LivePill id="ride-pill" aria-label="Your ride" defaultScene="small">
      <LivePill.Part>
        <LivePill.Scene name="small" label="Your car comes in 3 minutes" href="#ride" pressLabel="Open the ride" class="gap-2 ps-4">
          <LivePill.Item name="lead">
            <Icon icon={CarFront} size={20} />
          </LivePill.Item>
          <LivePill.Item name="title">3 min</LivePill.Item>
          <LivePill.Item name="toggle">
            <Toggle id="more" />
          </LivePill.Item>
        </LivePill.Scene>
        <LivePill.Scene name="open" label="A grey Volvo, 3 minutes away" class="w-80 flex-wrap p-4">
          <LivePill.Item name="lead">
            <Icon icon={CarFront} size={28} />
          </LivePill.Item>
          <LivePill.Item name="title" class="flex-1 text-base font-medium">
            Grey Volvo, 3 min
          </LivePill.Item>
          <LivePill.Item name="toggle">
            <Toggle id="less" />
          </LivePill.Item>
          <LivePill.Action
            name="map"
            color="accent"
            class="w-full"
            icon={<Icon icon={Map} />}
            render={(attributes) => <a {...attributes} id="map" href="#map" />}
          >
            See it on the map
          </LivePill.Action>
        </LivePill.Scene>
      </LivePill.Part>
    </LivePill>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-4 pt-6">
      <Links />
    </div>
  );
}

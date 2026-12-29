import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Show } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { LivePill } from "@rivetjs/ui/live-pill";
import { PhoneOff, Timer } from "lucide";

import mia from "../../../_assets/avatar-person-1.jpg";
import omar from "../../../_assets/avatar-person-3.jpg";

export const head = { title: "LivePill: A Call That Comes In" };

// #region demo
const PEOPLE = [
  { name: "Omar", face: omar },
  { name: "Mia", face: mia },
];

export function LateScene() {
  const scene = signal("timer");
  const calls = signal(0);
  const caller = () => (calls() ? PEOPLE[(calls() - 1) % PEOPLE.length] : undefined);
  return (
    <div class="flex w-full max-w-sm flex-col items-center gap-6">
      <div class="h-24 w-full">
        <LivePill id="phone" aria-label="Status" scene={scene}>
          <LivePill.Part>
            <LivePill.Scene name="timer" label="Pasta, 4 minutes" class="px-4">
              <LivePill.Item name="lead" class="text-warning">
                <Icon icon={Timer} size={20} />
              </LivePill.Item>
              <LivePill.Item name="title">Pasta, 4 min</LivePill.Item>
            </LivePill.Scene>
            <Show when={scene() === "call"}>
              <LivePill.Scene name="call" label={`${caller()?.name} is calling`} class="w-72 p-3">
                <LivePill.Item name="lead" class="size-14 overflow-hidden rounded-full">
                  <img src={caller()?.face} alt="" class="size-full object-cover" />
                </LivePill.Item>
                <LivePill.Item name="title" class="flex-1 text-base font-medium">
                  {caller()?.name}
                </LivePill.Item>
                <LivePill.Action name="end" color="danger" icon={<Icon icon={PhoneOff} />} aria-label="Decline" to="timer" />
              </LivePill.Scene>
            </Show>
          </LivePill.Part>
        </LivePill>
      </div>
      <Button
        id="ring"
        variant="secondary"
        onPress={() => {
          calls.set(calls() + 1);
          scene.set("call");
        }}
      >
        Call me
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-4 pt-6">
      <LateScene />
    </div>
  );
}

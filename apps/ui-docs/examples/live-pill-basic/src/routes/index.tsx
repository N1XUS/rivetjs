import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { LivePill } from "@rivetjs/ui/live-pill";
import { Segment } from "@rivetjs/ui/segment";
import { Bell, BellOff, Pause, Phone, PhoneOff, SkipForward, Timer, X } from "lucide";

import faceImage from "../assets/avatar-person-1.jpg?image";
import coverImage from "../assets/cover-ember.jpg?image";

export const head = { title: "LivePill: Usage" };

// #region demo
export function Basic() {
  const scene = signal("idle");
  return (
    <div class="flex w-full max-w-sm flex-col items-center gap-6">
      <div class="h-32 w-full">
        <LivePill id="pill" aria-label="Status" scene={scene}>
          <LivePill.Part>
            <LivePill.Scene name="idle" label="Notifications on" class="px-4">
              <LivePill.Item name="lead">
                <Icon icon={Bell} size={16} />
              </LivePill.Item>
              <LivePill.Item name="title">All quiet</LivePill.Item>
            </LivePill.Scene>

            <LivePill.Scene name="music" label="Playing Low Sun by Field Notes" class="w-80 p-3">
              <LivePill.Item name="lead" class="size-14 overflow-hidden rounded-3xl">
                <img src={coverImage.src} alt="" class="size-full object-cover" />
              </LivePill.Item>
              <div class="flex-1">
                <LivePill.Item name="title" class="text-base font-medium">
                  Low Sun
                </LivePill.Item>
                <LivePill.Item name="detail" class="text-muted">
                  Field Notes
                </LivePill.Item>
              </div>
              <LivePill.Action name="main" icon={<Icon icon={Pause} />} aria-label="Pause" />
              <LivePill.Action name="next" icon={<Icon icon={SkipForward} />} aria-label="Next song" />
            </LivePill.Scene>

            <LivePill.Scene name="timer" label="Pasta, 4 minutes 12 left" class="gap-4 pe-1.5 ps-4">
              <LivePill.Item name="lead" class="text-warning">
                <Icon icon={Timer} size={20} />
              </LivePill.Item>
              <LivePill.Item name="title">Pasta</LivePill.Item>
              <LivePill.Item name="detail" dir="ltr" class="text-2xl leading-8 font-semibold text-warning tabular-nums">
                4:12
              </LivePill.Item>
              <LivePill.Action name="main" icon={<Icon icon={X} />} aria-label="Stop the timer" to="idle" />
            </LivePill.Scene>

            <LivePill.Scene name="call" label="Maya Lind is calling" class="w-80 p-3">
              <LivePill.Item name="lead" class="size-14 overflow-hidden rounded-full">
                <img src={faceImage.src} alt="" class="size-full object-cover" />
              </LivePill.Item>
              <div class="flex-1">
                <LivePill.Item name="title" class="text-base font-medium">
                  Maya Lind
                </LivePill.Item>
                <LivePill.Item name="detail" class="text-muted">
                  Incoming call
                </LivePill.Item>
              </div>
              <LivePill.Action name="main" color="danger" icon={<Icon icon={PhoneOff} />} aria-label="Decline" to="quiet" />
              <LivePill.Action name="next" color="success" icon={<Icon icon={Phone} />} aria-label="Answer" to="music" />
            </LivePill.Scene>

            <LivePill.Scene name="quiet" label="Notifications off" to="idle" pressLabel="Turn notifications on" class="px-4">
              <LivePill.Item name="lead" class="text-danger">
                <Icon icon={BellOff} size={16} />
              </LivePill.Item>
              <LivePill.Item name="title">Silent</LivePill.Item>
            </LivePill.Scene>
          </LivePill.Part>
        </LivePill>
      </div>
      <Segment aria-label="Scene" selectedKey={scene()} onSelectionChange={(key) => scene.set(String(key))}>
        <Segment.Item id="idle">Idle</Segment.Item>
        <Segment.Item id="music">Music</Segment.Item>
        <Segment.Item id="timer">Timer</Segment.Item>
        <Segment.Item id="call">Call</Segment.Item>
      </Segment>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Basic />
    </div>
  );
}

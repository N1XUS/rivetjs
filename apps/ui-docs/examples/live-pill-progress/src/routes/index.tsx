import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { LivePill } from "@rivetjs/ui/live-pill";
import { ChevronDown } from "lucide";

export const head = { title: "LivePill: Progress of a Pull" };

// #region demo
/** 0 when small, 1 when open: written by the pill while it is pulled. */
const turn = { rotate: "calc(var(--scene-progress, 0) * 180deg)" };

export function Progress() {
  const progress = signal(0);
  return (
    <div class="flex w-full max-w-sm flex-col items-center gap-4">
      <div class="h-40 w-full">
        <LivePill id="upload" aria-label="Upload" defaultScene="small" onProgress={(next) => progress.set(next)}>
          <LivePill.Part pull={{ from: "small", to: "open" }}>
            <LivePill.Scene name="small" label="3 of 12 photos sent" to="open" pressLabel="Show the photos" class="gap-2 px-4">
              <LivePill.Item name="title">3 of 12 photos</LivePill.Item>
              <LivePill.Item name="arrow">
                <Icon icon={ChevronDown} size={18} style={turn} />
              </LivePill.Item>
            </LivePill.Scene>
            <LivePill.Scene name="open" label="3 of 12 photos sent, 2 minutes left" to="small" pressLabel="Hide the photos" class="w-72 flex-wrap p-5">
              <LivePill.Item name="title" class="flex-1 text-base font-medium">
                3 of 12 photos
              </LivePill.Item>
              <LivePill.Item name="arrow">
                <Icon icon={ChevronDown} size={18} style={turn} />
              </LivePill.Item>
              <LivePill.Item name="detail" class="w-full text-muted">
                Two minutes left. You can close the page, the rest is sent later.
              </LivePill.Item>
            </LivePill.Scene>
          </LivePill.Part>
        </LivePill>
      </div>
      <p id="pulled" class="text-sm text-muted tabular-nums">
        Open: {Math.round(Math.min(1, Math.max(0, progress())) * 100)} %
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-4 pt-6">
      <Progress />
    </div>
  );
}

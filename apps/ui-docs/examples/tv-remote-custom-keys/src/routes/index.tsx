import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { TvRemote } from "@rivetjs/ui/tv-remote";
import { Captions, MonitorUp } from "lucide";

export const head = { title: "TvRemote: Custom keys" };

// #region demo
export function Keys() {
  const sent = signal("Nothing yet");
  return (
    <TvRemote id="tv" class="max-w-sm" name="Study TV" onBack={() => sent.set("Back")}>
      <TvRemote.Controls />
      <TvRemote.Keys>
        <TvRemote.BackKey />
        <TvRemote.Key label="Subtitles" onClick={() => sent.set("Subtitles")}>
          <Icon icon={Captions} />
        </TvRemote.Key>
        <TvRemote.Key label="Source" onClick={() => sent.set("HDMI 2")}>
          <Icon icon={MonitorUp} />
        </TvRemote.Key>
      </TvRemote.Keys>
      <TvRemote.Keys>
        <TvRemote.Key label="Channel 1" onClick={() => sent.set("Channel 1")}>
          One
        </TvRemote.Key>
        <TvRemote.Key label="Channel 2" onClick={() => sent.set("Channel 2")}>
          Two
        </TvRemote.Key>
      </TvRemote.Keys>
      <p id="sent" class="text-center text-sm text-muted">
        {sent()}
      </p>
    </TvRemote>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Keys />
    </div>
  );
}

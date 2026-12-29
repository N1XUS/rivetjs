import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { CameraTile } from "@rivetjs/ui/camera-tile";
import { ToggleButton } from "@rivetjs/ui/toggle-button";
import { Siren } from "lucide";

import pine from "../assets/cover-pine.jpg?image";
import { EVENTS, NOW, ZONE } from "../garden.ts";

export const head = { title: "CameraTile: Custom Actions" };

// #region demo
/** How much moved, from yesterday until now, as a recorder keeps it. */
const MOTION = Array.from({ length: 48 }, (_, i) => Math.max(0.05, Math.sin(i * 0.9) * Math.sin(i * 0.23)));
/** Stands for the loudness of a microphone. */
const voice = () => 0.35 + 0.35 * Math.sin(performance.now() / 90) * Math.sin(performance.now() / 370);

export function WithSiren() {
  const isLoud = signal(false);
  const heard = signal("Nobody has talked yet");
  return (
    <CameraTile
      id="gate"
      class="max-w-sm"
      name="Gate"
      now={NOW}
      timeZone={ZONE}
      events={EVENTS}
      motion={MOTION}
      src={pine.src}
      alt="Pine trees behind the garden"
      onTalkStart={() => {}}
      onTalkEnd={() => heard.set("They heard you")}
      talkLevel={voice}
    >
      {(camera) => (
        <>
          <CameraTile.View />
          <CameraTile.Track />
          <CameraTile.Actions>
            <CameraTile.TalkButton />
            <ToggleButton id="siren" class="h-12 rounded-full" variant="default" isSelected={isLoud()} onChange={(next) => isLoud.set(next)}>
              <Icon icon={Siren} />
              Siren
            </ToggleButton>
          </CameraTile.Actions>
          <div id="events" class="flex flex-wrap gap-2">
            {EVENTS.slice(-2)
              .toReversed()
              .map((event) => (
                <Button size="sm" variant="secondary" onPress={() => camera.seek(event.at)}>
                  {event.text}
                </Button>
              ))}
          </div>
          <p id="seen" class="text-sm text-muted">
            {camera.event()?.text ?? heard()}
          </p>
        </>
      )}
    </CameraTile>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <WithSiren />
    </div>
  );
}

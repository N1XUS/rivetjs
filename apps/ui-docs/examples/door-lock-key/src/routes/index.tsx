import { createDevice } from "@rivetjs/cdk/device";
import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { DoorLock } from "@rivetjs/ui/door-lock";
import { Timeline } from "@rivetjs/ui/timeline";
import { KeyRound } from "lucide";

export const head = { title: "DoorLock: Somebody Uses the Key" };

// #region demo
const TIME = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

export function FrontDoor() {
  const door = createDevice({ value: true, send: () => new Promise<void>((resolve) => setTimeout(resolve, 900)) });
  const log = signal([
    { id: 2, time: "08:15", text: "Locked with the key" },
    { id: 1, time: "08:14", text: "Unlocked from this screen" },
  ]);
  const add = (isLocked: boolean, how: string) => {
    const text = `${isLocked ? "Locked" : "Unlocked"} ${how}`;
    log.set([{ id: log()[0]!.id + 1, time: TIME.format(new Date()), text }, ...log()].slice(0, 4));
  };
  const ask = async (isLocked: boolean) => {
    if (await door.ask(isLocked)) add(isLocked, "from this screen");
  };
  /** In your app the lock sends this by itself. */
  const turnKey = () => {
    const isLocked = !door.value();
    door.report(isLocked);
    add(isLocked, "with the key");
  };
  return (
    <div class="flex w-full max-w-60 flex-col items-center gap-6">
      <DoorLock
        id="door"
        size="sm"
        label="Front door"
        value={door.value}
        asked={door.asked}
        isUnanswered={door.isUnanswered}
        onChange={(isLocked) => void ask(isLocked)}
        onRetry={() => void door.retry()}
      />
      <Button id="key" size="sm" variant="secondary" onPress={turnKey}>
        <Icon icon={KeyRound} />
        Turn the key in the door
      </Button>
      <Timeline id="log" size="sm" density="compact" aria-label="Front door today" class="w-full text-sm">
        <For each={log} by={(entry) => entry.id}>
          {(entry) => (
            <Timeline.Item>
              <Timeline.Content class="flex gap-3">
                <time class="text-muted tabular-nums">{entry().time}</time>
                <span>{entry().text}</span>
              </Timeline.Content>
            </Timeline.Item>
          )}
        </For>
      </Timeline>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <FrontDoor />
    </div>
  );
}

import { signal } from "@rivetjs/reactivity";
import { HoldButton } from "@rivetjs/ui/hold-button";
import { Icon } from "@rivetjs/kit/icon";
import { Archive, Power, Rocket, Send, Trash2 } from "lucide";

export const head = { title: "HoldButton: Colours" };

/** Stands in for your server. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// #region demo
export function Colours() {
  const last = signal("Nothing has happened yet");
  return (
    <div class="flex flex-col items-center gap-4">
      <div id="holds" class="flex max-w-md flex-wrap justify-center gap-3">
        <HoldButton color="default" icon={<Icon icon={Archive} />} hintLabel="Hold to archive" doneLabel="Archived" onHold={() => last.set("Archived")}>
          Archive all
        </HoldButton>
        <HoldButton color="accent" icon={<Icon icon={Send} />} hintLabel="Hold to send" doneLabel="Sent" onHold={() => last.set("Sent to 240 people")}>
          Send to everyone
        </HoldButton>
        <HoldButton
          color="success"
          icon={<Icon icon={Rocket} />}
          hintLabel="Hold to publish"
          doneLabel="Live"
          onHold={async () => {
            await wait(900);
            last.set("The new version is live");
          }}
        >
          Publish
        </HoldButton>
        <HoldButton color="warning" icon={<Icon icon={Power} />} hintLabel="Hold to restart" doneLabel="Restarted" onHold={() => last.set("Restarted")}>
          Restart server
        </HoldButton>
        <HoldButton color="danger" icon={<Icon icon={Trash2} />} hintLabel="Hold to delete" doneLabel="Deleted" onHold={() => last.set("Deleted")}>
          Delete all
        </HoldButton>
      </div>
      <p id="holds-status" class="text-sm text-muted" role="status">
        {last()}
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Colours />
    </div>
  );
}

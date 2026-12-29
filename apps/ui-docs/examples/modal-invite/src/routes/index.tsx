// The dialog waits for the answer, then becomes the new row.
import type { DialogRenderProps } from "@rivetjs/cdk/dialog";
import { attachListMotion } from "@rivetjs/cdk/list-motion";
import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { For, ref, Show } from "@rivetjs/runtime/dom";
import { ActionButton } from "@rivetjs/ui/action-button";
import type { ActionButtonStatus } from "@rivetjs/ui/action-button";
import { Button } from "@rivetjs/ui/button";
import { Input } from "@rivetjs/ui/input";
import { Label } from "@rivetjs/ui/label";
import { Modal } from "@rivetjs/ui/modal";
import { Switch } from "@rivetjs/ui/switch";
import { TextField } from "@rivetjs/ui/textfield";
import { Send, UserPlus } from "lucide";

export const head = { title: "Modal: Invite someone" };

// #region demo
interface Member {
  id: string;
  name: string;
  role: string;
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function Invite() {
  const members = signal<Member[]>([
    { id: "mara", name: "Mara Lind", role: "Owner" },
    { id: "teo", name: "Teo Park", role: "Can edit" },
    { id: "ada", name: "Ada Flores", role: "Can view" },
  ]);
  const email = signal("ivo@example.com");
  const status = signal<ActionButtonStatus>("idle");
  const failsNext = signal(false);
  const list = ref<HTMLUListElement>();
  const isWaiting = () => status() === "pending" || status() === "done";

  async function send(close: DialogRenderProps["close"]) {
    status.set("pending");
    // Your request.
    await pause(1100);
    if (failsNext()) {
      failsNext.set(false);
      return status.set("failed");
    }
    status.set("done");
    // Time to see the tick.
    await pause(600);
    const id = email();
    attachListMotion().before({ rows: list()! });
    members.set([...members(), { id, name: id, role: "Invited" }]);
    close({ into: () => list()?.querySelector(`[data-key="${CSS.escape(id)}"]`) });
  }

  return (
    <div class="w-full max-w-sm rounded-3xl bg-surface p-4 shadow-surface">
      <div class="mb-2 flex items-center justify-between gap-3">
        <h2 class="px-2 text-base font-medium">Harbour team</h2>
        <Modal onOpenChange={(isOpen) => isOpen && status.set("idle")}>
          <Button size="sm">
            <Icon icon={UserPlus} />
            Invite
          </Button>
          <Modal.Content size="xs" isDismissable={!isWaiting()} isKeyboardDismissDisabled={isWaiting()} closeButton={false}>
            {({ close }) => (
              <>
                <Modal.Header>Invite to Harbour</Modal.Header>
                <Modal.Body>
                  <TextField
                    type="email"
                    name="email"
                    autoComplete="off"
                    value={email}
                    isReadOnly={isWaiting()}
                    isInvalid={status() === "failed"}
                    variant="secondary"
                  >
                    <Label>Email</Label>
                    <Input />
                  </TextField>
                  <Show when={() => status() === "failed"}>
                    {() => (
                      <p role="alert" class="pt-2 text-danger-soft-foreground">
                        No connection. The invite was not sent.
                      </p>
                    )}
                  </Show>
                </Modal.Body>
                <Modal.Footer>
                  <Button slot="close" variant="secondary" isDisabled={isWaiting()}>
                    Cancel
                  </Button>
                  <ActionButton icon={<Icon icon={Send} />} status={status()} pendingLabel="Sending" doneLabel="Sent" onPress={() => void send(close)}>
                    Send invite
                  </ActionButton>
                </Modal.Footer>
              </>
            )}
          </Modal.Content>
        </Modal>
      </div>
      <ul ref={list} class="min-h-44">
        <For each={members} by={(member) => member.id}>
          {(member) => (
            <li data-key={member().id} class="flex min-h-11 items-center justify-between gap-3 rounded-xl px-2 text-sm">
              <span class="truncate">{member().name}</span>
              <span class="shrink-0 text-muted">{member().role}</span>
            </li>
          )}
        </For>
      </ul>
      <Switch class="mt-3 px-2" isSelected={failsNext}>
        <Switch.Content>
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
          Next one fails
        </Switch.Content>
      </Switch>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <Invite />
    </div>
  );
}

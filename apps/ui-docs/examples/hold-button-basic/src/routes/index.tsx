import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { EmptyState } from "@rivetjs/ui/empty-state";
import { HoldButton } from "@rivetjs/ui/hold-button";
import { Icon } from "@rivetjs/kit/icon";
import { Trash2 } from "lucide";

export const head = { title: "HoldButton: Usage" };

// #region demo
export function DeleteProject() {
  const isDeleted = signal(false);
  return (
    <Card id="project" class="w-full max-w-sm">
      {isDeleted() ? (
        <EmptyState class="py-6">
          <EmptyState.Header>
            <EmptyState.Title>Harbour is gone</EmptyState.Title>
            <EmptyState.Description>Its backups stay for 30 days.</EmptyState.Description>
          </EmptyState.Header>
          <EmptyState.Content>
            <Button id="restore" variant="secondary" onPress={() => isDeleted.set(false)}>
              Restore
            </Button>
          </EmptyState.Content>
        </EmptyState>
      ) : (
        <>
          <Card.Header>
            <Card.Title>Delete Harbour</Card.Title>
            <Card.Description>14 files and 3 automations go with it. Two people lose their access.</Card.Description>
          </Card.Header>
          <Card.Footer>
            <HoldButton
              isFullWidth
              icon={<Icon icon={Trash2} />}
              hintLabel="Hold to delete"
              doneLabel="Deleted"
              resetAfter={Infinity}
              onHold={() => {
                // The answer stays readable for a moment.
                setTimeout(() => {
                  isDeleted.set(true);
                  // The held button is gone: the keyboard goes on from the way back.
                  requestAnimationFrame(() => document.getElementById("restore")?.focus());
                }, 700);
              }}
            >
              Delete project
            </HoldButton>
          </Card.Footer>
        </>
      )}
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <DeleteProject />
    </div>
  );
}

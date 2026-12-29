// The question comes out of the bin and goes away with the row.
import type { DialogRenderProps } from "@rivetjs/cdk/dialog";
import { attachListMotion } from "@rivetjs/cdk/list-motion";
import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { For, ref, Show } from "@rivetjs/runtime/dom";
import { ActionButton } from "@rivetjs/ui/action-button";
import type { ActionButtonStatus } from "@rivetjs/ui/action-button";
import { AlertDialog } from "@rivetjs/ui/alert-dialog";
import { Button } from "@rivetjs/ui/button";
import { Switch } from "@rivetjs/ui/switch";
import { Trash2 } from "lucide";

export const head = { title: "AlertDialog: Delete a row" };

// #region demo
interface Project {
  id: string;
  name: string;
  files: number;
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function DeleteRow() {
  const projects = signal<Project[]>([
    { id: "harbour", name: "Harbour site", files: 24 },
    { id: "notes", name: "Field notes", files: 8 },
    { id: "gauge", name: "Rain gauge", files: 3 },
  ]);
  const asked = signal<Project | undefined>(undefined);
  const isOpen = signal(false);
  const status = signal<ActionButtonStatus>("idle");
  const failsNext = signal(false);
  const list = ref<HTMLUListElement>();
  const isWaiting = () => status() === "pending" || status() === "done";
  const rowOf = (project: Project | undefined) => list()?.querySelector(`[data-key="${project?.id}"]`);

  function ask(project: Project) {
    asked.set(project);
    status.set("idle");
    isOpen.set(true);
  }

  async function remove(close: DialogRenderProps["close"]) {
    const project = asked();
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
    close({ into: rowOf(project), isRemoved: true });
    attachListMotion().before({ rows: list()! });
    projects.set(projects().filter((one) => one !== project));
  }

  return (
    <div class="w-full max-w-sm rounded-3xl bg-surface p-4 shadow-surface">
      <h2 class="mb-2 px-2 text-base font-medium">Projects</h2>
      <ul ref={list} class="min-h-33">
        <For each={projects} by={(project) => project.id}>
          {(project) => (
            <li data-key={project().id} class="flex min-h-11 items-center gap-3 rounded-xl ps-2 text-sm">
              <span class="grow truncate">{project().name}</span>
              <span class="shrink-0 text-muted">{project().files} files</span>
              <Button isIconOnly size="sm" variant="ghost" aria-label={`Delete ${project().name}`} onPress={() => ask(project())}>
                <Icon icon={Trash2} />
              </Button>
            </li>
          )}
        </For>
      </ul>
      {/* Beside the list, not in a row: it has to outlive the row it deletes. */}
      <AlertDialog.Backdrop isOpen={isOpen} origin={() => rowOf(asked())?.querySelector("button")}>
        <AlertDialog.Container size="xs">
          <AlertDialog.Dialog>
            {({ close }) => (
              <>
                <AlertDialog.Header>
                  <AlertDialog.Heading>Delete {asked()?.name}?</AlertDialog.Heading>
                </AlertDialog.Header>
                <AlertDialog.Body>
                  <p>{asked()?.files} files go with it. Nobody can bring them back.</p>
                  <Show when={() => status() === "failed"}>
                    {() => (
                      <p role="alert" class="pt-2 text-danger-soft-foreground">
                        No connection. Nothing was deleted.
                      </p>
                    )}
                  </Show>
                </AlertDialog.Body>
                <AlertDialog.Footer>
                  <Button slot="close" variant="secondary" isDisabled={isWaiting()}>
                    Keep it
                  </Button>
                  <ActionButton
                    variant="danger"
                    icon={<Icon icon={Trash2} />}
                    status={status()}
                    pendingLabel="Deleting"
                    doneLabel="Deleted"
                    onPress={() => void remove(close)}
                  >
                    Delete
                  </ActionButton>
                </AlertDialog.Footer>
              </>
            )}
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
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
      <DeleteRow />
    </div>
  );
}

// Rivet-authored ContextMenu demo (Rivet addition; feature set scoped from public docs of commercial UI kits, own demo content).
import { signal } from "@rivetjs/reactivity";
import { ContextMenu } from "@rivetjs/ui/context-menu";

export const head = { title: "ContextMenu: Controlled" };

// #region demo
export function Controlled() {
  const open = signal(false);
  return (
    <div id="cm-controlled" class="flex flex-col items-center gap-3">
      <ContextMenu isOpen={open}>
        <ContextMenu.Trigger class="flex h-40 w-72 flex-col items-center justify-center gap-0.5 rounded-2xl border border-dashed border-border text-sm text-muted select-none">
          <span class="font-medium text-foreground">Floor plan.pdf</span>
          <span>Right click or hold</span>
        </ContextMenu.Trigger>
        <ContextMenu.Popover>
          <ContextMenu.Menu aria-label="Floor plan.pdf">
            <ContextMenu.Item id="open" shortcut="command+O">
              Open
            </ContextMenu.Item>
            <ContextMenu.Item id="copy" shortcut="command+C">
              Copy
            </ContextMenu.Item>
            <ContextMenu.Item id="rename" shortcut="command+E">
              Rename
            </ContextMenu.Item>
            <ContextMenu.Separator />
            <ContextMenu.Item id="remove">Remove</ContextMenu.Item>
          </ContextMenu.Menu>
        </ContextMenu.Popover>
      </ContextMenu>
      <p id="cm-controlled-state" class="text-sm text-muted">
        Menu is {() => (open() ? "open" : "closed")}
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Controlled />
    </div>
  );
}

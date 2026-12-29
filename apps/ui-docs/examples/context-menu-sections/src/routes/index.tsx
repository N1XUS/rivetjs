// Rivet-authored ContextMenu demo (Rivet addition; feature set scoped from public docs of commercial UI kits, own demo content).
import { Header } from "@rivetjs/ui/header";
import { ContextMenu } from "@rivetjs/ui/context-menu";

export const head = { title: "ContextMenu: With Sections" };

// #region demo
export function WithSections() {
  return (
    <div id="cm-sections" class="flex flex-col items-center gap-3">
      <ContextMenu>
        <ContextMenu.Trigger class="flex h-40 w-72 flex-col items-center justify-center gap-0.5 rounded-2xl border border-dashed border-border text-sm text-muted select-none">
          <span class="font-medium text-foreground">Floor plans</span>
          <span>Right click or hold</span>
        </ContextMenu.Trigger>
        <ContextMenu.Popover>
          <ContextMenu.Menu aria-label="Actions">
            <ContextMenu.Section>
              <Header>Folder</Header>
              <ContextMenu.Item id="new">New file</ContextMenu.Item>
              <ContextMenu.Item id="rename">Rename</ContextMenu.Item>
            </ContextMenu.Section>
            <ContextMenu.Separator />
            <ContextMenu.Section>
              <Header>Remove</Header>
              <ContextMenu.Item id="delete" variant="danger">
                Delete
              </ContextMenu.Item>
            </ContextMenu.Section>
          </ContextMenu.Menu>
        </ContextMenu.Popover>
      </ContextMenu>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <WithSections />
    </div>
  );
}

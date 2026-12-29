// Dropdown demo: a file, its menu, and the folders it can go to.
import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { Dropdown } from "@rivetjs/ui/dropdown";
import { Separator } from "@rivetjs/ui/separator";
import { Copy, Ellipsis, FileText, Folder, FolderInput, Pencil, Trash2 } from "lucide";

export const head = { title: "Dropdown: Move a File" };

// #region demo
const FOLDERS = ["Reports", "Contracts", "Invoices", "Archive"];

export function MoveFile() {
  const folder = signal("Reports");
  return (
    <div class="flex w-full max-w-sm items-center gap-3 rounded-3xl bg-surface p-3 shadow-surface">
      <span class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-default">
        <Icon icon={FileText} size={20} />
      </span>
      <div class="flex min-w-0 flex-1 flex-col text-sm">
        <span class="truncate font-medium">Third quarter.pdf</span>
        <span class="text-muted">In {folder()}</span>
      </div>
      <Dropdown>
        <Button isIconOnly aria-label="More" variant="ghost">
          <Icon icon={Ellipsis} size={18} />
        </Button>
        <Dropdown.Menu aria-label="Third quarter.pdf" placement="bottom end">
          <Dropdown.Item icon={Pencil} id="rename">
            Rename
          </Dropdown.Item>
          <Dropdown.Item icon={Copy} id="copy">
            Make a copy
          </Dropdown.Item>
          <Dropdown.SubmenuTrigger>
            <Dropdown.Item id="move" textValue="Move to">
              <Icon class="shrink-0 text-muted" icon={FolderInput} size={16} />
              <span>Move to</span>
              <Dropdown.SubmenuIndicator />
            </Dropdown.Item>
            <Dropdown.Menu aria-label="Folders" onAction={(key) => folder.set(String(key))}>
              {FOLDERS.map((name) => (
                <Dropdown.Item icon={Folder} id={name}>
                  {name}
                </Dropdown.Item>
              ))}
            </Dropdown.Menu>
          </Dropdown.SubmenuTrigger>
          <Separator class="my-1" />
          <Dropdown.Item icon={Trash2} id="delete" variant="danger">
            Delete
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6 pt-16">
      <MoveFile />
    </div>
  );
}

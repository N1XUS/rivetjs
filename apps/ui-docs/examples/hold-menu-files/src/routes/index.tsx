import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { HoldMenu } from "@rivetjs/ui/hold-menu";
import { Download, FileImage, FileSpreadsheet, FileText, Pencil, Share } from "lucide";

export const head = { title: "HoldMenu: A press opens, a hold offers" };

// #region demo
const FILES = [
  { id: "lease", name: "Lease 2027.pdf", size: "2.4 MB", edited: "today", icon: FileText },
  { id: "plan", name: "Floor plan.png", size: "860 KB", edited: "on Monday", icon: FileImage },
  { id: "budget", name: "Budget.xlsx", size: "48 KB", edited: "on 3 December", icon: FileSpreadsheet },
];

export function Files() {
  const status = signal("Press a file to open it, hold it for more.");
  return (
    <div class="flex w-full max-w-sm flex-col gap-2">
      {FILES.map((file) => (
        <HoldMenu>
          <HoldMenu.Trigger
            id={`file-${file.id}`}
            class="flex w-full items-center gap-3 rounded-2xl bg-surface p-3 shadow-surface"
            onClick={() => status.set(`Opened ${file.name}`)}
          >
            <span class="grid size-11 shrink-0 place-items-center rounded-sm bg-default">
              <Icon icon={file.icon} size={20} />
            </span>
            <span class="min-w-0">
              <span class="block truncate text-sm font-medium">{file.name}</span>
              <span class="block truncate text-sm text-muted">
                <bdi>{file.size}</bdi>, edited {file.edited}
              </span>
            </span>
          </HoldMenu.Trigger>
          <HoldMenu.Menu aria-label={`Actions for ${file.name}`}>
            <HoldMenu.Item icon={<Icon icon={Pencil} />} onAction={() => status.set(`Renaming ${file.name}`)}>
              Rename
            </HoldMenu.Item>
            <HoldMenu.Item icon={<Icon icon={Share} />} onAction={() => status.set(`Sharing ${file.name}`)}>
              Share
            </HoldMenu.Item>
            <HoldMenu.Item icon={<Icon icon={Download} />} onAction={() => status.set(`Downloading ${file.name}`)}>
              Download
            </HoldMenu.Item>
          </HoldMenu.Menu>
        </HoldMenu>
      ))}
      <p id="files-status" class="pt-2 text-center text-sm text-muted" role="status">
        {status}
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Files />
    </div>
  );
}

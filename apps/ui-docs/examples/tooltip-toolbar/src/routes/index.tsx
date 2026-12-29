// Tooltip demo: the buttons of an editor.
import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { Tooltip } from "@rivetjs/ui/tooltip";
import { Bold, Italic, Link, ListChecks, MessageSquare } from "lucide";

export const head = { title: "Tooltip: Toolbar" };

// #region demo
const TOOLS = [
  { icon: Bold, label: "Bold" },
  { icon: Italic, label: "Italic" },
  { icon: Link, label: "Add a link" },
  { icon: ListChecks, label: "Checklist" },
  { icon: MessageSquare, label: "Leave a comment for the team" },
];

export function TextTools() {
  return (
    <div aria-label="Text" class="flex gap-1 rounded-3xl bg-surface p-1 shadow-surface" role="toolbar">
      {TOOLS.map((tool) => (
        <Tooltip delay={300}>
          <Button isIconOnly aria-label={tool.label} variant="ghost">
            <Icon icon={tool.icon} size={18} />
          </Button>
          <Tooltip.Content>{tool.label}</Tooltip.Content>
        </Tooltip>
      ))}
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <TextTools />
    </div>
  );
}

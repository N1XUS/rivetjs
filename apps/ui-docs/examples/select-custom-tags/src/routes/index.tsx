import { Label } from "@rivetjs/ui/label";
import { ListBox } from "@rivetjs/ui/list-box";
import { Select } from "@rivetjs/ui/select";

export const head = { title: "Select: Custom Tags" };

// #region demo
const LABELS = [
  { id: "design", name: "Design", color: "var(--chart-1)" },
  { id: "bug", name: "Bug", color: "var(--color-danger)" },
  { id: "docs", name: "Docs", color: "var(--color-success)" },
  { id: "release", name: "Release", color: "var(--color-warning)" },
  { id: "research", name: "Research", color: "var(--chart-4)" },
];

const colorOf = (id: string | number) => LABELS.find((label) => label.id === id)?.color;

export function CustomTags() {
  return (
    <Select class="w-[256px]" defaultValue={["design", "docs"]} placeholder="No labels" selectionMode="multiple">
      <Label>Labels</Label>
      <Select.Trigger>
        <Select.Value>
          <Select.Tags renderCount={() => <Select.TagsCount class="bg-accent text-accent-foreground" />}>
            {(tag) => (
              <Select.Tag>
                <span class="size-2 rounded-full" style={{ background: colorOf(tag.key) }} />
                <Select.TagText />
              </Select.Tag>
            )}
          </Select.Tags>
        </Select.Value>
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox selectionMode="multiple">
          {LABELS.map((label) => (
            <ListBox.Item id={label.id} textValue={label.name}>
              <span class="size-2 rounded-full" style={{ background: label.color }} />
              {label.name}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <CustomTags />
    </div>
  );
}

import { BarList } from "@rivetjs/ui/bar-list";

export const head = { title: "BarList: Tailwind CSS" };

// #region demo
export function CustomStyles() {
  return (
    <BarList class="max-w-md gap-2 font-mono [--bar-list-color:var(--success)]" aria-label="Visitors by source" max={20000}>
      <BarList.Item class="border-b border-separator" label="Search" value={18420} />
      <BarList.Item class="border-b border-separator" label="Direct" value={12110} />
      <BarList.Item class="border-b border-separator" label="Newsletter" value={5230}>
        <span class="text-success-soft-foreground">+5,230</span>
      </BarList.Item>
    </BarList>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CustomStyles />
    </div>
  );
}

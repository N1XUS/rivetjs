import { signal } from "@rivetjs/reactivity";
import { BarList } from "@rivetjs/ui/bar-list";

export const head = { title: "BarList: Press a Row" };

// #region demo
export function Countries() {
  const shown = signal("All countries");
  const pick = (label: string) => ({ label, onPress: () => shown.set(label) });
  return (
    <div class="grid w-full max-w-md gap-4">
      <p id="shown" role="status" class="font-medium">
        {shown()}
      </p>
      <BarList
        aria-label="Orders by country"
        items={[
          { ...pick("Germany"), value: 812 },
          { ...pick("Poland"), value: 604 },
          { ...pick("Ukraine"), value: 377 },
          { label: "Full report", value: 1200, href: "https://example.com/orders", linkProps: { target: "_blank", rel: "noreferrer" } },
        ]}
      />
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Countries />
    </div>
  );
}

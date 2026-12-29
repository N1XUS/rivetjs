import { signal } from "@rivetjs/reactivity";
import { SearchField } from "@rivetjs/ui/search-field";

export const head = { title: "SearchField: Cleared" };

// #region demo
export function OrderSearch() {
  const shown = signal("Orders with riva");

  return (
    <div class="flex w-72 flex-col gap-3">
      <SearchField
        fullWidth
        defaultValue="riva"
        label="Orders"
        name="orders"
        placeholder="Name or number"
        onClear={() => shown.set("All orders")}
        onSubmit={(text) => shown.set(`Orders with ${text}`)}
      />
      <p class="px-1 text-sm text-muted" id="shown">
        {shown()}
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-6 [:where(&>*)]:max-w-full">
      <OrderSearch />
    </div>
  );
}

import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { PriceRange } from "@rivetjs/ui/price-range";

export const head = { title: "PriceRange: In a form" };

// #region demo
const COUNTS = [2, 9, 21, 34, 40, 31, 22, 18, 14, 16, 12, 9, 7, 8, 5, 3, 2, 3, 1, 2];

export function Search() {
  const sent = signal("");
  return (
    <Card class="w-full max-w-md">
      <form
        class="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          sent.set(`from=${data.get("from")}&to=${data.get("to")}`);
        }}
      >
        <PriceRange counts={COUNTS} max={20000} step={500} form="bars" currency="USD" fromName="from" toName="to" />
        <div class="flex gap-2">
          <Button type="submit" class="flex-1">
            Search
          </Button>
          <Button type="reset" variant="secondary">
            Reset
          </Button>
        </div>
        <p id="sent" role="status" class="min-h-5 text-center font-mono text-sm text-muted">
          {sent()}
        </p>
      </form>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Search />
    </div>
  );
}

import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { BarList } from "@rivetjs/ui/bar-list";
import { Button } from "@rivetjs/ui/button";
import { Medal } from "lucide";

export const head = { title: "BarList: Custom Row" };

// #region demo
const DAYS = [
  [920, 610, 480, 120],
  [540, 870, 660, 300],
];

export function Ranking() {
  const day = signal(0);
  const pages = () => ["Home", "Guides", "Pricing", "Blog"].map((label, i) => ({ label, value: DAYS[day()]![i]! }));
  return (
    <div class="grid w-full max-w-md justify-items-start gap-4">
      <Button id="next" size="sm" variant="secondary" onPress={() => day.set(1 - day())}>
        {day() === 0 ? "Show today" : "Show yesterday"}
      </Button>
      <BarList aria-label="Views by page" items={pages()}>
        {(page, index) => (
          <BarList.Item
            label={page().label}
            value={page().value}
            icon={index() < 3 ? <Icon icon={Medal} class={["text-warning", "text-muted", "text-danger"][index()]} /> : undefined}
          />
        )}
      </BarList>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Ranking />
    </div>
  );
}

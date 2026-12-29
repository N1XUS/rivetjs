import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { Tour } from "@rivetjs/ui/tour";
import { Search, ShoppingBasket } from "lucide";

export const head = { title: "Tour: Other Languages" };

// #region demo
const STEPS = [
  { target: "#search", title: "חיפוש", text: "לפי שם, צבע או מידה." },
  { target: "#basket", title: "הסל", text: "נשמר עד שתחזרו." },
];
const LABELS = {
  next: "הבא",
  back: "הקודם",
  done: "סיום",
  close: "סגירת הסיור",
  step: (step: number, count: number) => `שלב ${step} מתוך ${count}`,
};

export function Languages() {
  const isTouring = signal(false);
  return (
    <section dir="rtl" lang="he" class="grid w-full max-w-sm justify-items-start gap-6">
      <header class="flex w-full items-center gap-2">
        <h2 class="flex-1 text-xl font-semibold">החנות</h2>
        <Button id="search" isIconOnly variant="tertiary" aria-label="חיפוש">
          <Icon icon={Search} />
        </Button>
        <Button id="basket" isIconOnly variant="tertiary" aria-label="הסל">
          <Icon icon={ShoppingBasket} />
        </Button>
      </header>
      <Button id="start" onPress={() => isTouring.set(true)}>
        סיור קצר
      </Button>
      <Tour dir="rtl" lang="he" labels={LABELS} steps={STEPS} isOpen={isTouring} />
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Languages />
    </div>
  );
}

import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { DeviceTile } from "@rivetjs/ui/device-tile";
import { Coffee, WashingMachine } from "lucide";

export const head = { title: "DeviceTile: Languages" };

// #region demo
const LABELS = { on: "Увімкнено", off: "Вимкнено", unanswered: "Не відповідає", open: (name: string) => `${name}, докладніше`, close: "Закрити" };

const HEBREW = { on: "פועל", off: "כבוי", unanswered: "לא עונה", open: (name: string) => `${name}, פרטים`, close: "סגירה" };

export function RightToLeft() {
  const coffee = signal(false);
  const washing = signal(true);
  return (
    <DeviceTile.Group aria-label="מכשירים" class="max-w-sm" dir="rtl" lang="he">
      <DeviceTile
        id="coffee-he"
        name="מכונת קפה"
        icon={<Icon icon={Coffee} />}
        value={coffee()}
        detail="0.42 קוט״ש היום"
        labels={HEBREW}
        onChange={(next) => coffee.set(next)}
      >
        <DeviceTile.History aria-label="צריכה ביממה" values={[0, 0, 0, 0.2, 1, 0.7, 0, 0.1, 0.5, 0, 0, 0.3]} labels={["0", "6", "12", "עכשיו"]} />
      </DeviceTile>
      <DeviceTile
        id="washing-he"
        name="מכונת כביסה"
        icon={<Icon icon={WashingMachine} />}
        value={washing()}
        progress={0.6}
        status={washing() ? "נותרו 35 דקות" : "הפסקה"}
        labels={HEBREW}
        onChange={(next) => washing.set(next)}
      />
    </DeviceTile.Group>
  );
}

export function Kitchen() {
  const coffee = signal(true);
  const minutes = signal<number | null>(null);
  const washing = signal(true);
  return (
    <DeviceTile.Group aria-label="Пристрої" class="max-w-sm">
      <DeviceTile
        id="coffee"
        name="Кавоварка"
        icon={<Icon icon={Coffee} />}
        value={coffee()}
        detail="Сьогодні 0,42 кВт·год"
        isTimed={minutes() !== null}
        labels={LABELS}
        onChange={(next) => coffee.set(next)}
      >
        <DeviceTile.History aria-label="Споживання за добу" values={[0, 0, 0, 0.2, 1, 0.7, 0, 0.1, 0.5, 0, 0, 0.3]} labels={["0", "6", "12", "Зараз"]} />
        <DeviceTile.Timer
          label={minutes() === null ? "Вимкнути через" : "Вимкнеться сама"}
          locale="uk-UA"
          options={[15, 30, 60, 120]}
          value={minutes()}
          onChange={(next) => minutes.set(next)}
        />
      </DeviceTile>
      <DeviceTile
        id="washing"
        name="Пральна машина"
        icon={<Icon icon={WashingMachine} />}
        value={washing()}
        progress={0.6}
        status={washing() ? "Залишилось 35 хв" : "Пауза"}
        labels={LABELS}
        onChange={(next) => washing.set(next)}
      />
    </DeviceTile.Group>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center flex-col justify-center gap-6 p-4">
      <Kitchen />
      <RightToLeft />
    </div>
  );
}

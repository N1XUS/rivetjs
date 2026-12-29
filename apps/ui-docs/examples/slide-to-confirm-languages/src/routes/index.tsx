import { SlideToConfirm } from "@rivetjs/ui/slide-to-confirm";

export const head = { title: "SlideToConfirm: Other Languages" };

// #region demo
const pay = () => new Promise((resolve) => setTimeout(resolve, 900));

export function Languages() {
  return (
    <SlideToConfirm
      lang="de"
      class="max-w-sm"
      label="Schieben und 48 € zahlen"
      labels={{
        action: "Zahlen",
        waiting: "Bitte warten",
        done: "Bezahlt",
        error: "Fehlgeschlagen. Noch einmal",
        value: (percent, isReady) => (isReady ? "Mit der Eingabetaste bestätigen" : `${percent} Prozent`),
      }}
      onConfirm={pay}
    />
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

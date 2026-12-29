import { DiffReview } from "@rivetjs/ui/diff-review";

import { AFTER, BEFORE } from "../rent.ts";

export const head = { title: "DiffReview: Languages" };

// #region demo
const GERMAN = {
  left: (count: number) => `${count} zu prüfen`,
  settled: (kept: number, total: number) => `${kept} von ${total} behalten`,
  keep: "Behalten",
  undo: "Verwerfen",
  added: "Neu",
  removed: "Entfernt",
  change: (line: number) => `Änderung in Zeile ${line}`,
};

export function German() {
  return <DiffReview class="max-w-md" after={AFTER} before={BEFORE} file="miete.ts" labels={GERMAN} />;
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <German />
    </div>
  );
}

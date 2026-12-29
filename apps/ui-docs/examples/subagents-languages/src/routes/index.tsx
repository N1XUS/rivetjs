import { Subagents } from "@rivetjs/ui/subagents";
import type { SubagentsLabels } from "@rivetjs/ui/subagents";

export const head = { title: "Subagents: Languages" };

// #region demo
const ARABIC: Partial<SubagentsLabels> = {
  running: "المساعدون يعملون",
  done: "انتهى المساعدون",
  count: (done, total) => `${done} من ${total}`,
  statuses: { pending: "لم يبدأ", running: "يعمل", waiting: "ينتظرك", done: "تم", failed: "فشل" },
};

export function Arabic() {
  return (
    <div class="w-full max-w-md" dir="rtl" lang="ar">
      <Subagents
        agents={[
          { id: "flats", name: "الشقق", status: "done", detail: "ثلاث تناسب ميزانيتك" },
          { id: "movers", name: "النقل", status: "running" },
        ]}
        labels={ARABIC}
      />
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Arabic />
    </div>
  );
}

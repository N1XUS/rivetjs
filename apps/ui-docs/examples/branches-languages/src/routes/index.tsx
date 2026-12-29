import { I18nProvider } from "@rivetjs/cdk/i18n-provider";
import { signal } from "@rivetjs/reactivity";
import { Branches } from "@rivetjs/ui/branches";
import type { BranchesBranch, BranchesCommit, BranchesLabels } from "@rivetjs/ui/branches";

export const head = { title: "Branches: Languages" };

// #region demo
const labels: Partial<BranchesLabels> = {
  graph: "التغييرات",
  on: "على",
  undo: "تراجع",
  branchHere: "فرع من هنا",
  copyId: "نسخ المعرّف",
  copied: "تم النسخ",
  open: (count) => (count ? `فروع لم تُدمج بعد: ${count}` : "تم دمج كل شيء"),
  distance: (main, ahead, behind) => `متقدم ${ahead} ومتأخر ${behind} عن ${main}`,
  newBranch: "فرع جديد",
  commit: "حفظ التغييرات",
  catchUp: "تحديث الفرع",
  merge: (main) => `دمج في ${main}`,
};
const branches: BranchesBranch[] = [
  { name: "main", tip: "9f31c07" },
  { name: "photos", tip: "4be82d1" },
];
const start: BranchesCommit[] = [
  { id: "9f31c07", title: "بحث أسرع", description: "نور، قبل ساعتين", branch: "main", parents: ["71d0b3a"] },
  { id: "4be82d1", title: "تحميل الصور لاحقًا", description: "ميكا، قبل ٣ ساعات", branch: "photos", parents: ["b8846fc"] },
  { id: "71d0b3a", title: "إصلاح المنطقة الزمنية", description: "نور، الثلاثاء", branch: "main", parents: ["b8846fc"] },
  { id: "b8846fc", title: "إظهار التأخير", description: "نور، الاثنين", branch: "main", parents: [] },
];

export function Languages() {
  const current = signal("photos");
  const commits = signal<readonly BranchesCommit[]>(start);
  const tips = () => branches.map((branch) => (branch.name === "main" && commits()[0]!.id === "d41f8a2" ? { name: "main", tip: "d41f8a2" } : branch));
  return (
    <I18nProvider locale="ar-EG">
      <div class="w-full max-w-md" dir="rtl" lang="ar">
        <Branches
          branches={tips()}
          commits={commits()}
          current={current()}
          labels={labels}
          repository="ferry-times"
          onCatchUp={() => commits.set([{ ...start[1]!, parents: ["9f31c07"] }, start[0]!, ...start.slice(2)])}
          onMerge={() => {
            commits.set([{ id: "d41f8a2", title: "دمج photos", description: "أنت، الآن", branch: "main", parents: ["9f31c07", "4be82d1"] }, ...commits()]);
            current.set("main");
          }}
          onSwitch={(name) => current.set(name)}
        />
      </div>
    </I18nProvider>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Languages />
    </div>
  );
}

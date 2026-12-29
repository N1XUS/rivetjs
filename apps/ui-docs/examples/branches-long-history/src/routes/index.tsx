import { signal } from "@rivetjs/reactivity";
import { Branches } from "@rivetjs/ui/branches";

import { BRANCHES, COMMITS } from "../commits.ts";

export const head = { title: "Branches: Long History" };

// #region demo
export function LongHistory() {
  const commits = signal(COMMITS);
  const branches = signal(BRANCHES);
  const current = signal("main");
  return (
    <Branches
      class="h-[calc(100dvh-2rem)] max-h-[640px] max-w-xl"
      branches={branches()}
      commits={commits()}
      current={current()}
      repository="ferry-times"
      onCommit={() => {
        const id = crypto.randomUUID();
        commits.set([{ id, title: "Fix a typing mistake", description: "You, now", branch: "main", parents: [branches()[0]!.tip] }, ...commits()]);
        branches.set([{ name: "main", tip: id }, ...branches().slice(1)]);
      }}
      onBranch={(id) => {
        const [tip, name] = [crypto.randomUUID(), `idea-${branches().length}`];
        commits.set([{ id: tip, title: "", branch: name, parents: [id], state: "empty" }, ...commits()]);
        branches.set([...branches(), { name, tip }]);
        current.set(name);
      }}
      onSwitch={(name) => current.set(name)}
    />
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <LongHistory />
    </div>
  );
}

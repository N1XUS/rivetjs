import { DiffReview } from "@rivetjs/ui/diff-review";

export const head = { title: "DiffReview: Long File" };

// #region demo

const STREETS = ["Harbour", "Mill", "Church", "Station", "Garden", "Bridge", "Market", "School", "Forest", "Lake", "Hill", "Tower"];
const file = (rent: string) => STREETS.map((name, i) => `${name} Street: ${name === "Bridge" ? rent : `€${900 + i * 20}`}`).join("\n");
const BEFORE = file("€1,000");
const AFTER = file("€980, with water");

export function LongFile() {
  return <DiffReview class="max-w-md" after={AFTER} before={BEFORE} context={2} file="streets.yml" />;
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <LongFile />
    </div>
  );
}

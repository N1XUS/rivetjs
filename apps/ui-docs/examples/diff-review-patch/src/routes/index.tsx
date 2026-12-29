import { readPatch } from "@rivetjs/cdk/diff-review";
import { DiffReview } from "@rivetjs/ui/diff-review";

export const head = { title: "DiffReview: From a Patch" };

// #region demo
const PATCH = `--- a/src/price.ts
+++ b/src/price.ts
@@ -12,4 +12,4 @@
 export function total(rent: number) {
-  return rent + 80;
+  return rent + costs(rent);
 }
 `;

export function Patch() {
  const [{ file, parts }] = readPatch(PATCH) as [ReturnType<typeof readPatch>[number]];
  return <DiffReview class="max-w-md" file={file} parts={parts} />;
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Patch />
    </div>
  );
}

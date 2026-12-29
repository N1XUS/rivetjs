import { ArtifactCard } from "@rivetjs/ui/artifact-card";

export const head = { title: "ArtifactCard: Usage" };

// #region demo
function Basic() {
  return (
    <ArtifactCard.Frame class="flex h-[32rem] w-full max-w-md flex-col gap-3 rounded-3xl bg-background p-4">
      <p class="leading-6">Here is a plan for the move, day by day.</p>
      <ArtifactCard title="Moving plan" description="Document, 1 page">
        <ArtifactCard.Head />
        <ArtifactCard.Open />
        <ArtifactCard.Actions />
        <ArtifactCard.Body>
          <section class="mb-4">
            <h3 class="font-semibold">Two weeks before</h3>
            <p class="text-sm text-muted">Book the van. Tell the bank and the post.</p>
          </section>
          <section class="mb-4">
            <h3 class="font-semibold">One week before</h3>
            <p class="text-sm text-muted">Pack books and winter clothes. Label every box.</p>
          </section>
          <section>
            <h3 class="font-semibold">The day</h3>
            <p class="text-sm text-muted">Van at 8:00. Keys from Ivo at 9:30, third floor.</p>
          </section>
        </ArtifactCard.Body>
      </ArtifactCard>
    </ArtifactCard.Frame>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center bg-surface-secondary p-4">
      <Basic />
    </div>
  );
}

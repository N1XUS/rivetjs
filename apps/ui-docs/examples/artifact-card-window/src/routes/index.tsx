import { signal } from "@rivetjs/reactivity";
import { ArtifactCard } from "@rivetjs/ui/artifact-card";
import { Button } from "@rivetjs/ui/button";

export const head = { title: "ArtifactCard: Over the window" };

// #region demo
function OverTheWindow() {
  const isOpen = signal(false);
  return (
    <div class="grid w-full max-w-md gap-4">
      <ArtifactCard title="Lease, page 4" description="What changed since 2019" isOpen={isOpen}>
        <ArtifactCard.Head />
        <ArtifactCard.Open />
        <ArtifactCard.Actions />
        <ArtifactCard.Body>
          <p class="max-w-prose leading-7">The rent may go up once a year, never by more than three percent. The landlord has to say so two months before.</p>
        </ArtifactCard.Body>
      </ArtifactCard>
      <Button class="justify-self-start" variant="secondary" onPress={() => isOpen.set(true)}>
        Read it
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <OverTheWindow />
    </div>
  );
}

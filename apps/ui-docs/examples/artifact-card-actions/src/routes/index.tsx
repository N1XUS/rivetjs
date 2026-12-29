import { Icon } from "@rivetjs/kit/icon";
import { ArtifactCard } from "@rivetjs/ui/artifact-card";
import { CopyButton } from "@rivetjs/ui/copy-button";
import { ShoppingBasket } from "lucide";

export const head = { title: "ArtifactCard: Own actions" };

// #region demo
const list = "2 lemons\nOlive oil\nBread\nSea salt";

function OwnActions() {
  return (
    <ArtifactCard.Frame class="h-[28rem] w-full max-w-md rounded-3xl bg-background p-4">
      <ArtifactCard title="Shopping list" description="4 things" icon={<Icon icon={ShoppingBasket} size={20} />}>
        <ArtifactCard.Head />
        <ArtifactCard.Open />
        <ArtifactCard.Actions>
          <CopyButton value={list} />
          <ArtifactCard.Close />
        </ArtifactCard.Actions>
        <ArtifactCard.Body>
          <p class="leading-8 whitespace-pre-line">{list}</p>
        </ArtifactCard.Body>
      </ArtifactCard>
    </ArtifactCard.Frame>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <OwnActions />
    </div>
  );
}

import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { StoryViewer } from "@rivetjs/ui/story-viewer";

import mia from "../../../_assets/avatar-person-1.jpg";
import kai from "../../../_assets/avatar-person-3.jpg";
import noor from "../../../_assets/avatar-person-8.jpg";
import bloom from "../../../_assets/cover-bloom.jpg";
import dune from "../../../_assets/cover-dune.jpg";
import tide from "../../../_assets/cover-tide.jpg";

export const head = { title: "StoryViewer: Controlled" };

// #region demo
const STORIES = [
  { id: "mia", name: "Mia", image: mia, items: [{ src: dune, alt: "Sand dunes in low light" }] },
  { id: "kai", name: "Kai", image: kai, items: [{ src: bloom, alt: "Flowers in bloom" }] },
  { id: "noor", name: "Noor", image: noor, items: [{ src: tide, alt: "A cold sea under clouds" }] },
];

export function Controlled() {
  const openStory = signal<string | undefined>(undefined);
  return (
    <div class="flex w-full max-w-md flex-col items-start gap-6">
      <StoryViewer stories={STORIES} openStory={openStory()} onOpenChange={(id) => openStory.set(id)} />
      <Button id="open-kai" variant="secondary" onPress={() => openStory.set("kai")}>
        Kai has something new
      </Button>
      <p id="open" class="text-sm text-muted">
        {openStory() ? `Open: ${openStory()}` : "No story open"}
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-4 pt-6">
      <Controlled />
    </div>
  );
}

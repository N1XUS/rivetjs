import { StoryViewer } from "@rivetjs/ui/story-viewer";

import mia from "../../../_assets/avatar-person-1.jpg";
import kai from "../../../_assets/avatar-person-3.jpg";
import bloom from "../../../_assets/cover-bloom.jpg";
import dune from "../../../_assets/cover-dune.jpg";

export const head = { title: "StoryViewer: Other Languages" };

// #region demo
const STORIES = [
  { id: "mia", name: "Mia", image: mia, items: [{ src: dune, alt: "Dünen im Abendlicht", text: "Sand in jedem Schuh" }] },
  { id: "kai", name: "Kai", image: kai, items: [{ src: bloom, alt: "Blühende Blumen", text: "Die ersten in diesem Jahr" }] },
];

export function Languages() {
  return <StoryViewer lang="de" stories={STORIES} labels={{ story: (name) => `Story von ${name}`, pause: "Anhalten", play: "Weiter", close: "Schließen" }} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-4 pt-6">
      <Languages />
    </div>
  );
}

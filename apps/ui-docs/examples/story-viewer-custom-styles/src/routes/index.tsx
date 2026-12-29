import { StoryViewer } from "@rivetjs/ui/story-viewer";

import mia from "../../../_assets/avatar-person-1.jpg";
import kai from "../../../_assets/avatar-person-3.jpg";
import ember from "../../../_assets/cover-ember.jpg";
import neon from "../../../_assets/cover-neon.jpg";

export const head = { title: "StoryViewer: Tailwind CSS" };

// #region demo
const STORIES = [
  { id: "mia", name: "Mia", image: mia, items: [{ src: ember, alt: "A red evening sky", text: "Worth it" }] },
  { id: "kai", name: "Kai", image: kai, items: [{ src: neon, alt: "A street with neon signs", text: "Lunch is upstairs" }] },
];

export function CustomStyles() {
  return (
    <StoryViewer
      stories={STORIES}
      class="gap-3"
      frameClass="border-2 border-white"
      renderPage={() => (
        <>
          <StoryViewer.Header class="bg-none">
            <StoryViewer.Bars class="gap-2" />
            <StoryViewer.Who class="text-base" />
          </StoryViewer.Header>
          <StoryViewer.Caption class="bg-none text-center text-2xl font-semibold" />
        </>
      )}
    >
      {STORIES.map((story) => (
        <StoryViewer.Trigger story={story.id} class="rounded-3xl text-sm font-medium">
          <StoryViewer.Face class="size-20 rounded-3xl shadow-[inset_0_0_0_3px_var(--color-orange-500)]">
            <img src={story.image} alt="" class="rounded-[20px]" />
          </StoryViewer.Face>
          {story.name}
        </StoryViewer.Trigger>
      ))}
    </StoryViewer>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-4 pt-6">
      <CustomStyles />
    </div>
  );
}

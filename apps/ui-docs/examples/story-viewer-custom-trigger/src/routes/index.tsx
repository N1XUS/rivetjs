import { Icon } from "@rivetjs/kit/icon";
import { StoryViewer } from "@rivetjs/ui/story-viewer";
import { Megaphone } from "lucide";

import noor from "../../../_assets/avatar-person-8.jpg";
import pine from "../../../_assets/cover-pine.jpg";
import tide from "../../../_assets/cover-tide.jpg";
import oranges from "../../../_assets/oranges.jpg";

export const head = { title: "StoryViewer: Custom Trigger" };

// #region demo
const STORIES = [
  {
    id: "noor",
    name: "Noor",
    image: noor,
    items: [
      { src: pine, alt: "Pine trees in the mist", text: "Fog until noon" },
      { src: oranges, alt: "Orange halves on ice", text: "Breakfast" },
    ],
  },
  { id: "paul", name: "Paul", items: [{ src: oranges, alt: "Orange halves on ice", text: "All of them" }] },
  { id: "news", name: "The house", items: [{ src: tide, alt: "Still water", text: "The pool opens at seven" }] },
];

export function CustomTrigger() {
  return (
    <StoryViewer stories={STORIES}>
      <StoryViewer.Trigger story="noor" class="relative">
        {(state) => (
          <>
            {state.defaultChildren()}
            <span class="absolute end-0 top-0 grid size-6 place-items-center rounded-full bg-foreground text-background">{state.story()?.items.length}</span>
          </>
        )}
      </StoryViewer.Trigger>
      <StoryViewer.Trigger story="paul" />
      <StoryViewer.Trigger story="news">
        <StoryViewer.Face>
          <span class="grid size-full place-items-center rounded-full bg-accent text-accent-foreground">
            <Icon icon={Megaphone} size={26} />
          </span>
        </StoryViewer.Face>
        <span>The house</span>
      </StoryViewer.Trigger>
    </StoryViewer>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-4 pt-6">
      <CustomTrigger />
    </div>
  );
}

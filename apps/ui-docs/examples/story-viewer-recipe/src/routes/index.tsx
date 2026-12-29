import { Icon } from "@rivetjs/kit/icon";
import { StoryViewer } from "@rivetjs/ui/story-viewer";
import type { StoryItem } from "@rivetjs/ui/story-viewer";
import { Play } from "lucide";

import cook from "../../../_assets/avatar-person-4.jpg";
import oranges from "../../../_assets/oranges.jpg";

export const head = { title: "StoryViewer: Your own pages" };

// #region demo
interface Step extends StoryItem {
  title: string;
  about: string;
  time: string;
}
const STEPS: Step[] = [
  { title: "Wash the oranges", about: "Four of them. Warm water, no soap.", time: "1 min", duration: 5000 },
  { title: "Peel and slice", about: "Cut along the peel until no white is left, then across.", time: "6 min", duration: 7000 },
  { title: "Mint, salt, oil", about: "A pinch of salt first. Let it stand while you set the table.", time: "10 min", duration: 7000 },
];

export function Recipe() {
  return (
    <StoryViewer
      class="w-full max-w-sm"
      stories={[{ id: "salad", name: "Orange salad", image: cook, items: STEPS }]}
      labels={{ story: (name) => `${name}, step by step` }}
      renderItem={(step) => (
        <div class="flex h-full flex-col justify-end bg-accent p-6 pb-16 text-accent-foreground">
          <p class="text-sm font-medium">{step().time}</p>
          <h3 class="pt-2 text-4xl font-semibold text-balance">{step().title}</h3>
          <p class="pt-3 text-lg">{step().about}</p>
        </div>
      )}
    >
      <StoryViewer.Trigger id="cook" story="salad" class="w-full grid-cols-[1fr_auto] items-center rounded-3xl bg-surface p-3 text-start text-sm">
        <img src={oranges} alt="" class="col-span-2 h-56 w-full rounded-2xl object-cover" />
        <span class="justify-self-start px-1 pt-2">
          <span class="block text-base font-semibold">Orange salad</span>
          <span class="text-muted">Three steps, 17 minutes</span>
        </span>
        <span data-story-face="" class="grid size-11 place-items-center rounded-full bg-accent text-accent-foreground">
          <Icon icon={Play} size={18} />
        </span>
      </StoryViewer.Trigger>
    </StoryViewer>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="grid min-h-dvh place-items-center p-4">
      <Recipe />
    </div>
  );
}

import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Chip } from "@rivetjs/ui/chip";
import { StoryViewer } from "@rivetjs/ui/story-viewer";
import type { Story, StoryItem } from "@rivetjs/ui/story-viewer";

import lena from "../../../_assets/avatar-person-1.jpg";
import omar from "../../../_assets/avatar-person-16.jpg";
import ines from "../../../_assets/avatar-person-4.jpg";
import cactus from "../../../_assets/cactus.jpg";
import dune from "../../../_assets/cover-dune.jpg";
import neon from "../../../_assets/cover-neon.jpg";
import tide from "../../../_assets/cover-tide.jpg";
import clip from "../../../_assets/tide-clip.mp4";

export const head = { title: "StoryViewer: Faces in a list" };

// #region demo
interface Moment extends StoryItem {
  video?: string;
}
const STORIES: (Story<Moment> & { place: string })[] = [
  {
    id: "omar",
    name: "Omar",
    image: omar,
    place: "Porto, an hour ago",
    items: [
      { video: clip, src: tide, text: "Low tide" },
      { src: dune, text: "And then the sand" },
    ],
  },
  { id: "lena", name: "Lena", image: lena, place: "Osaka, this morning", items: [{ src: neon, text: "Lunch is upstairs" }] },
  { id: "ines", name: "Ines", image: ines, place: "Tucson, yesterday", items: [{ src: cactus, text: "It grew" }], isSeen: true },
];

export function Places() {
  const seen = signal(["ines"]);
  const left = () => STORIES.length - seen().length;
  return (
    <section class="w-full max-w-md">
      <header class="flex items-center justify-between pb-4">
        <h2 class="text-xl font-semibold">Where they are</h2>
        <Chip id="unseen">{left() ? `${left()} new` : "All seen"}</Chip>
      </header>
      <StoryViewer
        stories={STORIES}
        class="flex-col gap-2"
        onSeen={(id) => seen.set([...new Set([...seen(), id])])}
        renderItem={(item) =>
          item().video ? (
            <video src={item().video} poster={item().src} muted playsInline preload="metadata" />
          ) : (
            <img src={item().src} alt={item().text} draggable={false} />
          )
        }
      >
        <For each={STORIES} by={(story) => story.id}>
          {(story) => (
            <StoryViewer.Trigger story={story().id} class="flex items-center gap-3 bg-surface p-3 text-start text-sm">
              <span class={["size-13 rounded-full border-2 p-0.5", seen().includes(story().id) ? "border-border" : "border-accent"]}>
                <img src={story().image} alt="" data-story-face="" class="size-full rounded-full object-cover" />
              </span>
              <span>
                <span class="block font-semibold">{story().name}</span>
                <span class="text-muted">{story().place}</span>
              </span>
            </StoryViewer.Trigger>
          )}
        </For>
      </StoryViewer>
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-4 pt-8">
      <Places />
    </div>
  );
}

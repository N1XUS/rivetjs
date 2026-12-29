import { StoryViewer } from "@rivetjs/ui/story-viewer";

import mia from "../../../_assets/avatar-person-1.jpg";
import kai from "../../../_assets/avatar-person-3.jpg";
import noor from "../../../_assets/avatar-person-8.jpg";
import cherries from "../../../_assets/cherries.jpg";
import bloom from "../../../_assets/cover-bloom.jpg";
import dune from "../../../_assets/cover-dune.jpg";
import ember from "../../../_assets/cover-ember.jpg";
import pine from "../../../_assets/cover-pine.jpg";
import tide from "../../../_assets/cover-tide.jpg";
import oranges from "../../../_assets/oranges.jpg";

export const head = { title: "StoryViewer: Usage" };

// #region demo
const STORIES = [
  {
    id: "mia",
    name: "Mia",
    image: mia,
    items: [
      { src: dune, alt: "Sand dunes in low light", text: "Sand in every shoe" },
      { src: ember, alt: "A red evening sky", text: "Worth it" },
    ],
  },
  {
    id: "noor",
    name: "Noor",
    image: noor,
    items: [
      { src: tide, alt: "A cold sea under clouds", text: "Too cold to swim" },
      { src: pine, alt: "Pine trees in the mist", text: "Fog until noon" },
      { src: oranges, alt: "Orange halves on ice", text: "Breakfast" },
    ],
  },
  {
    id: "kai",
    name: "Kai",
    image: kai,
    items: [
      { src: bloom, alt: "Flowers in bloom", text: "First ones this year" },
      { src: cherries, alt: "Two cherries", text: "Two for me" },
    ],
  },
];

export function Friends() {
  return (
    <section class="w-full max-w-md">
      <h2 class="pb-4 text-xl font-semibold">Friends</h2>
      <StoryViewer stories={STORIES} />
      <figure class="pt-6">
        <img src={pine} alt="Pine trees in the mist" class="aspect-4/3 w-full rounded-3xl object-cover" />
        <figcaption class="px-1 pt-3 text-sm">
          <span class="font-semibold">Noor</span> <span class="text-muted">posted a photo at six in the morning</span>
        </figcaption>
      </figure>
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-4 pt-6">
      <Friends />
    </div>
  );
}

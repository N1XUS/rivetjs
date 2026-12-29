import { For } from "@rivetjs/runtime/dom";
import { Avatar } from "@rivetjs/ui/avatar";
import { ZoomTile } from "@rivetjs/ui/zoom-tile";

import face from "../../../_assets/avatar-person-8.jpg";
import dunes from "../../../_assets/cover-dune.jpg";
import pines from "../../../_assets/cover-pine.jpg";
import tide from "../../../_assets/cover-tide.jpg";

export const head = { title: "ZoomTile: Usage" };

// #region demo
const PHOTOS = [
  { id: "pines", src: pines, alt: "Pine trees in the mist", text: "Six in the morning. The mist was gone by seven." },
  { id: "tide", src: tide, alt: "A cold sea under clouds", text: "Too cold to swim, so we made tea." },
  { id: "dunes", src: dunes, alt: "Sand dunes in low light", text: "Sand in every shoe." },
];

export function Post() {
  return (
    <article class="w-full max-w-md">
      <header class="flex items-center gap-3 pb-4">
        <Avatar>
          <Avatar.Image src={face} alt="" />
          <Avatar.Fallback>N</Avatar.Fallback>
        </Avatar>
        <div class="text-sm">
          <h2 class="font-semibold">Noor</h2>
          <p class="text-muted">Three days up north</p>
        </div>
      </header>
      <div class="grid gap-5">
        <For each={PHOTOS} by={(photo) => photo.id}>
          {(photo) => (
            <figure>
              <ZoomTile id={photo().id} label={`Zoom: ${photo().alt}`} class="aspect-4/3">
                <img src={photo().src} alt={photo().alt} class="size-full object-cover" />
              </ZoomTile>
              <figcaption class="pt-2 text-sm text-muted">{photo().text}</figcaption>
            </figure>
          )}
        </For>
      </div>
    </article>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-4">
      <Post />
    </div>
  );
}

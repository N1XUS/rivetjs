import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { StoryViewer } from "@rivetjs/ui/story-viewer";
import { Send } from "lucide";

import mia from "../../../_assets/avatar-person-1.jpg";
import noor from "../../../_assets/avatar-person-8.jpg";
import dune from "../../../_assets/cover-dune.jpg";
import tide from "../../../_assets/cover-tide.jpg";

export const head = { title: "StoryViewer: Reply" };

// #region demo
const STORIES = [
  { id: "mia", name: "Mia", image: mia, items: [{ src: dune, alt: "Sand dunes in low light", text: "Sand in every shoe" }] },
  { id: "noor", name: "Noor", image: noor, items: [{ src: tide, alt: "A cold sea under clouds", text: "Too cold to swim" }] },
];

export function Reply() {
  const sent = signal("Open a story and answer it.");
  return (
    <section class="flex w-full max-w-md flex-col gap-4">
      <StoryViewer
        stories={STORIES}
        renderPage={(state) => (
          <>
            <StoryViewer.Header />
            <StoryViewer.Footer>
              <StoryViewer.Caption />
              <form
                class="flex items-center gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  const text = new FormData(event.currentTarget).get("reply");
                  if (text) sent.set(`You to ${state.story().name}: ${text}`);
                  state.close();
                }}
              >
                <input
                  name="reply"
                  autoComplete="off"
                  aria-label={`Reply to ${state.story().name}`}
                  placeholder={`Reply to ${state.story().name}`}
                  class="h-11 min-w-0 flex-1 rounded-full bg-black/40 px-4 text-base outline-white placeholder:text-white/70 focus:outline-2"
                />
                <button type="submit" aria-label="Send" class="grid size-11 place-items-center rounded-full bg-white text-black">
                  <Icon icon={Send} size={18} />
                </button>
              </form>
            </StoryViewer.Footer>
          </>
        )}
      />
      <p id="sent" class="text-sm text-muted">
        {sent()}
      </p>
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-4 pt-6">
      <Reply />
    </div>
  );
}

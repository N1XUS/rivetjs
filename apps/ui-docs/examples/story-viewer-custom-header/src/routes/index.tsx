import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { StoryViewer } from "@rivetjs/ui/story-viewer";
import { Heart } from "lucide";

import mia from "../../../_assets/avatar-person-1.jpg";
import kai from "../../../_assets/avatar-person-3.jpg";
import bloom from "../../../_assets/cover-bloom.jpg";
import ember from "../../../_assets/cover-ember.jpg";

export const head = { title: "StoryViewer: Custom Header" };

// #region demo
const STORIES = [
  { id: "mia", name: "Mia", image: mia, items: [{ src: ember, alt: "A red evening sky", text: "Worth it" }] },
  { id: "kai", name: "Kai", image: kai, items: [{ src: bloom, alt: "Flowers in bloom", text: "First ones this year" }] },
];
const TIMES: Record<string, string> = { mia: "2 h ago", kai: "Yesterday" };

export function CustomHeader() {
  const liked = signal<readonly string[]>([]);
  const isLiked = (id = "") => liked().includes(id);
  return (
    <StoryViewer
      stories={STORIES}
      renderPage={(state) => (
        <>
          <StoryViewer.Header>
            <StoryViewer.Bars />
            <StoryViewer.Who class="pe-36">
              {(who) => (
                <>
                  {who.defaultChildren()}
                  <span class="font-normal text-white/80">{TIMES[state.story().id]}</span>
                </>
              )}
            </StoryViewer.Who>
          </StoryViewer.Header>
          <StoryViewer.Caption />
        </>
      )}
      renderControls={(state) => (
        <StoryViewer.Controls>
          <button
            type="button"
            aria-label="Like"
            aria-pressed={isLiked(state.story()?.id)}
            class="grid size-11 place-items-center rounded-full aria-pressed:[&_svg]:fill-current"
            onClick={() => {
              const id = state.story()!.id;
              liked.set(isLiked(id) ? liked().filter((each) => each !== id) : [...liked(), id]);
            }}
          >
            <Icon icon={Heart} size={20} />
          </button>
          <StoryViewer.Pause />
          <StoryViewer.Close />
        </StoryViewer.Controls>
      )}
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-4 pt-6">
      <CustomHeader />
    </div>
  );
}

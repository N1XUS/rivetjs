import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { AudioPlayer } from "@rivetjs/ui/audio-player";
import { Button } from "@rivetjs/ui/button";
import { Bookmark, BookmarkCheck } from "lucide";
import { peaksOf, speech, voice } from "../demo-audio.ts";

export const head = { title: "AudioPlayer: Podcast card" };

const talk = speech(3);

// #region demo
export function Podcast() {
  const saved = signal(false);
  return (
    <AudioPlayer
      class="max-w-md"
      duration={138}
      peaks={peaksOf(138, talk)}
      audioRef={voice(138, talk, 120)}
      mediaMetadata={{ title: "Letting go of the big rewrite", artist: "Small Steps", album: "Season 2" }}
    >
      <AudioPlayer.Meta>
        <AudioPlayer.Title>Letting go of the big rewrite</AudioPlayer.Title>
        <AudioPlayer.Description>Small Steps, episode 14 preview</AudioPlayer.Description>
        <AudioPlayer.Actions>
          <Button
            id="save"
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label={saved() ? "Remove from saved" : "Save for later"}
            onPress={() => saved.set(!saved())}
          >
            {saved() ? <Icon icon={BookmarkCheck} /> : <Icon icon={Bookmark} />}
          </Button>
        </AudioPlayer.Actions>
      </AudioPlayer.Meta>
      <AudioPlayer.Controls />
      <AudioPlayer.Error />
    </AudioPlayer>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Podcast />
    </div>
  );
}

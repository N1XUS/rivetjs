import { I18nProvider } from "@rivetjs/cdk/i18n-provider";
import { AudioPlayer } from "@rivetjs/ui/audio-player";
import { peaksOf, speech, voice } from "../demo-audio.ts";

export const head = { title: "AudioPlayer: Languages" };

// #region demo
const talk = speech(1);
const note = { duration: 48, peaks: peaksOf(48, talk), audioRef: voice(48, talk) };

const GERMAN = {
  play: "Abspielen",
  pause: "Pause",
  mute: "Stumm schalten",
  unmute: "Ton an",
  position: "Position",
  positionOf: (time: string, duration: string) => `${time} von ${duration}`,
  speed: (_: number, text: string) => `Tempo ${text}`,
};

export function German() {
  return (
    <I18nProvider locale="de-DE">
      <AudioPlayer class="max-w-md" lang="de" aria-label="Sprachnachricht" labels={GERMAN} {...note} />
    </I18nProvider>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <German />
    </div>
  );
}

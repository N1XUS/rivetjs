---
title: Transcript
description: "A transcript whose words light up with playback and seek when pressed."
template: reference
status: experimental
related: [components/audio-player, components/waveform, components/chat-conversation, showcase/voice]
---

The words are plain text in the page: they can be read, searched and selected without a script.

## Usage

```tsx
import { Transcript } from "@rivetjs/ui/transcript";
```

::example{id=transcript-basic}

Inside an [AudioPlayer](/components/audio-player/) the transcript follows and seeks that player.

## Anatomy

```tsx
import { Transcript } from "@rivetjs/ui/transcript";

export default () => (
  <Transcript>
    <Transcript.Turn speaker="Maya">
      <Transcript.Word start={0}>Good</Transcript.Word> <Transcript.Word start={0.4}>morning.</Transcript.Word>
    </Transcript.Turn>
  </Transcript>
);
```

With `words` the turns are made for you: a new `speaker` starts a new turn. Words written by hand need a space between them.

A function as the child draws one entry: in `Transcript` with `words` a turn, in `Transcript.Turn` with `turn` a word. `turn` and `word` bring the times and the text along, so you write only what is different.

## Examples

### Long recording

::example{id=transcript-scroll}

Give the transcript a height and `overflow-y: auto`. It scrolls its own box, never the page. When the reader scrolls elsewhere it waits, and goes on once the spoken word is in view again or a word is pressed. `autoScroll={false}` turns this off.

### Your own player

::example{id=transcript-composed}

Outside an `AudioPlayer` pass `currentTime` and `onSeek`. Without `onSeek` the words light up but cannot be pressed.

### Custom turn and word

::example{id=transcript-custom-word}

### While somebody speaks

::example{id=transcript-live}

Give the whole list each time. Words keep their place in it, so a word that is corrected changes and the others stay.

## Customization

### Tailwind CSS

::example{id=transcript-custom-styles}

### Global CSS

```css
@layer components {
  .transcript__speaker {
    @apply text-xs tracking-wide uppercase;
  }

  .transcript__word[data-active] {
    @apply bg-warning-soft;
  }
}
```

## Decisions

- A button or a link inside a word keeps its press and its keys. A press beside it seeks.
- A transcript that begins in the middle marks its words in the first picture. Words you write by hand need `end` for that.
- `preventDefault()` in your `onClick` or `onKeyDown` keeps ours from running.
- A name above the words can be any content. A new `speaker` in `words` starts a turn; a word without one belongs to whoever speaks.

## Keyboard

The transcript is one tab stop.

| Key                | Action                                 |
| ------------------ | -------------------------------------- |
| `Tab`              | To the spoken word, else the first     |
| `Left` / `Right`   | Previous / next word                   |
| `Up` / `Down`      | Closest word on the line above / below |
| `Home` / `End`     | First / last word                      |
| `Enter` or `Space` | Play from this word                    |

## Styling Reference

### CSS Classes

- `.transcript`, `.transcript__turn`, `.transcript__speaker`, `.transcript__text`, `.transcript__word`

### Data Attributes

- `[data-started="true"]` on the root once the recording is past its start; words not said yet turn quiet
- `[data-interactive="true"]` on the root when words seek
- `[data-spoken]` on words already said, `[data-active]` on the current one

## API Reference

See the [full module API](/api/rivetjs/ui/transcript/) for every named export.

### Transcript

::api{symbol="@rivetjs/ui/transcript#TranscriptRootProps"}

### TranscriptWordData

::api{symbol="@rivetjs/ui/transcript#TranscriptWordData"}

### TranscriptTurnData

What the function child of `Transcript` gets, as `turn()`.

::api{symbol="@rivetjs/ui/transcript#TranscriptTurnData"}

### Transcript.Turn

::api{symbol="@rivetjs/ui/transcript#TranscriptTurnProps"}

### Transcript.Word

::api{symbol="@rivetjs/ui/transcript#TranscriptWordProps"}

### TranscriptLabels

::api{symbol="@rivetjs/ui/transcript#TranscriptLabels"}

## Accessibility

- Screen readers read whole sentences. Only the word that has the focus is a button, with "Play from 0:12" as its description.
- `labels` puts these words into your language.
- The current word is marked by colour and background. It is not announced, because it would talk over the recording.
- Selecting text does not seek.

## Related Components

- [AudioPlayer](/components/audio-player/): The player it follows.
- [Waveform](/components/waveform/): The same recording as bars.
- [ChatConversation](/components/chat-conversation/): Messages in place of words.

---
title: Voice assistant
description: "One request, typed, dictated or spoken: a composer that waves over into a call, a plan that waits for approval, and a recording with its transcript."
template: guide
status: experimental
related: [components/voice-orb, components/wave-transition, components/speech-input, components/prompt-input, components/approval-card, components/agent-plan, components/audio-player, components/transcript, components/aurora, components/border-beam, components/text-swap]
---

An invented assistant that finds a table for four. Start a call and wait, dictate the request, or send the suggestion: all three run the same plan. The answers are scripted, so no microphone is opened and no model is called.

::example{id=showcase-voice}

## How the parts work together

- The composer and the call are the two views of one [WaveTransition](/components/wave-transition/). Press Start a call and the call leaves from the button; End the call brings the composer back. The hidden view is `inert`, so Tab never lands in it.
- The composer is a [PromptInput](/components/prompt-input/) with a [SpeechInput](/components/speech-input/) in its toolbar. [Aurora](/components/aurora/) rises while you dictate, [BorderBeam](/components/border-beam/) runs around the edge while the assistant works. Both sit in the shell for the whole time and only their `isActive` changes, so one light fades out as the other fades in.
- [VoiceOrb](/components/voice-orb/) shows who has the turn: listening, thinking, speaking. The line under it is a [TextSwap](/components/text-swap/), and a visually hidden `role="status"` line says the same to screen readers.
- [AgentPlan](/components/agent-plan/) lists the steps. The second one waits for a person, so an [ApprovalCard](/components/approval-card/) asks before any money moves. Approve or decline and the plan, the orb and the spoken line all follow.
- The last call is an [AudioPlayer](/components/audio-player/) with a [Transcript](/components/transcript/) inside. The recording is generated speech with the times of every word. The words follow the sound, and a press on a word jumps there. Length and waveform are stored with the page, so the sound itself loads on the first play.

## One voice for everything

The orb, Aurora and the dictation take the same `voice` source: a function that returns the level of this moment. Here it is a made-up one.

```ts
import { simulateVoice } from "@rivetjs/cdk/voice";

export const demoVoice = simulateVoice({ pace: 1.5 });
```

In your app, open the microphone from a press and pass its reader on. Every component that takes `voice` can share it.

```ts
import { followStream, openMicrophone } from "@rivetjs/cdk/voice";

export async function startListening() {
  const microphone = await openMicrophone();
  const input = followStream(microphone.stream);
  return {
    voice: input.read,
    stop() {
      input.stop();
      microphone.stop();
    },
  };
}
```

Call `stop` when the call ends, or the browser keeps showing that the microphone is in use. The levels are read once per drawn frame and never pass through a signal, so a loud room costs no updates. [Voice](https://cdk.rivetjs.severyn.pro/foundations/voice/) in the cdk docs has the whole API.

## Next steps

- Let people choose their microphone with [MicSelector](/components/mic-selector/) before the call.
- Show the voices of several people with [VoiceVisualizer](/components/voice-visualizer/).
- Reveal a picture the assistant makes with [GeneratingFrame](/components/generating-frame/).

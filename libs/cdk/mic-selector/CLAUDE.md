# libs/cdk/mic-selector

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/mic-selector`: state of a microphone picker. Styled layer: `libs/ui/src/components/mic-selector`. Docs: `apps/cdk-docs/content/foundations/mic-selector.md`. Spec: `docs/design/specs/2026-12-23-voice-components-design.md`.

## API

- `createMicSelectorState(props)`: state object, `props` read live.
- Read (tracked): `micDevices`, `micDeviceId`, `micSelection`, `micOptions`, `micStatus`, `isMicMuted`, `isMicListOpen`, `isMicDisconnected`, `hasMicLevel`.
- Level: `micVoice(state)` = `VoiceSource`; `drawMicMeter(element, voice, isLive)` + `wakeMicMeter`.
- Act: `setMicListOpen`, `openMicList` / `closeMicList` (list mounted / gone), `requestMicrophone`, `selectMicrophone`, `setMicMuted`, `toggleMicMuted`, `disposeMicSelector`.

## Rules / invariants

- `index.tsx` is compiled for the server too: browser globals go to a `.ts` file (`recent-press.ts`). Unit tests do not see a slip, the docs build does (RV2001).
- Opening the list never raises the browser's question; only `requestMicrophone` does. Permission given before → preview starts by itself.
- Preview stream: only while the list is open and not muted. Opened here → stopped here; `stream` of the app → never stopped.
- Opened by the page (`defaultOpen`) without a recent press → no preview (`recent-press.ts`, `navigator.userActivation`); the advice button opens it.
- `requestMicrophone` with the list closed: asks and lists the names, then lets the stream go.
- `stream`, `voice`, or `devices` without `getStream` = passive: opens nothing.
- `run.turn` changes with every open / drop: a stream that arrives for an older turn is stopped at once.
- Unplugged choice: keeps its id and last name, `isDisconnected`, status `"unavailable"`; plugged in again while open → preview restarts.
- Level goes to attributes (`data-on`, `aria-valuenow`), never into a signal.

## Tests

`libs/cdk/tests/mic-selector.test.ts` (fakes: `fake-microphone.ts`). DOM: `libs/ui/tests/mic-selector.test.tsx`.

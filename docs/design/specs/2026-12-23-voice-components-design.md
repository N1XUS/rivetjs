# Voice, AI cards, effects, small components (2026-12-23)

Status: approved by the user on the mockups (2026-12-23); in build. Mockup (reference for look + motion): `.artifacts/ui-components/voice/mock/voice-ai-mockups.html` (local, gitignored; sources beside it).

## Why

- `@rivetjs/ui` has a chat kit and no voice kit: no player, recorder, mic picker, level display, no approval step, no "listening / thinking" look for the composer.
- Commercial kits sell these; free + SSR-first + cheap at rest = an adoption reason.

## Goals

- Everything on the mockup page, in `@rivetjs/ui`, shipped `rivet` theme, light + dark, 390 px, keyboard, reduced motion.
- Effects = attachable child layer: one line inside any host (`<Card><BorderBeam /></Card>`), several looks / motions / palettes, voice-reactive.
- Transitions between states are blended (springs), never cut.
- Docs: one page per component, examples that use the components together, one voice mode showcase that uses most of them.

## Non-goals

- WebGL, speech-to-text itself (the app passes `onTranscribe`), a player playlist, confetti, typewriter, scramble text, model picker.
- Later: `Marquee`, `TextReveal`, `UptimeBar`, `JsonView`, `VoicePicker`, `ArtifactPreview`, `DiffView`.

## Approaches

- **1. CSS glow + canvas dots in an attachable layer (picked).** The glow beam is CSS alone (0 JS); dither / pixel / voice looks draw a small canvas. Works on any host, pay per effect.
- 2. All canvas / WebGL: one code path, sharper refraction; costs JS for every glow, a GL context per host (browsers cap them), no server-rendered first frame.
- 3. Built into `PromptInput`: least API; the looks could not be used on a card, a button or a player.

## Clean room

- Public docs of commercial kits and public demos were read for behaviour only. No source, CSS, class names or demo content copied. File headers say what the file is; no "not a port of X" disclaimers (user, 2026-12-23).

## Layers

- Ruling (user, 2026-12-23): behaviour lives in cdk, ui adds the look. A ui component here holds markup, classes, labels and context; state machines, media, timers, keyboard maps and drawing are cdk modules usable without `@rivetjs/ui`.

| cdk module | Holds | ui on top |
| --- | --- | --- |
| `effects` | frame loop, springs, palettes, looks, fields (beam, aurora, dots, line, orb), veil, spotlight, wave, generating field | `BorderBeam` `Aurora` `DotMatrix` `GlowLine` `VoiceOrb` `Veil` `Spotlight` `WaveTransition` `GeneratingFrame` |
| `voice` | microphone, level reading, recorder, peaks, simulated voice | `VoiceVisualizer` `VoiceOrb` |
| `audio-player` | playback state, seek, rate, mute, errors + retry, one player at a time, media session, waveform slider keys, transcript timing | `AudioPlayer` `Waveform` `Transcript` |
| `mic-selector` | device list + changes, permission states, mute, preview stream | `MicSelector` |
| `speech-input` | dictation state machine, toggle / hold, silence + max duration, retry, cancel | `SpeechInput` |
| `approval` | questions, steps, answers, auto-advance, submit state | `ApprovalCard` |
| `text-transition` | text swap (presets + own), digit wheels with momentum | `TextSwap` `AnimatedNumber` |
| `relative-time` | unit choice, one shared timer | `RelativeTime` |
| `clipboard` (existing) | + `copyWithStatus`: copied / refused, reset, selects the source on refusal | `CopyButton` `CodeBlock` `ChatMessageActions` |

- ui only (no behaviour to share): `BarList` `ActivityGrid` `AgentPlan`.
- Every new cdk module: `index.tsx` (matches the `./*` export), `CLAUDE.md`, tests in `libs/cdk/tests/`, a page in `apps/cdk-docs`.

## `@rivetjs/cdk/voice` (contract)

```ts
export interface VoiceFrame { readonly level: number; readonly bands: readonly number[] } // 0..1, 5 bands low → high
export type VoiceSource = () => VoiceFrame;            // pulled once per drawn frame, never a signal
export interface VoiceInput { readonly read: VoiceSource; stop(): void }

export function followStream(stream: MediaStream): VoiceInput;
export function followElement(audio: HTMLMediaElement): VoiceInput;
export function simulateVoice(options?: { seed?: number; pace?: number }): VoiceSource; // time based, no audio

export type MicrophoneStatus = "prompt" | "requesting" | "ready" | "denied" | "empty" | "unavailable" | "unsupported";
export function openMicrophone(options?: { deviceId?: string | null; getStream?: (constraints: MediaStreamConstraints) => Promise<MediaStream> }): Promise<{ stream: MediaStream; stop(): void }>;
export function microphoneStatusOf(error: unknown): MicrophoneStatus;
export interface MicrophoneDevice { id: string; label: string; isDefault: boolean; kind: "built-in" | "headset" | "external"; groupId: string }
export function listMicrophones(): Promise<MicrophoneDevice[]>;

export interface VoiceRecording { audio: Blob; duration: number }          // seconds
export function recordVoice(stream: MediaStream, options?: { mimeType?: string }): { stop(): Promise<VoiceRecording>; cancel(): void };
export function getAudioPeaks(source: string | Blob | ArrayBuffer, count: number, signal?: AbortSignal): Promise<number[]>; // 0..1
export function formatDuration(seconds: number): string;                    // 0:42, 1:02:18
```

- Microphone opens only from a press. A stream the helper opened is stopped by it; a stream the caller passes is never stopped.
- One shared, reference-counted `AudioContext`; suspended at 0 users. Nothing at import time or on the server.
- No network except `getAudioPeaks(url)`. Audio never leaves the page unless the app sends it.

## `@rivetjs/cdk/effects` (contract)

```ts
export type EffectLook = "glow" | "dither" | "pixel" | EffectLookFunction;
export type EffectLookFunction = (strength: number, x: number, y: number, time: number) => number; // cell alpha 0..1
export type EffectPalette = "spectrum" | "brand" | "ocean" | "ember" | "mono" | readonly string[];
export type EffectMotion = "rotate" | "pulse" | "voice" | "none";
export type EffectStatus = "active" | "thinking" | "success" | "error";
export interface EffectOptions {
  look?: EffectLook; palette?: EffectPalette; motion?: EffectMotion; status?: EffectStatus;
  size?: number; speed?: number; dotSize?: number; isActive?: boolean; isPaused?: boolean; voice?: VoiceSource;
}
export function drawEffect(layer: HTMLElement, field: EffectField, options: EffectOptions): void; // start or update
export function stopEffect(layer: HTMLElement): void;
```

- One shared `requestAnimationFrame` loop. Dot looks draw at most 30 times a second, glow canvases 60.
- A layer draws only while on screen, in a visible tab, not paused, and not faded out; an idle page schedules no frame.
- Dots only where the field can be non-zero (a beam computes its edge ring only). Above 40 000 cells the dot grows.
- Dark or light is read from the layer's inherited text colour, so scoped themes and coloured hosts work.
- `prefers-reduced-motion`: one still frame, redrawn on change; status changes cut.

## Shared effect props (ui)

- `look` (`"dither"`), `palette` (`"spectrum"`), `motion`, `size` (1), `speed` (1), `dotSize` (1), `isActive` (true: fades in / out), `isPaused` (false), `status` (`"active"`), `voice`, `class`.
- The layer is `aria-hidden`, `pointer-events: none`, behind the host's content (`z-index: -1`), clipped to the host's radius. Host set-up is CSS: `:has(> .effect)`.
- Animated decoration longer than 5 s next to text needs a stop control (WCAG 2.2.2): `isPaused`; docs show the pattern.

## Components

### Effects (docs group "Effects")

- `BorderBeam`: light that travels the edge. `motion` rotate (default) / pulse / voice / none. `look="glow"` with rotate or pulse is CSS only: 0 JS. `status="success" | "error"` tints then fades.
- `Aurora`: light rising from the bottom edge, voice-driven. `status="thinking"` sweeps.
- `DotMatrix`: a field of dots over the bottom part, voice-driven.
- `GlowLine`: a bright line on the bottom edge with a soft halo.
- `VoiceOrb`: standalone (not a layer): `state` idle / listening / thinking / speaking / ended, `size` px, `voice`. `role="img"` + label; states blend.
- `Spotlight`: coloured trail behind the pointer; nothing runs before the pointer enters.
- `Veil`: flowing colour field for heroes / cards: `colors`, `look` (glow default), `speed`, `intensity`, `fade` start / end / top / bottom / none, `isInteractive`.
- `WaveTransition`: `isActive` two-state content swap through a wave from the press point: `WaveTransition.From`, `.To`, `.Trigger`; `look`, `duration`, `onChange`. Press pulls the content, release fires, sliding off cancels. Light path (no SVG filter) in Safari and on devices that fall behind. Reduced motion = 200 ms cross-fade.

### Voice (group "Voice")

- `Waveform` (`.Bars` `.Playhead`): `variant` live (named image) / static (slider). States idle / listening / processing / muted / playing. Hover shows the time.
- `AudioPlayer`: `variant` card / compact; `.Meta` `.Title` `.Description` `.Actions` `.Controls` `.PlayButton` `.Waveform` `.Time` `.SpeedButton` `.VolumeButton` `.Error`.
- `VoiceVisualizer` (`.Bars`): state idle / connecting / listening / thinking / speaking; sm / md / lg.
- `MicSelector`: `.MuteButton` `.Trigger` `.Popover` `.List` `.Item` `.LevelMeter` `.Status`.
- `SpeechInput`: `.Trigger` `.Bar` `.Label` `.Timer` `.Waveform` `.CancelButton` `.ConfirmButton` `.RetryButton`; capsule / composer; toggle / hold.
- `Transcript`: `.Turn` `.Word`; words light up with `currentTime`, press seeks.

### AI (group "AI")

- `ApprovalCard`: permission or questions; pending / submitting / approved / rejected / changes-requested / answered.
- `AgentPlan`: steps pending / running / done / failed, sub-steps, retry slot, progress bar.
- `GeneratingFrame`: placeholder field with progress that dissolves into the finished content.
- `PromptInput`: composition with effects + `SpeechInput` (no new prop; docs section + examples).

### Small (groups "Data display", "Typography", "Buttons")

- `AnimatedNumber`: digit wheels that keep momentum; same format props as `NumberValue`. Own subpath, so `NumberValue` stays script-free.
- `TextSwap`: `animation` blur / letters / roll / pop / `{ by, stagger, duration, from: { y, blur, scale } }`; interruptible.
- `ActivityGrid`: a year of days, server-rendered, `Intl` months, tooltip, 5 levels.
- `BarList`: ranked rows with bars; rows move when the order changes.
- `RelativeTime`: `<time>` with live "3 minutes ago" on one shared timer, exact date in a tooltip.
- `CopyButton`: icon or label; copied = green + drawn check + label, refused = red + short shake + text selected. `CodeBlock` / `ChatMessageActions` show the refused state too.

## Rules for every component

- Server-rendered, resumable; nothing runs at load. Trigger `"visible"` for drawing, `"interaction"` or handlers for the rest.
- Per-frame writes go to canvas / CSS variables, never to signals.
- Live props everywhere (`splitLive`, `accessorIfLive`).
- Tests: server markup, DOM behaviour, a11y names; production example checks.

## Limits (measured on the mockup, script time per drawn frame)

| Effect | Desktop | 4× slowed |
| --- | --- | --- |
| BorderBeam dither | 1.2 ms | 3.4 ms |
| VoiceOrb dither | 1.1 ms | 4.6 ms |
| GeneratingFrame dither | 2.8 ms | 5.5 ms |
| Veil | 1.4 ms | 2.6 ms |

- Safari (simulated iPhone 17): the full wave filter dropped to 113 ms frames, the light path to 41 ms. Not measured on a real phone.

## Build order

1. Stubs + registration for every subpath (exports, CSS index, API entries, nav).
2. `cdk/effects` + effect components; `cdk/voice` + voice components; small components (parallel, disjoint folders).
3. AI cards (need Veil, BorderBeam).
4. Docs + examples per component, then linked examples and the `showcase-voice` page.
5. Gates: typecheck, ui / cdk tests, styles build, zero-cost (`--update`: new entries), size, docs content checks, ui-docs build, browser check.

# libs/cdk/camera-tile

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/camera-tile`: `attachCameraTile(root, options)` → `{ press, cancel, input, key, goLive, seek, refresh, destroy }`; pure: `cameraMotion`, `cameraMarks`, `cameraEventAt`, `cameraNext`, `cameraNeedlePlace`, `cameraThumbnailPlace`. ui = `@rivetjs/ui/camera-tile`. Spec `docs/design/specs/2026-12-24-home-devices-design.md`.

## Files

| File            | What                                                                       |
| --------------- | -------------------------------------------------------------------------- |
| `types.ts`      | options, words, controller                                                 |
| `attach.ts`     | the states: live, at an earlier moment, at an event. Start here            |
| `seek-drag.ts`  | a finger on the picture or the track → the actions of `attach.ts`          |
| `timeline.ts`   | moments ↔ places on the track ↔ pixels                                     |
| `track.ts`      | pure: marks, nearest and next event, places as CSS. The server uses it too |
| `marks.ts`      | marks near the needle grow                                                 |
| `lean.ts`       | the picture leans in to an event, the frame around it                      |
| `lid.ts`        | the cover: opens, closes, hides the picture                                |
| `talk.ts`       | hold to talk, with a finger or a key                                       |
| `voice-bars.ts` | the voice in the bars of the button                                        |
| `words.ts`      | corner, caption, what the slider says                                      |
| `parts.ts`      | finds the parts by attribute                                               |

ui (`libs/ui/src/components/camera-tile`): `root.tsx` + `camera.ts` (puts the pieces together), `cover-state.ts` / `talk-state.ts` / `connection.ts` (what was asked and what came back), `moments.ts` (times, marks), `camera-words.ts`, `controller.ts` (props → options of the cdk), `driven-style.ts` (styles the controller writes too), parts in `view.tsx`, `overlay.tsx`, `lid.tsx`, `track.tsx`, `actions.tsx`.

## Markup

```
[data-camera-tile]                gets data-away (an earlier moment is seen), data-held (a finger is on it)
  [data-camera-view]              the finger goes over this one or over the track
    [data-camera-picture]         leans in to an event; hidden and inert under the closed lid
      [data-camera-frame]         stands around the event
    [data-camera-cover-hides]     anything else that says something about the picture
    [data-camera-tag]             the time, or what the camera does: its text is written here
    [data-camera-caption]         gets data-shown while an event with a text stands there
      [data-camera-caption-text]  the text of the event is written here. May be the caption itself
    [data-camera-lid]             grows out of the button that closes it
  [data-camera-track]             from its left edge to its right one, in every language
    [data-camera-marks] > *       one per slot
    [data-camera-needle]          as wide as the track, in something that cuts it; seen at its left edge
    [data-camera-thumbnail]       goes with the needle, stops at the ends. Track: container-type: inline-size
    [data-camera-input]           range input: keys and assistive technology
  [data-camera-talk]              gets data-pressed, data-talking
    [data-camera-bars] > *        the voice, the newest in the middle
  [data-camera-cover]             the lid comes from here
```

## Invariants

- Picture = the app's. This says which moment is wanted (`onSeek` every frame, `onSeekEnd` at rest).
- Needle and picture = transforms; needle element is as wide as the track, moves by % of itself, stands in a cutting box (else the page gets wider). No layout read while a finger moves.
- Release 180 / 26 with the finger's speed, live 120 / 22, lean 260 / 26, back 380 / 36, lid 190 / 28 and 260 / 34.
- Cover: `isLidDown` moves the lid, `isCovered` + lid at rest hides the picture (`visibility: hidden`, `inert`, `[data-camera-cover-hides]` too). Uncover: picture first, then the lid leaves. Covered = what the camera said, not what was asked.
- Lid = `clip-path`; one spring, one element.
- Talk = `attachHold`, 120 ms before it starts, shorter = `short`. Voice sampled every 60 ms, bars carry it outwards; no frame when nobody talks. A `[data-camera-talk]` that is `disabled` / `aria-disabled` opens nothing: neither the hold nor Space / Enter.
- Parts are looked up when needed (cached while in the page, they are read per frame): each may be missing, come later or go. No track = no looking back. Text of the app inside a part is never replaced: caption words go to `[data-camera-caption-text]`; the slider is `[data-camera-input]`, never the first `input` (a player has its own). A control of the app inside a part keeps its presses.
- `[data-camera-thumbnail]` (inside the track, `container-type: inline-size` there) goes with the needle, clamped by `cameraThumbnailPlace(share)`.
- `onView({ at, event, isHeld })` on every change of what is seen, also by the app; `onSeek` / `onSeekEnd` only when somebody (or `seek`) did it. `seek` moves no focus.
- Live by nearness (`LIVE_SHARE` 1.5 %) is for a finger only. A key or `seek` is exact: one arrow step is shorter than that.
- Options are read live, but `now` and `isIdle` count from the last `refresh()`.
- `momentSeen()`: live = `options.now`, also while the needle is still on its way back; the event before or after counts from it.
- Inline `visibility` of picture, `[data-camera-cover-hides]` and lid belongs to the controller after the first render: ui's `driven-style.ts` keeps it when the style is written again (the same for the `transform` of the thumbnail).

## Tests

- `../tests/camera-tile.test.ts`, `../tests/camera-tile.browser.test.tsx`, parts of the ui in `../tests/home-parts.browser.test.tsx`; ui `libs/ui/tests/devices-set*.test.tsx`.

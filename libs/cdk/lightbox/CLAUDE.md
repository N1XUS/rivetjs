# libs/cdk/lightbox
> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

Headless media lightbox: port of yet-another-react-lightbox (YARL) 3.32.2 (MIT, © Igor Danchenko) on the cdk overlay layer + house motion. Images, video, embeds (YouTube / Vimeo / iframe), PDF, custom slides.

## Subpaths (pattern `./*` → `<dir>/index.tsx`; no explicit exports)
| Subpath | File | Exports |
| --- | --- | --- |
| `lightbox` | `index.tsx` (+ `state.ts`, `behaviour.ts` re-exported) | `Lightbox` (modal root), `LightboxView` (container, shared with inline), `LightboxCarousel`, `LightboxImage`, `LightboxToolbar`, `LightboxButton`, `LightboxClose` / `Previous` / `Next`, contexts `LightboxContext` / `LightboxSlideContext`, `useLightbox`, `useLightboxSlide`, `useLightboxIndex`, `lightboxToggleContent`; state: `createLightboxState`, slide types, defaults, `lightboxWindow`, labels; behaviour: `lightboxNavigate` / `Prev` / `Next` / `GoTo`, pointer / key handlers, `ensureLightbox`, `syncLightboxMedia`, `lightboxHandled` |
| `lightbox/motion` | `motion.ts` (own export in `package.json`: a `.ts`) | `lightboxMotion` for `motion` of `Lightbox`: the flight out of and into the small picture; types `LightboxMotion`, `LightboxFlight` |
| `lightbox/zoom` | `zoom/index.tsx` | `LightboxZoom` (behaviour, renders null), `LightboxZoomIn` / `LightboxZoomOut`, `lightboxZoomIn` / `Out` / `ChangeZoom` / `ZoomState` |
| `lightbox/video` | `video/index.tsx` | `LightboxVideo`, `LIGHTBOX_VIDEO_DEFAULTS` |
| `lightbox/embed` | `embed/index.tsx` | `LightboxEmbed`, `lightboxEmbedUrl` (Rivet-authored) |
| `lightbox/pdf` | `pdf/index.tsx` | `LightboxPdf` (Rivet-authored) |
| `lightbox/captions` | `captions/index.tsx` | `LightboxCaptions`, `LightboxCaptionsToggle`, `lightboxCaptionsVisible`, `setLightboxCaptions` |
| `lightbox/counter` | `counter/index.tsx` | `LightboxCounter` (`loading` = slow sign beside the numbers, `motion` = `attachValueMotion`) |
| `lightbox/download` | `download/index.tsx` | `LightboxDownload`, `lightboxSaveAs`, `lightboxDownload`, `lightboxDownloadUrl` / `Filename`, `lightboxCanDownload` |
| `lightbox/fullscreen` | `fullscreen/index.tsx` | `LightboxFullscreen`, `lightboxEnterFullscreen` / `Exit`, `lightboxFullscreenEnabled`; `fullscreenchange` listeners per state only during its fullscreen session (FIX-CDK 2026-11-01, `tests/lightbox-fullscreen-listeners.test.ts`) |
| `lightbox/share` | `share/index.tsx` | `LightboxShare`, `lightboxShare`, `lightboxShareData`, `lightboxCanShare`, `lightboxShareSupported` |
| `lightbox/slideshow` | `slideshow/index.tsx` | `LightboxSlideshow`, `lightboxPlay` / `lightboxPause` |
| `lightbox/thumbnails` | `thumbnails/index.tsx` | `LightboxThumbnails`, `LightboxThumbnailsToggle`, `lightboxThumbnailSrc`, visibility helpers |
| `lightbox/inline` | `inline/index.tsx` | `LightboxInline` (no overlay) |

## Usage shape
```tsx
<Lightbox isOpen={open} index={index} slides={slides}>
  {() => (
    <>
      <LightboxCarousel>{(slide) => (slide.type === "video" ? <LightboxVideo /> : slide.type === "pdf" ? <LightboxPdf /> : <LightboxImage />)}</LightboxCarousel>
      <LightboxZoom />
      <LightboxToolbar><LightboxZoomIn /><LightboxClose /></LightboxToolbar>
      <LightboxPrevious /><LightboxNext />
    </>
  )}
</Lightbox>
```
No children = default parts (carousel, Close, Previous, Next). Styled layer: `@rivetjs/ui/lightbox`.

## Rulings (deviations from YARL; user brief 2026-10-08, rulings mine)
- Parts instead of YARL modules + plugin augmentation; every plugin = own subpath (0 B unless imported).
- Modal = cdk `ModalOverlay` > `Modal` (div overlay layer, focus trap + restore, Escape `closeOnEscape`, scroll lock, `inert` outside); container is `role="dialog"` (Modal does not forward role / aria). Fade = CSS on `data-entering` / `data-exiting`, with `motion` neither (`:not([data-motion])`); duration `--rv-lightbox-fade` (inline only for an explicit `animation.fade`; unset = the stylesheet's timing, ui = overlay tokens; gesture settles still use 250 ms).
- Pages and pulls = springs of `../gestures/spring` (2026-12-25; was `Motion1D`): track x + pull y; navigation keeps the visual position and settles to 0 with the speed of the finger, a moving track can be caught. ms options → pace; easing options dropped. Zoom still `Motion1D` (`msToMotion`). One to one from 8 px on (30 px on a button), resistance past the end of a `finite` carousel; page turns at 40 % / 200 px, pull closes past 110 px, both with the way the throw still goes.
- Swipe = Photos app of iOS (user, 2026-12-25; measured from a recording + a `UIScrollView` with paging): critically damped, pace 15 = `7500 / swipe ms` (pulls keep `12000 / ms`), `spacing` 40 px (YARL 30 %); a stiffer spring kicks the page off when the finger lifts. Under 8 px left the track is not caught, so a pull or tap can begin during the soft end.
- Quick swipes (user, 2026-12-25): what the finger did counts, not how far the page still has to go, so every quick swipe is a page (as `UIScrollView` paging). A page caught and put down slowly goes to the nearest one. `state.trail` = pages the track still shows beyond `preload`; they stay drawn until it rests.
- The ground fades as a layer of its own (`pageLayer`, `modal/layers.ts`); `isClear` must read four numbers: `rgb(0, 0, 0)` is black, not clear.
- Buttons, keys, thumbnails, slideshow (`lightboxNavigate` without `ms`): short way (user, 2026-12-25), `turnPage` in `behaviour.ts`: both slides move ≤ 160 px (22 % of a small screen) by a spring of their own (`Controller.turn`), old one out in 100 ms, new one in after 66. Reason: a whole page = up to 300 px per frame on a wide screen, seen as missing frames. Starts in a microtask after `batch(() => {})` (first press on a page delivers late). Turned back = from place and opacity; a finger takes the coming slide over into the track; closing ends it (`endLightboxTurn`). A slide no longer in the window is put back until it faded (not with video / iframe). `animation.navigation` default 420, never longer than `swipe`.
- Layout: container = CSS grid (`top` / `start` / `main` / `end` / `bottom`); carousel in `main`, thumbnails strip in its side's area; toolbar / nav / captions absolutely positioned (styled layer).
- Media sizing CSS only: slide box `container-type: size`; images `max-width/height`, video / embed / PDF `min(100cqw, 100cqh × ratio)` + `aspect-ratio`. Image `sizes` = `min(100vw, ratio vh)`; zoom raises `sizes` to the zoomed width.
- Media sync DOM-driven (no effect): `syncLightboxMedia` after each slide change pauses non-current `<video>` and plays the current `video[data-autoplay]`; afterwards the core scrolls the current thumbnail into view and dispatches `rv-lightbox-view` on the container (Slideshow listens while playing).
- Plugin events: Zoom marks handled events in `lightboxHandled` (WeakSet); core swipe / wheel / arrows skip them and stop while `state.zoom() > 1`.
- Captions render once over the current slide (YARL: per slide). Thumbnails = all slides, native scroll (YARL: windowed animated track); buttons labelled "Go to slide k".
- Embed: iframe only while current (`<Show>`), poster otherwise; leaving unmounts (stops playback). Thumbnails use `poster` only (no provider image requests).
- PDF: `<object type="application/pdf">` + link fallback, mounted for current ± 1; no pdf.js (native viewer, 0 B).
- Slideshow waits by probing the current slide's DOM (`img.complete`, playing `video`) instead of YARL slide-status events.
- Media controls: pointer down in the bottom 40 px of `<video controls>` never swipes (all browsers; YARL WebKit only).
- Server-rendered images (inline) start `complete`; the inline view installs browser listeners on first pointerenter / focusin.
- Share / Fullscreen hide when unsupported — evaluated client-side; an inline server render shows them until a binding re-runs (gap).
- State = plain data + signals (`zoom`, `maxZoom`, `playing`, `captions`, `thumbnails`, `fullscreen`, `gesture`) so plugin parts share it; runtime controllers (motions, timers) in WeakMaps.

## Flight and pictures (2026-12-25, spec `docs/design/specs/2026-12-24-dialogs-design.md` "Lightbox")

| File (Rivet-authored, internal, only `motion.ts` is a subpath) | What |
| --- | --- |
| `motion.ts` | `lightboxMotion`: opens, closes, turns round, fades with less motion. Start here |
| `flight-picture.ts` | the spring of the picture and the fade over the small one at the end |
| `flight-page.ts` | the dimmed page and what fades with it, also while a picture is pulled |
| `flight-way.ts` | measures both ends and says how picture and boxes stand at a share of the way |
| `flight-small.ts` | where the small picture lies and paints (`object-fit`, `object-position`, borders) |
| `flight-origin.ts` | finds the small picture on the page, and what is seen of it |
| `flight-opener.ts` | what opened the lightbox: scroll and focus on the way back |
| `flight-boxes.ts` | arithmetic of boxes |

- `transform` and `opacity` only, played by the browser. While it closes the page only gets lighter.
- No size, corner or color of anybody's styles is known here; everything is read, in pixels of the overlay (`zoom`, scaled parents). Reads first, then writes.
- At rest: no styles, no layers, no frames. An animation of the app on the overlay wins: then this does nothing.
- Built on `../modal/layers.ts` (`pageLayer`, `scaleOf`, `hasOwnMotion`) and `../panel-motion/{frames,layers}.ts`: no engine of its own.
- The small picture on the page is never touched, hidden or copied. The slide's picture lies exactly on it, grows, the cut opens; back the same way, then fades out over it (90 ms).
- `originOf`: `origin(index)`, else the `<img>` with the slide's `thumbnail` / `poster` / `src` / `srcSet` address (pressed one first, then one in sight). `querySelectorAll("img")`, not `document.images` (happy-dom has none that iterates).
- Focus back on the small one, unless a button without the picture opened it ("View all" gets it back); with `focusVisible: isFocusVisible()`: Safari shows a ring after a finger otherwise. `setupGlobalFocusEvents` on opening: a page without cdk buttons knows no modality.
- Four boxes (`Frames`, `data-lightbox-frame`) are part of a slide, `display: contents` at rest: a video or iframe is never moved in the document.
- `LightboxImage` = `span[data-lightbox-picture]` with the small one (`data-lightbox-small`) under the large one. Large: asked for when its slide is current, decoded, laid over at rest (200 ms), then the slides next to it (`state.waiting`). `state.isOrdered = false` (inline, `defaultOpen`): all at once, server HTML has only the large one.
- `state.isSlow` after 500 ms; `state.hasSlowMark`: the counter shows it, not the picture. Failed: small one stays, mark in its corner (`data-corner`), tried again when the slide comes back.
- Known: on the first "next" of a server-drawn lightbox all slides are made anew (list rows of the runtime), as before.

## Tests
- `../tests/lightbox.browser.test.tsx` (core), `../tests/lightbox-plugins.browser.test.tsx` (plugins), `../tests/lightbox-interrupted.browser.test.tsx` (turned round, landing, resized, small picture gone), `../tests/lightbox-motion.browser.test.tsx` (flight, small and large pictures, pull and pages, 15 styles × ltr / rtl: add a case for every new thing that is read or written) — project `cdk-browser`.
- `../tests-components/lightbox.test.ts` + story `app/src/routes/lightbox.tsx` — resumed page: nothing boots, open at slide 2, keys, embed lazy, Escape focus restore, inline after resume.

## Gotchas
- `state.ts` / `behaviour.ts` / `motion.ts` / `flight-*.ts` hold everything that reads `document` (`smallSource`): in a `.tsx` it is RV2001, a `typeof document` guard included.
- URL sanitizer: `data:image/svg+xml` is invalid in `poster` / dynamic thumbnail `src` (`about:invalid#rivet`); tests use plain paths / PNG data URIs.
- JSX types for `<object data>` and video `controlsList` / `disablePictureInPicture` / `disableRemotePlayback` added in `libs/runtime/jsx-runtime.ts` for this module.
- Browser globals in plugin modules only via `getOwnerWindow()` (`../utils/dom.ts`): a bare `location` / `navigator` read is compiler RV2001 (server render), and events are created from the container's window (`rv-lightbox-view`).
- Carousel render function must be an inline arrow in a `.tsx` (resumable).
- State attributes (`data-current`, `data-autoplay`, `data-cover`, …) via `dataBool` (`"true"` / absent; `tests/data-attrs.test.ts` lint); presence markers (`data-lightbox-*`) are `""`. Selectors use presence (`[data-current]`).
- `Lightbox` / `LightboxInline` `containerClass` styles the container (`role="dialog"` gesture surface); default `rv-LightboxContainer`.
- Parts take no `id` / rest DOM props: select them by `data-action` (`close`, `prev`, `next`, `zoom-in`, `captions`, …) / `data-lightbox-*` (docs example steps do).
- Server-rendered `LightboxImage` (inline) binds no `onLoad` / `onError` (status starts `complete`): a cold `load` would boot the resumed page per image, and the runtime's cold-replay form-state restore read `selectionStart` of the replayed `load` event's `null` target (console TypeError; reported to the runtime owner 2026-10-08). No loading / error placeholder on server-rendered images.
- Keyboard navigation is throttled to half the navigation duration (210 ms) only while a key is held (`event.repeat`); single presses all count.
- At rest no `transform` is left on the track.
- FIX2-CDK 2026-11-01: `lightboxThumbnailSrc` finds the smallest `srcSet` width in one pass (no copy + sort; first on ties as before).
- Catching a moving page: `stop()` of the spring rests at the place of the next picture, so nothing steps back (`gestures/CLAUDE.md`; test with a fixed clock in `lightbox.browser.test.tsx`).

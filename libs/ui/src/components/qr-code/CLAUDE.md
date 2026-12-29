# libs/ui/src/components/qr-code

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/qr-code`: a QR code from `value`, with shapes, gradients, an icon in the middle and a face for loading. Rivet's own component on `@rivetjs/cdk/qr-code` (encoder: port of Project Nayuki's generator, MIT).

## Files

| File          | What                                                        |
| ------------- | ----------------------------------------------------------- |
| `qr-code.tsx` | props and markup. Start here                                |
| `qr-view.ts`  | text and options → paths, `viewBox`, size of the icon plate |

## Markup

```
div[data-slot=qr-code][role=img]   gets data-gradient, data-loading, data-invalid
  svg[aria-hidden]                 linearGradient (presets), path.qr-code__body, path.qr-code__eyes
  span[data-slot=qr-code-icon]     --qr-code-icon-size
```

## Invariants

- The server draws all of it. A static `value` ships no script, a live one changes `viewBox` and the two paths in place.
- Dark modules on a light ground in both themes: scanners need it. `--qr-code-fg` / `--qr-code-bg` override.
- Margin 4 unless the app says otherwise (ISO 18004).
- With an icon the level is `H`, else `M`; the encoder raises it as long as the text fits. Modules under the icon are left out, never those of the eyes, timing, format or version.
- No value, or `isLoading`: a pattern that no scanner reads. A text that is too long: empty drawing and `data-invalid`.
- Read once: `color` for the gradient, `size` in pixels, `style`, and whether there is an icon.
- The latest 32 drawings are kept in `qr-view.ts`: several bindings read the same one on every change.

## Tests

- `libs/ui/tests/qr-code{,.server}.test.tsx`; pages: ui-docs `qr-code-*`.

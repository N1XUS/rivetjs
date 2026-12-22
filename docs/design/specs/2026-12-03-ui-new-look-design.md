# New default look for `@rivetjs/ui` (2026-12-03)

Status: Penpot phase reopened 2026-12-04 to cover the whole library (user: finish every component before the redesign). Waves 0 to 6 built and approved 2026-12-03 to 2026-12-04; waves 7 to 12 in progress. Next: separate port plan (§10). Scope: Penpot design only; the library port gets its own plan.

## 1. Intent

- Replace the HeroUI-based default look with a soft, tinted one, modelled on two references the user picked: a lavender dashboard and a misty blue planner.
- Design in Penpot first. Every atom must work alone and inside other components.

## 2. Rulings (user, 2026-12-03)

- **N1:** the new look replaces the default style; it is not an extra preset. Supersedes R3 and R6 of `2026-10-11-ui-identity-design.md`.
- **N2:** two palettes as themes of one system: Lavender and Mist.
- **N3:** main action colour = ink navy, not Rivet indigo.
- **N4:** no hatch texture, no glow (tried in Penpot, dropped).
- **N5:** atoms first, each checked standalone and in composition.
- **N6:** the current Rivet UI design may be thrown away completely. Sizes, spacing, radii, pills, token names and component anatomy are free to change; nothing visual is kept for compatibility.
- **N7:** showcases use linked instances of the real components, never local stand-ins. A component that does not exist yet is built first, or the example is left out. Only layout boards, surface recipes and plain text may be local.
- **N8:** one Penpot page per component, not one shared page.
- **N9:** every form control has two variants. Primary: white fill (`bg.field`), outset shadow. Secondary: grey fill (`bg.sunken`), inset shadow. Applies to Input, Field, Text area, Checkbox, Radio, Switch and Kbd (user 2026-12-04), and from wave 9 on to every field-like control (select, combo-box, number, search, OTP, date / time / colour fields, tag input, drop-zone, prompt input). Port note: Button's existing "Secondary" variant is a different thing (raised white button); the port renames one of the two.

## 3. Goals, non-goals, failure

- Goals: token set with Rivet's CSS names; atoms as Penpot components with variants; proof compositions; dashboard + planner screens in both themes.
- Kept: component behaviour, accessibility floor, AA contrast, lucide icons.
- Non-goals: library CSS, component behaviour or API changes, motion. Every `@rivetjs/ui` component gets a Penpot page except four with nothing static to draw (animation or behaviour only): pressable-feedback, morph, item-morph, scroll-shadow.
- Failure: compositions that need detached instances; lookalike copies of one atom; text under AA; depth so heavy that everything floats.

## 4. Approaches

| Approach | Trade-off | |
| --- | --- | --- |
| Extra look preset beside Glass / Mauve | Safe, default untouched; bound to today's anatomy and sizes | rejected (N1) |
| New default, designed from scratch (N6) | No visual limits; docs, tests and `DESIGN.md` follow at port time | **picked** |
| One blended palette | Half the colour work; loses the character of both references | rejected (N2) |

## 5. Design rules

- **Light from above:** white top edge + soft tinted shadow. Elevation scale (2026-12-04, geometry from the rivet-family file "18 · Shadows"): sunken (−1), flat (0, no shadow), resting (1), raised (2), lifted (3), floating (4), overlay (5), dialog (6); specials outlined, glow, ink, focus. See §6b.
- **Shadow ownership:** the outermost surface owns the shadow; children inside it go flat. Exception: a control raised out of a sunken shell (keycap in a search field, segment thumb in its track).
- **One ink fill per group:** primary button, selected day, active nav item.
- **Concentric radii:** child radius = parent radius − padding (existing rule, kept).
- **Saturated colour** only in data, status and avatar gradients. Status is never colour alone.
- **Focus:** indigo ring with a 2 px surface-coloured gap. Indigo on ink alone is 2.87:1, under the 3:1 minimum, so the gap is required.

## 6. Tokens (wave 0)

Penpot names stay (`bg.canvas`, `text.muted`, …) and become the CSS names at port time (`--bg-canvas`). The first column only maps to today's CSS for the port.

| Today's CSS | Lavender | Mist | Penpot token |
| --- | --- | --- | --- |
| none (app shell) | `#DBDCEE` | `#A9BDC8` | `bg.backdrop` |
| `background` | `#F2F2FA` | `#DEE9EF` | `bg.canvas` |
| `surface` | `#F5F5FD` | `#E8F0F6` | `bg.card` |
| `surface-secondary` | `#EBEBF7` | `#D3E1E8` | `bg.sunken` |
| `surface-tertiary` | `#EEEEF8` | `#CDDEE6` | `bg.panel` |
| `overlay`, `segment` | `#F8F8FE` | `#F1FAFF` | `bg.rail` |
| `default` | `#E3E3EC` | `#CCDAE2` | `bg.hover` |
| `field-background` | `#FFFFFF` / `#EBEBF7` | `#FFFFFF` / `#D3E1E8` | `bg.field` (primary) / `bg.sunken` (secondary) |
| `foreground` | `#161B36` | `#161B36` | `text.primary` |
| `muted`, `field-placeholder` | `#5C6178` | `#4A5763` | `text.muted` |
| `accent` | `#161B36` | `#161B36` | `ink.base` |
| `accent-hover` | `#363F6B` | `#363F6B` | `ink.to` |
| `accent-foreground` | `#FFFFFF` | `#FFFFFF` | `ink.on` |
| `focus` | `#1A54F0` | `#1A54F0` | `focus.ring`, `shadow.focus` |
| `link` | `#1A54F0` | `#1444CC` | `text.link` |
| none (secondary text) | `#3F4459` | `#38444F` | `text.secondary` |
| none (checkbox, radio outline) | `#7A7E96` | `#6A7A87` | `line.control` |
| `success` / `-soft` / `-soft-foreground` | `#00882A` / `#D3F1D9` / `#007529` | `#00882A` / `#C9E7D0` / `#006C20` | `status.success` / `soft.success` / `text.success` |
| `warning` / `-soft` / `-soft-foreground` | `#AA6400` / `#FEE2C9` / `#975200` | `#AA6400` / `#F4D9C0` / `#8F4B00` | `status.warning` / `soft.warning` / `text.warning` |
| `danger` / `-soft` / `-soft-foreground` | `#D93636` / `#FFDDD8` / `#B43936` | `#D93636` / `#FBD3CF` / `#AA2F2D` | `status.danger` / `soft.danger` / `text.danger` |

- `muted` is darker than today's Penpot value: the old ones fell to 4.14:1 (Lavender) and 4.24:1 (Mist) on `default`. New worst case outside `backdrop`: 4.79 and 5.16.
- `muted` text is not allowed directly on Mist `backdrop` (3.81:1).
- Status text ≥ 4.6:1 on every fill except `backdrop`, and on its own soft fill; white on solid status ≥ 4.6:1. Today's `danger` as text fell to 3.61:1 in Mist.
- These figures are WCAG only. APCA runs through the existing audit in `libs/ui/src/theme/contrast.ts` at port time.
- **Shadows:** `shadow.sunken`, `shadow.resting`, `shadow.raised`, `shadow.lifted`, `shadow.floating`, `shadow.overlay`, `shadow.dialog`, `shadow.outlined`, `shadow.glow`, `shadow.ink`, `shadow.focus`; `bg.scrim` (colour). Core helper tokens `shadow.spread.contract.{1,2,3,5,8,12,20,30}` (negative spread).
- **Radius:** small parts 6, controls 10, fields 14, cards 20, overlays 28. Controls and cards no longer share one value.
- **Spacing:** 4, 8, 12, 16, 24, 32, 48.
- **Control heights:** 32, 40, 48; 24 for small chips, key caps and the smallest avatar (`size.xs`). `radius.full` is for avatars and badges only.
- **Type:** Figtree, sizes as on the Foundations board. Whether the kit ships a font is decided at port time.
- **Data:** teal `#00919F`, violet `#8062D0`, purple `#9101FE`, blue `#2502FE`, sky `#0089D5`; ≥ 3:1 on canvas and card in both themes. The reference teal and sky were under 2:1, so they are darker.

### 6b. Elevation scale (2026-12-04)

- Source: rivet-family Penpot team, file "Новий файл 1", page "18 · Shadows" (six-level Stripe-style scale, contracted spread). Geometry adopted; tint stays ours (lavender `70,72,130`, mist `52,84,120`, dark black), plus our white top edge.
- Negative spread: Penpot shadow tokens reject a literal negative spread; reference a `shadow.spread.contract.N` spacing token instead (same trick as the source file).

| Token | Level | Light recipe (inset edge omitted) | Use |
| --- | --- | --- | --- |
| `shadow.sunken` | −1 | inset 0/1/2 | inputs, wells, tracks, Secondary controls |
| none | 0 | | in-flow content |
| `shadow.resting` | 1 | 0/1/3/−1 .16 + 0/2/5/−1 .12 | quiet tiles, slider thumbs, contained controls |
| `shadow.raised` | 2 | 0/1/2 .10 + 0/4/8 .12 | cards, buttons, Primary controls |
| `shadow.lifted` | 3 | 0/4/6/−2 .08 + 0/10/15/−3 .16 | hover lift, featured card, value bubble |
| `shadow.floating` | 4 | 0/2/4 .08 + 0/16/32 .20 | menus, popovers, tooltips, pickers |
| `shadow.overlay` | 5 | 0/8/16/−8 .20 + 0/25/50/−12 .26 | drawers, sheets, toasts, sticky bars |
| `shadow.dialog` | 6 | 0/30/60/−30 .30 + 0/50/100/−20 .28 | modal, alert dialog (over `bg.scrim`) |
| `shadow.outlined` | special | 1 px ring .08 + 0/10/36 .12 | floating panel with hairline edge |
| `shadow.glow` | special | 0/8/20 `#1A54F0` .16 + 0/0/36 `#01EEF9` .22 | brand moment, AI working state; never focus |

- Rules: one level at a time (hover swaps raised to lifted, never stacks); choose by overlap and behaviour, not importance; depth is not focus.
- `bg.scrim`: lavender `#161B3652`, mist `#1A2A3852`, dark `#000000A6`.
- Dark: same geometry, black at higher opacity, white top edge .06 to .09. Open: dark floating levels may also lift fill (`bg.rail`) as the source file recommends; decided per component in wave 7.

### 6a. Dark themes (wave 6)

- Four themes in Penpot group `Palette`: Lavender, Mist, Lavender Dark, Mist Dark. Dark themes = `core` + `theme/dark-core` + `theme/<palette>-dark` (later sets override `core`).
- Depth order flips the light logic but keeps its meaning: sunken is darkest, then canvas, panel, card, field, rail (floating) is lightest. Shadows become black at higher opacity with a faint white top edge (`rgba(255,255,255,.04–.08)`).

| Token | Lavender Dark | Mist Dark |
| --- | --- | --- |
| `bg.backdrop` / `bg.canvas` / `bg.panel` | `#0B0C16` / `#12131F` / `#161827` | `#0A1015` / `#10181E` / `#142029` |
| `bg.sunken` / `bg.card` / `bg.field` / `bg.rail` | `#0E0F1A` / `#1A1C2B` / `#272A3F` / `#212436` | `#0C1318` / `#17222A` / `#22313C` / `#1E2B35` |
| `bg.hover` / `bg.badge` | `#2A2D42` / `#2B2E47` | `#26343F` / `#263542` |
| `text.primary` / `.secondary` / `.muted` | `#ECEDF7` / `#B9BBD0` / `#9497AF` | `#E8F0F5` / `#B3C2CC` / `#8D9EAA` |
| `line.subtle` / `line.highlight` / `line.control` | `#2A2C40` / `#2E3148` / `#7E82A3` | `#24323C` / `#2C3B46` / `#788B99` |
| `text.link` | `#93B2FF` | `#8AB8FF` |
| `text.success` / `.warning` / `.danger` | `#5FD98A` / `#F2B566` / `#FF8F87` | `#5BD48A` / `#EEB363` / `#FF8A82` |
| `soft.success` / `.warning` / `.danger` | `#13331F` / `#3A2810` / `#3D1A1C` | `#10301F` / `#36270F` / `#3A1A1B` |

- `theme/dark-core` (both dark themes): ink inverts to a light fill with navy text: `ink.base #E6E7F5`, `ink.from #F0F1FA`, `ink.to #C8CAE4` (hover), `ink.on #161B36`; `focus.ring #7A9BFF`; data lifted for dark surfaces: teal `#00A3B2`, violet `#9479E0`, purple `#B15CFF`, blue `#6B86FF`, sky `#2AA2E8`. Status fills unchanged (white on them ≥ 4.6:1).
- Contrast (WCAG, worst surface excluding backdrop): text.primary ≥ 10.9, secondary ≥ 6.9, muted ≥ 4.55 (on `bg.badge`), link ≥ 6.2, status text ≥ 5.5 and ≥ 6.8 on its soft fill, `line.control` ≥ 3.77 on `bg.field`, data ≥ 4.5 on card, ink ≥ 13 on card, `ink.on` on ink 13.8. Focus ring on light ink is 2.15:1, so the 2 px surface gap stays required (same rule as light).
- New `core` token `status.danger-to #B42F2F` (white 6.2:1): Danger Button hover and pressed. They used `text.danger`, which turns pink in dark.
- **White on colour** (avatar initials and icons on gradients): `status.on`, not `ink.on`. `ink.on` means "on the ink fill" and turns navy in dark.
- **Primary Button / Icon button fill:** solid `ink.base`. The light gradient (`ink.from` to `ink.to`) was a literal Penpot gradient, which cannot bind tokens and stayed navy in dark. The port may draw `linear-gradient(var(--ink-from), var(--ink-to))`; Penpot shows the solid fill.
- **Token audit:** icon tint overrides set by script lost their tokens on many instances (async apply), leaving literal hex that ignores themes. Wave 6 rebound every literal stroke and fill on every page (light hex to token; white by its ink / status / gradient parent). Check after any scripted recolour: no shape may keep a colour without a token, except avatar gradients.

## 7. Contract for each atom

- **Anatomy:** named slots (`start`, `label`, `end`), swappable content, auto layout.
- **Variants:** `Size`, `Variant`, `State` (default, hover, pressed, focus, disabled; selected, invalid, pending where they exist).
- **Context:** Penpot has no CSS-like parent context, so a nested look is a variant: `standalone`, `in-field`, `in-group`, `on-accent`. Added only where the look changes.
- **Sizes:** 32 / 40 / 48.
- **Specimen:** variants, then standalone on `background` and `surface`, then inside each real parent.
- **Icons:** lucide only. The Foundations "In use" section now holds linked instances (Item rows, Input, Segment, Day cells); the hand-drawn version was removed in wave 6.
- **Done when:** every proof composition uses linked instances, both themes are exported and reviewed, and nothing overflows with a long label.

## 8. Waves

| Wave | Atoms | Proof compositions |
| --- | --- | --- |
| 0 | Tokens completed | Foundations board |
| 1 | Icon, Label, Helper text, Separator, Spinner; Surface as a recipe | form card, pending action, toolbar |
| 2 | Button, Icon button, Kbd, Chip, Badge, Avatar, Input, Field | Button group, Toolbar, Avatar group (components); member card, delete dialog |
| 3 | Checkbox, Radio, Switch, Text area | InputGroup, checkbox and radio groups, settings form |
| 4 | Item row, Day cell, Segment item | Menu, ListBox, Sidebar, Calendar, Segment |
| 5 | none | Dashboard and planner screens |
| 6 | Dark themes | all boards again |
| 7 | Modal (sizes, scroll inside / outside, stacked actions on narrow), Alert dialog, Drawer, Sheet (inset non-modal, peek, pinned actions), Popover, Tooltip (arrow on four sides, shortcut / rich content), Hover card, Toast (status, progress, undo, collapsed / expanded stack), **Notification** (new: message, approval, security, download, read / unread), Alert, Empty state, Skeleton, Progress bar, Progress circle, Meter, Status (+ avatar presence: online / away / busy / offline, shape not colour alone) | overlays over a screen, feedback states |
| 8 | Navigation: tabs, breadcrumbs, pagination, link (inline / standalone / navigation, visited, external), button compositions (split, toggle, price), navbar, header, app-layout, accordion, disclosure (+ group), stepper, timeline, floating-toc, command, context-menu, dropdown | pending |
| 9 | Form extras: select, combo-box, autocomplete, native-select, inline-select, tag (+ group), toggle-button (+ group), checkbox / radio / switch groups, fieldset, form, number-field, number-stepper, slider (range, steps, midpoint fill, value bubble, paired number field), rating, chip selection check in the icon slot, input-otp, search-field, drop-zone | pending |
| 10 | Date, time, colour: date-field, date-input-group, date-picker, date-range-picker, time-field, time-picker, calendar-year-picker, range-calendar, color-* | pending |
| 11 | Data display: money type tokens (amount, rate, tabular figures) + eyebrow label, rich list (connector lines, grouped actions, settings list, empty), table, data-grid, cell-*, list-view, description-list, kpi (+ group), trend-chip, number-value, charts, item-card family, feature-list, file-tree, kanban, scheduler, masonry, carousel, lightbox, qr-code, code-block, markdown, typography, widget, compare, holo-card, resizable, scroll-area; Event and Stat card become components and the Screens page switches to them | pending |
| 12 | AI and chat: AI elements (plan with progress, approval card, artifact preview, sub-tasks, error recovery), chat-*, chain-of-thought, prompt-input family, prompt-suggestion, streaming-text, text-shimmer, emoji-reaction-button | pending |

- **Source of the wave 7 to 12 extras:** the rivet-family Penpot file "Новий файл 1" (pages 4 to 44), reviewed 2026-12-04; ideas adopted, its colour themes, serif display font and token naming not. Right-to-left specimen on pages where direction matters (placement, sides, stacks).
- **Surface is a recipe, not a component:** Penpot component copies cannot receive new children. Style any board with fill + radius + shadow: sunken (`bg.sunken`, `shadow.sunken`), flat (`bg.sunken`, no shadow), raised (`bg.card`, `shadow.raised`), floating (`bg.rail`, `shadow.floating`).
- **Sunken shell with a raised child:** clip the shell's content, otherwise Penpot adds the child's shadow to the shell's own and draws a halo.
- **Chip (2026-12-05):** Variant × Color × Size = 4 × 5 × 3 (60). Primary = solid (Default `bg.hover`, Accent `ink.base` / `ink.on`, status `status.*` / `status.on`); Secondary = `bg.hover` + coloured text; Tertiary = no fill + coloured text; Soft = `bg.sunken` (Default) / `bg.badge` (Accent) / `soft.*` + `text.*`. Small 24 (`radius.xs`, pad 8, gap 4, `type.caption`, icons 16), Medium 32 (`radius.sm`, pad 12, gap 4, `type.label`, icons 16), Large 40 (`radius.md`, pad 16, gap 8, icons 20). Slots: Start icon (or Status dot), Label, Remove icon. Vibrant palette = Primary Accent with `data.*` fills; Custom = Soft + `radius.full`.
- **Badge (2026-12-05):** Variant × Color × Size × Type = 3 × 5 × 3 × 2 (90). Primary = solid (Default `line.control`, Accent `ink.base`, status `status.*`; text `ink.on` / `status.on`); Secondary = `bg.badge` + coloured text (quiet counters in menus / item rows / nav, readable on `bg.hover` rows); Soft = `bg.sunken` (Default) / `bg.hover` (Accent) / `soft.*` + `text.*`. Count: Small 16 (pad 4, `type.caption`), Medium 20 (pad 8, `type.caption`), Large 24 (pad 8, `type.label`); `radius.full`; hidden Icon slot (bell, 12 / 16) for icon badges. Dot: 8 / 10 / 12; Secondary / Soft dots use the text colour (a pale dot is invisible). Placement = anchor offset 25 % past the corner (top/bottom × left/right), not a variant. Old Tone × Type remapped: Neutral → Secondary Default, Danger → Primary Danger, Ink → Primary Accent (all Medium).
- **Button / Icon button variants (2026-12-04):** Primary (`ink.base`), Brand (new core `brand.base` #0360FA logo blue / `brand.to` #0250D2 hover / `brand.on` white, constant across themes, `shadow.raised`), Secondary (raised `bg.rail`), Tertiary (flat `bg.hover`, hover `bg.badge`), Outline (no fill, 1 px `line.subtle`), Ghost, Danger, Danger soft (`soft.danger` + `text.danger`; hover `shadow.resting`, pressed `shadow.sunken`). Pill = new core `radius.full` (999). Brand logos (`Logo/google|github|apple`, from `@thesvg/icons`) live on the Icon page for the social sign-in example only.
- **Close button** is Icon button (ghost) with the `x` icon; no separate component. Search field and select trigger are Input with hidden slots shown.
- **Button, Input:** all states exist at Medium; Small and Large have the resting state only. Optional icons and key hint are hidden layers, shown and swapped per instance.
- **Swapping an icon by script:** resize the slot to 24, swap, resize back, recolour. Swapping at 16 or 20 leaves the paths at the wrong scale.
- **Avatar:** `Shape` round (people) or square (teams, workspaces; radius 6 / 10 / 10 / 14 by size); `Fill` neutral or gradient: violet `#8062D0` to `#5A3DB0`, teal `#00808D` to `#005C7E`, blue `#3B6FE0` to `#2F3FB0`. White text is at least 4.5:1 on every stop. The In group ring exists for round avatars with initials.
- **Helper text** wraps at a fixed width; its icon stays on the first line.
- One Item row serves ListBox, Menu and Sidebar.
- Review with the user after each wave.
- Penpot pages (N8): Foundations, one page per component (Icon, Label, Helper text, Separator, Spinner, Surface, Button, Icon button, Chip, Badge, Kbd, Avatar, Input, Field, Button group, Toolbar, Avatar group, Checkbox, Radio, Switch, Text area, Item row, Day cell, Segment item), Compositions, Screens. Each component page holds its variants and its own examples.
- Split status (2026-12-04): done. Every page checked in Lavender and Mist; old `Atoms` page deleted (no links into it); `Page 1` renamed Foundations.
- Z-order in variant matrices: a backdrop (e.g. Spinner's ink strip) must sit below the variant container: in that board `parentIndex` 0 painted on top, so the strip moved to the last index (`setParentIndex`).
- **Checkbox, Radio:** 20 px box, 8 px gap to the label; Checkbox radius `radius.xs` (6), Radio fully round. Unchecked: field fill of the variant + 1.5 px `line.control` inner stroke; checked: `ink.base` fill (hover `ink.to`), lucide `check` / `minus` (14 px) or an 8 px dot in `ink.on`. Values: Checkbox Unchecked / Checked / Indeterminate, Radio Unselected / Selected. Label is a layer (hide it for a bare box); long labels wrap with the box on the first line.
- **Switch:** track 36×20 (radius 10), 2 px padding, 16 px thumb. Off: field fill + `line.control` stroke, thumb `line.control`. On: `ink.base` track, flat `ink.on` thumb. In settings rows the label is hidden and the switch sits at the row end.
- **Text area:** Input recipe at 280×96, padding 12, text top-aligned and wrapping; States Placeholder, Filled, Hover, Focus, Invalid, Disabled; hidden `Counter` caption at the bottom end.
- **Ink-filled small controls** (checked Checkbox, selected Radio, Switch on; Primary): `shadow.ink`, not `shadow.raised`: the raised white top highlight reads as a stray edge on ink, and a shadowed thumb inside a shadowed track draws a halo. Children of the control stay flat.
- **Focus on round or pill controls:** Penpot draws a spread shadow with the shape's own radius, so `shadow.focus` comes out square on a 20 px circle. Radio and Switch use a `Ring` layer instead (2 px `focus.ring` stroke, 4 px outside the control, transparent gap). Radio radius is a literal 10, not `radius.full`. At port time CSS `box-shadow` follows the radius, so the library uses `shadow.focus` everywhere.
- **Secondary placement:** Secondary fields go on cards or the canvas, not inside a sunken panel: grey inset on grey inset loses its edge (seen with Text area). Primary works everywhere.
- **InputGroup** is a layout, not a component: Input and Button (or Icon button) in a row, gap 8, both 40 high; the Input fills the rest of the row.
- **Wave 3 compositions** (Compositions page): InputGroup (field + action, filled value + copy, search + filters) and a settings form card (Field, Text area, radio group, checkbox group, Switch row, Separators, Cancel / Save). Checkbox and radio groups also appear on their own pages (on a card and in a sunken panel).
- **Item row:** `Size` Medium 40 (sidebar) / Small 32 (menu, listbox); `Tone` Neutral / Danger; `State` Default, Hover (`bg.hover`), Focus (`bg.hover` + 2 px inner `focus.ring` stroke, inside so popovers can clip), Selected (Check slot shown), Current (`ink.base` fill, `ink.on` text and icon, flat), Disabled; Danger has Default and Hover (`soft.danger`) only. Radius 10, gap 8, padding 12 / 8 across and 10 / 6 down: one line gives 40 / 32, long labels wrap and the row grows. Slots: Start icon (shown), Badge, Kbd, Check, Chevron (hidden).
- **Popover surface** (Menu, ListBox): `bg.rail`, `shadow.floating`, radius 14, padding 4, so rows keep radius 10. Call: popovers take the field radius (14), not the overlay radius (28); dialogs keep 28. Separators in menus are inset 12.
- **Sidebar:** raised card, padding 10 (radius 20 − 10 = row radius 10), Medium rows, one Current row, section captions in `text.muted`.
- **Day cell:** 40×40, Day layer radius 10. States: Default, Hover, Focus (inner ring), Today (4 px dot), Selected, Range start, In range, Range end (ink ends, `bg.hover` band behind), Outside (`text.muted`), Unavailable (muted, struck through), Disabled. The grid has no gaps so the band is continuous.
- **Segment item:** 32 high, radius 10, padding 12. Default `text.secondary`; Hover `bg.hover`; Selected `bg.field` + `shadow.raised` (the raised thumb); Focus inner ring. Track (layout, not a component): `bg.sunken` + `shadow.sunken`, radius 14, padding 4, gap 4, clipped.
- **Penpot layer order:** in a flex board the lowest `parentIndex` paints on top, and absolute children paint above flow children. A backdrop layer (range band) stays in the flow at the highest index; the content on top is absolute at index 0.
- **Focus on transparent boards:** Penpot draws a shadow of a board with no fill around its children's outlines, so `shadow.focus` on a transparent item traces the text. Transparent items (Item row, Day cell, Segment item) show focus as a 2 px inner `focus.ring` stroke.
- **Wave 4 compositions** (Compositions page): Menu (Kbd, Chevron, Danger), ListBox under a select trigger, Sidebar, Calendar (December 2026, today, a 14 to 18 range, an unavailable day), planner bar with a Segment.
- **Screens page** (wave 5), 1440×960 each, both from linked instances on surface recipes:
  - Shell: `bg.backdrop`, padding 24; app surface `bg.canvas`, radius 28, `shadow.floating`, padding 16; Sidebar (raised card, Item rows Medium, one Current) + main column, gap 16.
  - Dashboard: greeting + search Input (⌘K) + bell Icon button with Badge + Avatar; four KPI cards (label with icon, value in `type.title`, Chip trend); bar chart card with Segment (Week / Month / Quarter); Due today card (Checkbox rows + Chips); Team activity card (Avatar + name, activity, status Chip, time, ellipsis Icon button, Separators).
  - Planner: planner bar (Today, arrows, range title, Segment, Primary New event); mini Calendar (Day cells); My calendars card (Checkboxes + data swatches); week grid with Day cell headers, hour lines (Separators), event blocks and a now line.
  - Local by design (no component yet): chart bars (`data.*` fills, top radius 6), legend dots, event blocks (`bg.hover`, radius 6, 3 px `data.*` bar, clipped; a 1 h block shows start time only), now line (`status.danger`). Candidates for components if the port needs them: Event, Stat card.
- **Penpot `box` gaps** take only spacing tokens (4, 8, 12, 16, 24, 32, 48); odd values (2, 10, 20) are set as literal layout values.
- **Penpot API limits:** a main component cannot move to another page, so it is created on its own page from the start. Tokens apply asynchronously to the open page: do not switch page in the same call that applied them.
- **Wave 7 (2026-12-04), recipes:**
  - New token `type.body-sm` (Figtree 14 / 400 / 1.45): secondary copy inside Alert, Toast, Notification, dialogs; keeps descriptions smaller than titles.
  - Status: dot S 6 / M 8 / L 10, colours Default `line.control`, Accent `ink.base`, Success / Warning / Danger `status.*`; Pulse = halo outside the dot box (does not shift the label).
  - Presence (avatar corner): Online / Away / Busy / Offline differ by shape too (filled, clock hands, minus, hollow); `bg.card` ring; sizes 10 / 12 / 16.
  - Progress bar / circle / Meter tracks always sunken-looking (`bg.hover`); circle shows the value inside at Large only.
  - Skeleton: `bg.hover`, shapes Line / Circle / Block; a loading card matches the loaded card's size (lines centred on text lines, block sized like the button it stands for).
  - Alert: inline, level 0, soft status fill; slots Indicator, Title, Description, Actions, Close.
  - Toast: `bg.rail` + `shadow.overlay`, radius lg; slots Progress, Actions (Undo / Retry). Collapsed stack: front card full width, older cards 9 px narrower per step, 12 px lower, contents hidden.
  - Notification: Type Message / Approval / Security / Download × Read; unread = Status dot.
  - Empty state: Default (on the surface) / Outline (dashed edge for drop areas); Small / Medium / Large.
  - Tooltip: ink surface, `shadow.ink`, arrow on four sides; Text / Shortcut / Rich content.
  - Popover: `bg.rail`, `shadow.floating`, radius md, padding 16, width 256, 6 px arrow in the surface colour, 6 px gap to the trigger. The arrow reads only against a darker backdrop; on a same-colour card it disappears (expected).
  - Modal: `bg.rail`, `shadow.dialog`, radius xl; Small / Medium / Large, scroll Outside / Inside, Narrow = stacked actions. Alert dialog: status icon tile, Danger confirm for destructive.
  - Drawer: four placements, inner corners radius xl, handle on Bottom / Top. Sheet: Peek / Expanded bottom, Inset on large screens (no scrim; page content reflows beside it).
  - Overlays in use sit centred over a `bg.scrim` screen.
- **Penpot layout pitfalls (wave 7 visual pass):** sizes read right after creating a flex board are stale, so positions computed in the same call land wrong (variants off-centre in matrix rows, overlays off-centre in scenes). Re-centre in a later call. Matrix rows use per-row heights (tallest variant + 48) where variant sizes differ a lot (Empty state); cards side by side in an In use row share one height.

## 9. Calls made for the user (correct any)

- Lavender is the default palette; Mist ships as the second theme.
- Today's Rivet look is dropped, not kept as a preset (N6).
- Buttons change from pill to `control-radius` 10. Chips are 6 (small) and 10 (medium), badges and avatars are round.
- Primary is the default form control variant.
- Logo gradient stays on brand surfaces only.

## 10. After Penpot

- Separate plan for the port: theme tokens and presets, component CSS, theme builder, docs, screenshots.
- `DESIGN.md` and `TWEAKS.md` change with that code. Until then the current look stays the rule for library work.

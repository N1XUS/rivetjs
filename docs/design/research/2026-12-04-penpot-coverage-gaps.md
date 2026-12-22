# Penpot coverage gaps vs `@rivetjs/ui` (2026-12-04)

- Rule (user 2026-12-04): every ui variant axis + every `apps/ui-docs/examples/*` example gets a Penpot counterpart. Same or more, never fewer.
- Sources: `tv()` variant configs in `libs/ui/styles/src/components/*/*.styles.ts` (dumped), example inventory (976 lines, per-example tsx read).
- `[b]` = behaviour-only example, no own visual. `custom-styles` examples: open question (see end).
- Status: ✅ covered · ◐ partial · ❌ missing.

## Variant axes missing on existing Penpot components

| Penpot component | ui axes | Missing in Penpot |
| --- | --- | --- |
| Separator | orientation, variant default/secondary/tertiary | ✅ (2026-12-04: 3 variants, all examples) |
| Spinner | color accent/current/danger/success/warning, size sm–xl | ✅ (2026-12-04: 6 colours, Small–Extra large, all examples) |
| Surface / Card | surface + card variant default/secondary/tertiary/transparent | ✅ (2026-12-04: Surface 4 variants, Card 4 × Vertical/Horizontal with media/icon/close/footer slots, all 11 examples) |
| Button | variant brand/primary/secondary/tertiary/outline/ghost/danger/danger-soft, size, fullWidth, isIconOnly | ✅ (2026-12-04: 8 variants × 8 states/sizes, all visual examples incl. social logos, custom pill); ◐ outline Button group waits for Button group re-pass |
| Icon button | close-button | ✅ (2026-12-04: same 8 variants as Button; close button = Ghost `x`, custom icon, custom round) |
| Chip | variant primary/secondary/tertiary/soft × color 5 × size sm/md/lg | ✅ (2026-12-05: 60 variants, all examples incl. statuses, with icon, vibrant palette, custom pill; removable chips kept in "With icons") |
| Badge | variant primary/secondary/soft × color 5 × size 3 × placement 4 | ◐ (2026-12-05: 90 variants + icon slot, all 8 examples + on-control built; examples export not yet verified) |
| Avatar | color default/accent/success/warning/danger × variant default/soft, image | ◐ own fills (Blue/Teal/Violet); ❌ soft, ❌ status colors, ❌ image |
| Avatar group | isGrid, overlap clip/ring, max/count | ❌ grid, ring overlap, count bubble |
| Input / Input group | fullWidth, variant; group prefix/suffix slots | ◐; ❌ text prefix/suffix, button suffix, kbd, chip, spinner suffix, textarea composer |
| Checkbox / group | variant, sizes (rounded 4 sizes), custom indicator, tiles | ❌ round sizes, ❌ tile cards, ❌ group layout |
| Radio / group | variant, horizontal, tiles, custom indicator | ❌ horizontal, ❌ tiles (delivery/payment) |
| Switch / group | size sm/md/lg, thumb icons, label position, group orientation, fieldset | ❌ sizes, ❌ thumb icons, ❌ label before, ❌ group |
| Text area | variant, fullWidth, rows, resize handle | ❌ rows, ❌ resize handle |
| Segment | variant default/ghost × size sm/md/lg, separators, icon-only, icon-expand | ❌ ghost, ❌ sizes, ❌ separators, ❌ icon-only/expand |
| Item row (list-box, menu-item, list-view) | variant default/danger; list-view primary/secondary | ❌ avatar + description rows, ❌ section header, ❌ list-view variants, ❌ action bar, ❌ scrollbar modes |
| Day cell (calendar family) | calendar, range, year picker, date(-range) picker | ❌ calendar compositions: year grid, indicators, 2 months, invalid range, picker field + popover, presets, time rows |
| Status | color, size, pulse | ✅; ❌ placement on avatar / chip |
| Progress bar / circle / Meter | color, size | ✅ axes; ❌ label + output layouts, circle with label, stroke widths |
| Skeleton | animationType none/pulse/shimmer | ❌ animation types; ❌ profile/list/grid/text compositions |
| Alert | status | ◐; ❌ actions end, bullet list, spinner indicator, close button |
| Toast | variant, placement 6 | ◐; ❌ placements, title-only, loading → success, custom indicator |
| Empty state | variant, size | ◐; ❌ minimal, full height, avatar / avatar-group media |
| Tooltip | placement, arrow | ◐; ❌ arrow variants, avatar / chip / help-icon triggers |
| Popover | placement, arrow | ◐; ❌ arrow, interactive profile card |
| Hover card | placement | ◐; ❌ placements, arrow, image preview |
| Modal | size xs/sm/md/lg/cover/full, scroll, variant blur/opaque/transparent, placement | ◐ 4 sizes; ❌ xs/cover/full, ❌ backdrop variants, ❌ placements, ❌ form modal |
| Alert dialog | size xs–cover, status, backdrop | ◐ status; ❌ sizes, backdrops, placements, custom icon |
| Drawer | placement, backdrop | ◐ placement; ❌ backdrop, handle, navigation drawer, form drawer |
| Sheet | placement 4, detached, backdrop | ◐ bottom/inset; ❌ top/left/right, detached, action sheet, nested, list picker, snap points |
| Link | icon start/end, underline hover/always/none, offset | ◐; ❌ icon placement, underline modes |
| Breadcrumbs | disabled, separator, inline select, overflow | ◐; ❌ disabled, custom separator, inline select, overflow menu |
| Tabs | variant primary/secondary, align start/center/end | ✅ (2026-12-04 Line + Segmented, all 9 visual examples) |
| Pagination | size sm/md/lg | ◐; ❌ sizes, prev/next only, summary, page-size select, ellipsis, custom icons |
| Disclosure / Accordion | accordion variant default/surface | ◐; ❌ leading icons, no separator, disabled, custom indicators, FAQ, button trigger, group |
| Stepper | orientation, size sm/md/lg | ◐; ❌ sizes, bullet, icon steps, loading step, package tracking, onboarding with action, custom colour |
| Timeline | axis center/start, placement alternate/start/end, density, size | ◐ start axis only; ❌ center/alternate, compact, sizes, chip/version/log items |
| Dropdown / Menu | menu-item default/danger | ◐; ❌ descriptions, multi + section selection, submenus, avatar account menu, standalone menu |
| Context menu | — | ◐; ❌ disabled items, selection, sections |
| Command | size sm/md/lg, backdrop | ◐; ❌ sizes, backdrops, launcher chips, split preview, dev rows |
| Floating TOC | — | ◐; ❌ hierarchy levels, left placement, in-page card, virtualized list |
| Button group | orientation, fullWidth | ❌ variants × 6, sizes, vertical, full width, disabled, no separator, gallery (fork + count, reactions, prev/next) |
| Toolbar | orientation, isAttached | ❌ vertical, attached, with button groups |
| Toggle button / group | variant default/ghost, size, icon-only; group detached/orientation/fullWidth | ◐; ❌ ghost, sizes, disabled, group sizes/vertical/full width/detached, single select with labels |
| Navbar | size sm/md/lg, position static/floating/sticky, maxWidth | ◐; ❌ sizes, positions, docs site (version chip, search kbd, theme), dropdown nav, menu panel, compact editor bar |
| Header | ui `Header` = section label (header-basic) | ❌ section label (Penpot "Page header" is extra) |
| App layout | sidebar default/outline, inset/floating, collapsible, aside, toolbar/footer | ❌ page not built |

## Components with no Penpot page yet (waves 9–12)

- Forms: autocomplete, combo-box, select, native-select, inline-select, search-field, number-field, number-stepper, input-otp, slider, rating, tag, tag-group, time-field, time-picker, date-field, date-input-group, drop-zone, checkbox-button-group, radio-button-group.
- Cells: cell-color-picker, cell-select, cell-slider, cell-switch.
- Color: color-area, color-field, color-input-group, color-picker, color-slider, color-swatch, color-swatch-picker.
- Data: table, data-grid, item-card(-group), kanban, kpi(-group), number-value, trend-chip, widget, description-list, feature-list, file-tree, qr-code, holo-card, carousel, lightbox, compare, masonry, bento, scheduler, typography, code-block, markdown.
- Charts: chart, area / bar / line / pie / radar / radial / composed, chart-tooltip.
- AI / chat: chat-*, chain-of-thought, prompt-input, prompt-suggestion, streaming-text, text-shimmer.
- Layout: sidebar, resizable, scroll-area, action-bar, emoji-reaction-button.

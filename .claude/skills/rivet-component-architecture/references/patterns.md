# Patterns, with code

**(shipped)**: existing components do it. **(proved)**: built as a production page and pressed cold (first press on an app button, on an item, on a button of the app inside the root); no component ships it yet.

## Default out of public parts (shipped, `chat-source`, `number-field`)

```tsx
{local.children ?? (
  <>
    <ChatSourceIcon />
    <ChatSourceTitle />
  </>
)}
```

`??` sees only absent children: `{cond && <X />}` never falls back.

## Function child (shipped, `libs/ui/src/utils/live.tsx`)

```tsx
{renderChildren(local.children, state)}   // tests isSlot, returns an accessor, so it stays live
```

State: accessors (`isSelected()`), plain only for identity (`date`, `index`). Actions are functions.

## Item part + loop function (proved; shipped model: `Calendar.GridBody` / `Cell`)

```tsx
// App: one day gets a badge, the rest is ours
<DeliveryPicker.Days>
  {(day) => (
    <DeliveryPicker.Day day={day()}>
      {(item) => <>{item.defaultChildren()}{isHoliday(day()) ? <Icon icon={Gift} /> : null}</>}
    </DeliveryPicker.Day>
  )}
</DeliveryPicker.Days>
```

```tsx
// Library. The loop: ours and theirs go through the same part.
<For each={root.days()} by={(day) => day.date}>
  {(day) => (props.children ? props.children(day) : <Day day={day()} />)}
</For>

// The item: wrapper, radio, name and keys stay, the face is open.
export const Day = (props: DayProps): JSX.Element => {
  const item = useDays().stateOf(() => props.day);            // accessors over what the root holds: no signal of its own
  const content = () => (props.children ? renderChildren(props.children, item) : item.defaultChildren());
  return (
    <label class={…} data-delivery-day="" data-chosen={item.isChosen() ? "" : undefined}>
      <input type="radio" name={name} value={props.day.date} aria-label={item.label()} defaultChecked={untrack(item.isChosen)} />
      <Provider token={DayContext} value={{ item }}>{content()}</Provider>
    </label>
  );
};
```

- `day` in the loop is an accessor, so a row lives on when its data changes. `item.defaultChildren` (`() => <><DayNumber /><DayPrice /></>`) is not built when unused and makes new nodes per call; the same name as in cdk render props.
- Text of a default piece is read in a binding inside that piece, not in the function child, or every change re-makes the custom content.
- Sizes and places the behaviour computes (column, row) are on the wrapper.

## Hook = the same object (shipped, `useStepperStep`, `useTimelineItem`)

```tsx
const ctx = { get status() { return local.status; }, get align() { return local.align; } };   // its own const, getters
```

An inline literal in the `value` attribute is stored as a snapshot on a resumed page. Context holds data, never tv slot functions.

## Parts inside the provider (shipped)

```tsx
const content = () => <Group {...rest}>{local.children}</Group>;
return <Provider token={GroupContext} value={ctx}>{content()}</Provider>;
```

## Own element (shipped, `dom.*`, `cdk/utils/render.ts`)

```tsx
if (props.render) return props.render({ ...attrs, ref, class: () => rp.class(), children: () => rp.children() }, state);
return <li {...attrs} ref={ref}>{rp.children()}</li>;
```

Early return, never a fallback arrow around our element: that loses resumable bindings. A native input that belongs to the part goes into `attrs.children`.

## Automatic part unless the app writes one (shipped)

- `Tabs.Tab` + `Tabs.Indicator`: a flag in context, children bind first.
- `timeline`: CSS `:has(> .x:not(.x--default))` hides ours. No script, direct children only.

## Icons (shipped)

```tsx
<span aria-hidden="true" class={slots.indicator()} data-slot="x-indicator" data-open={isOpen() || undefined}>
  {local.children ?? <Icon icon={ChevronDown} />}
</span>
```

One wrapper for ours and theirs, so rotation and place work on both. Two states without script: draw both, CSS picks (`lightbox` fullscreen button).

## Text that cdk rolls or swaps (proved)

```tsx
<DeliveryPicker.Price>                    {/* wrapper: class, data-slot, takes children */}
  {local.children ?? <span data-delivery-price="">{first.price}</span>}   {/* only ours is written by cdk */}
</DeliveryPicker.Price>
```

cdk: `const price = part("price"); if (price) rollNumber(price, text)`. Missing element = skipped, never an error. An app that wants the roll in its own markup uses `AnimatedNumber` / `TextSwap`, or puts the data attribute on its own element.

## State for custom content without cost (shipped model: `wantsStates` in `cdk/date-field`)

Make the signal only when a function child or hook reads it. The controller reports through one callback (`onView(view)`), the ui sets the signal. Items that did not change keep their nodes: keyed `For`, `Show` instead of a ternary.

## Style with own variables (shipped, `qr-code`, `keptStyle`)

```tsx
style={{ ...keptStyle(root(), { "--share": "0.4" }), ...((local.style as object | undefined) ?? {}) }}
```

`keptStyle` keeps what cdk has written since, when a live part of the object runs again.

## Spread order (shipped)

```tsx
<div role="group" aria-label={words.days} data-slot="x-days"   // the app may change these
  {...rest}
  ref={root} class={composeSlotClassName(SLOTS.days, local.class)} data-x-days=""   // behaviour needs these
  onClick={(e) => { local.onClick?.(e); act(e); }} />
```

## Old components that break these rules: do not copy

`Autocomplete.ClearButton` (ignores children), `Tag` (`size` ignored), `InlineSelect` (drops the app's `render`), `Accordion.Indicator` (`render` typed, unused), `Popover.Dialog` inside `Popover.Content` (props lost), Toast custom renderer (plain values), chart default tooltip (own markup beside `ChartTooltip`), Tabs scroll buttons (fixed icon and words), `ChatTool` (state read once).

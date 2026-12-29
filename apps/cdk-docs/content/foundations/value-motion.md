---
title: Value motion
description: "@rivetjs/cdk/value-motion changes the chosen value of a field with motion: the old one goes up, the new one comes from below."
template: guide
status: experimental
related: [components/select, foundations/panel-motion, foundations/text-transition]
---

`@rivetjs/cdk/value-motion` moves the value of a field when another one is chosen. The styled Select of `@rivetjs/ui` uses it and loads it when the field is touched for the first time. Apps that do not import it pay nothing.

```tsx
import { Button } from "@rivetjs/cdk/button";
import { ListBox, ListBoxItem } from "@rivetjs/cdk/listbox";
import { attachPanelMotion } from "@rivetjs/cdk/panel-motion";
import { Popover } from "@rivetjs/cdk/popover";
import { Select, SelectValue } from "@rivetjs/cdk/select";
import { attachValueMotion } from "@rivetjs/cdk/value-motion";

export default () => (
  <Select aria-label="Table" defaultValue="12">
    <Button>
      <SelectValue motion={attachValueMotion} />
    </Button>
    <Popover motion={attachPanelMotion}>
      <ListBox>
        <ListBoxItem id="12">Table 12</ListBoxItem>
        <ListBoxItem id="15">Table 15</ListBoxItem>
      </ListBox>
    </Popover>
  </Select>
);
```

## How it moves

- The field holds the new value at once, also for a screen reader. The change is played above it and takes 250 ms.
- Text goes letter by letter. Letters both values start with stay where they are, and so do digits that did not change.
- A value with an icon, a picture or styles of its own moves as a whole.
- Chosen again halfway, it goes on from what is seen.
- A value with something to press in it, such as tags, changes at once.
- With reduced motion the value changes at once.

## Other fields

`attachValueMotion(element)` returns `{ destroy }` and works on any element that shows a value, whoever writes it. The element holds the value alone: put its padding on the field around it. An element that has the focus changes at once, so it also fits the parts of a date field: attach it to each `DateSegment`.

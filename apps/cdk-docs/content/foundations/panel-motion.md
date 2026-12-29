---
title: Panel motion
description: "@rivetjs/cdk/panel-motion opens popovers out of their button, submenus in the panel of their parent and one tooltip for a group."
template: guide
status: experimental
related: [components/popover, components/menu, components/tooltip, foundations/row-mark, foundations/value-motion]
---

`@rivetjs/cdk/panel-motion` holds the motion of things that open from a button. The parts have none of their own: hand it to them as a prop. The styled Popover, HoverCard, Tooltip, Dropdown, ContextMenu and Select of `@rivetjs/ui` do so already. Apps that do not import it pay nothing.

## Import

```ts
import { attachGlide, attachPanelMotion, attachTooltipMotion, drillIn } from "@rivetjs/cdk/panel-motion";
```

## API

| Export | Goes to | What it does |
| --- | --- | --- |
| `attachPanelMotion` | `Popover` `motion` | The panel comes out of what it belongs to, and goes back into it. |
| `drillIn` | `SubmenuTrigger` `drillIn` | On touch, in windows under 640 px and without room beside, the submenu opens in the panel of its parent. |
| `attachTooltipMotion` | `Tooltip` `motion` | The next tooltip takes over the box of the last one. |
| `attachGlide` | your own tooltip over many small things (days, points of a graph) | `move(place)`: `place` writes the new words and position; the words are there at once, the box glides. |

```tsx
import { Button } from "@rivetjs/cdk/button";
import { Menu, MenuItem, MenuTrigger, SubmenuTrigger } from "@rivetjs/cdk/menu";
import { attachPanelMotion, drillIn } from "@rivetjs/cdk/panel-motion";
import { Popover } from "@rivetjs/cdk/popover";
import { attachRowMark } from "@rivetjs/cdk/row-mark";

export default () => (
  <MenuTrigger>
    <Button>More</Button>
    <Popover motion={attachPanelMotion}>
      <Menu aria-label="File" rowMark={attachRowMark}>
        <MenuItem id="rename">Rename</MenuItem>
        <SubmenuTrigger drillIn={drillIn}>
          <MenuItem id="move">Move to</MenuItem>
          <Popover motion={attachPanelMotion}>
            <Menu aria-label="Folders">
              <MenuItem id="reports">Reports</MenuItem>
              <MenuItem id="invoices">Invoices</MenuItem>
            </Menu>
          </Popover>
        </SubmenuTrigger>
      </Menu>
    </Popover>
  </MenuTrigger>
);
```

## How a panel moves

- It starts at the edge and with the width of its button, on the side it is on after flipping. A context menu starts at the pointer.
- It is final from the start: size, place and focus are there at once. What you see is an opening that grows. Only `transform` and `opacity` change, so it keeps moving while the page is busy.
- Closed halfway, it turns round from the place and with the speed it has. Focus goes back to the button when the closing begins, not when it is over.
- When its words would not fit yet, they wait for room.
- A plain 100 ms fade with reduced motion, and when the button is gone or out of view.
- A panel that is open from the start is simply there.

## Shared parts

The same `data-shared` name on an element in the button and one in the panel: the big one grows out of the small one. Only up to 60 px sideways, and only when nothing between the part and the panel cuts its overflow.

## Styles

- `data-motion` is on a popover or tooltip that is moved this way. Keep CSS transitions for `data-entering` and `data-exiting` under `:not([data-motion])`.
- While a panel moves, it lies in a few boxes that cut it, with a copy of its shadow behind it. Its border radius and its shadow are read from its styles. At rest the boxes have no styles and no size.
- `data-drilled` is on a row whose submenu is open in its panel, `data-drilled-in` on that panel.
- Put text of a panel into an element. Bare text directly in the panel is cut, but does not travel with it.

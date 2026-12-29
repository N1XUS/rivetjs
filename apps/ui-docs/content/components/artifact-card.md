---
title: ArtifactCard
description: "A document in a conversation: a small card that grows into a page and goes back to its place."
template: reference
status: experimental
related: [components/chat-message, components/morph, components/drawer, components/layered-card]
---

An assistant writes a plan, a list, a letter. In the conversation it is a card; pressed, the same card grows into a page. Icon and title travel and are never exchanged for a copy.

## Usage

```tsx
import { ArtifactCard } from "@rivetjs/ui/artifact-card";
```

::example{id=artifact-card-basic}

`ArtifactCard.Frame` is the room the page fills: the conversation, or one column of the app.

## Anatomy

```tsx
import { ArtifactCard } from "@rivetjs/ui/artifact-card";

export default () => (
  <ArtifactCard.Frame>
    <ArtifactCard title="Moving plan" description="Document, 1 page">
      <ArtifactCard.Head />
      <ArtifactCard.Open />
      <ArtifactCard.Actions>
        <ArtifactCard.Close />
      </ArtifactCard.Actions>
      <ArtifactCard.Body>The plan</ArtifactCard.Body>
    </ArtifactCard>
  </ArtifactCard.Frame>
);
```

`Head` holds `Icon`, `Title` and `Description` when it has no children. A function as the children of `ArtifactCard` gets `isOpen()`, `open()` and `close()`; any component inside gets them from `useArtifactCard()`.

## Examples

### Over the window

::example{id=artifact-card-window}

Without a frame around it the page covers the window. `isOpen` takes a signal, so anything can open it.

### Own actions

::example{id=artifact-card-actions}

## Decisions

- While it is a page, the element stands in the frame, out of whatever scrolls or cuts the card. Font, text colour and the card's own variables go with it; its place in the conversation stays free.
- The content of the page exists from the first press until the page has closed.
- Closing halfway through opening turns around from where it is.

## Styling Reference

- `.artifact-card`, `.artifact-card__frame`, `.artifact-card__surface`, `.artifact-card__head`, `.artifact-card__icon`, `.artifact-card__title`, `.artifact-card__description`, `.artifact-card__open`, `.artifact-card__actions`, `.artifact-card__body`
- `[data-state]` on the surface: `closed`, `open`, `closing`.
- `--artifact-card-radius`, `--artifact-card-surface`: corner and ground of the card.

## API Reference

See the [full module API](/api/rivetjs/ui/artifact-card/) for every named export.

### ArtifactCard

::api{symbol="@rivetjs/ui/artifact-card#ArtifactCardRootProps"}

### Labels

::api{symbol="@rivetjs/ui/artifact-card#ArtifactCardLabels"}

## Accessibility

- An open page is a dialog named by its title. Everything beside it in the frame is inert.
- Focus goes to Close and returns to the card. Escape closes.

## Related Components

- [LayeredCard](/components/layered-card/): A card that is pulled up by scrolling.
- [Drawer](/components/drawer/): Content that comes from the edge.

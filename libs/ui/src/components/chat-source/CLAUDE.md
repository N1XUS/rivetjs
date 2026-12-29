# libs/ui/src/components/chat-source

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/chat-source`: the sources of an answer. `ChatSource` = a pill, `ChatSources` = all of them behind one line. Rivet-authored.

## Files

| File                     | What                                      |
| ------------------------ | ----------------------------------------- |
| `source.tsx`             | `ChatSource`: props, its card. Start here |
| `pill.tsx`               | Trigger, Icon, Title, Preview of a pill   |
| `sources.tsx`            | `ChatSources`, its Trigger and Content    |
| `list.tsx`               | List and Favicons                         |
| `context.ts`             | what the parts share, `ChatSourceData`    |
| `site.ts`                | domain and first letter of an address     |
| `tap.ts`                 | what a finger does on a pill              |
| `sources-motion.ts`      | icons fly between line and pills          |
| `sources-motion-load.ts` | loads the motion when a page has a list   |
| `labels.ts`              | the words                                 |

## Markup

```
[chat-source]                 Tooltip around
  [chat-source-trigger-link]  a with an address, else span: chat-source-icon, title
  [chat-source-preview]       the card
[data-chat-sources]           Disclosure
  [chat-sources-trigger]      chat-sources-favicons (at most 4), words, arrow
  [chat-sources-content] > [chat-sources-list] > chat-source …
```

## Invariants

- The card is our Tooltip: a mouse that rests opens it. A finger opens it with the first tap and follows the link with the second.
- Every icon stands in the page twice, one is seen. The seen one starts where the other one was: nothing is copied.
- `data-measure` is on the root only while places are measured, `data-flying` (`out`, `home`) while icons fly; the panel then does not cut them.
- Turned round halfway, every icon goes on from its place with its speed.
- `sources-motion.ts` is only reached by the `import()` in `sources-motion-load.ts`. A page with single pills never asks for it.
- Without script and with reduced motion the list just opens.
- Contexts hold plain data.
- `chat-source.styles.ts` imports the stylesheets of `disclosure` and `tooltip` first: our classes stand on their elements and must win (TW-121).

## Tests

- `libs/ui/tests/chat-source{,.server}.test.tsx`, `chat-source-growing.test.tsx`; pages: ui-docs examples `chat-source-*`, `showcase-chat`.

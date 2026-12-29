# libs/ui/src/components/avatar-group

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/avatar-group`: avatars that lie on each other, or a grid of them, with a count for those beyond `max`.

## Files

| File                      | What                                                   |
| ------------------------- | ------------------------------------------------------ |
| `avatar-group.tsx`        | the group and its Count. Start here                    |
| `members.ts`              | the avatars in their order: who is there, who is shown |
| `avatar-group-context.ts` | what the group shares with `../avatar`                 |

## Markup

| Part  | Element                                                     |
| ----- | ----------------------------------------------------------- |
| root  | `div[data-slot=avatar-group]`                               |
| Count | an `Avatar` with a Fallback, `data-slot=avatar-group-count` |

## Invariants

- The group cannot look at its children. Each `Avatar` inside calls `register()` when it is made and shows itself while `isVisible(id)`. Avatars deeper inside count too; `{ [AVATAR_GROUP_CHILD]: false }` keeps one out.
- Only avatars count and hide. An element around an avatar, such as a tooltip, stays when its avatar is beyond `max`.
- `max` adds the count `+N`, unless the app wrote a `Count`, which stays where it was written.
- The children start with an empty list each time they are made (`startOver`): on a page from the server the avatars from there never sign out.
- `freshChildren()` stays a call in the markup, and the automatic count stays in a function after it, else the children would be made anew with every new count.
- An avatar that comes adds itself at the end and moves nobody. One that leaves moves the ones behind it, once.
- The root makes the three signals and hands them to `members.ts`, so that the server sends their values along.
- The context has plain data, never the functions for the classes.

## Tests

- `libs/ui/tests/avatar-group{,.server}.test.tsx`, types `avatar-group.types.tsx`; pages: ui-docs `avatar-group-*`.

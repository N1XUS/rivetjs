---
title: DoorLock
description: "One round button for a door: hold to unlock, tap to lock. The shackle lifts when the lock has answered."
template: reference
status: experimental
related: [components/home-plan, components/scene-button, components/slide-to-confirm]
---

Use it for a lock on a door. Unlocking takes a hold, so neither a scroll nor a short tap opens the house. Locking is one tap. For another action that must not happen by accident, use [SlideToConfirm](/components/slide-to-confirm/).

## Usage

::example{id=door-lock-basic}

## Anatomy

```tsx
import { DoorLock } from "@rivetjs/ui/door-lock";

export default () => <DoorLock label="Front door" />;
```

## Examples

### No answer

::example{id=door-lock-lost}

The lock says how the door is now, and offers another try.

## Decisions

- The ring fills while you hold. It stays pale until the lock has answered, and only then the shackle lifts. The picture never says more than is known.
- Let go early and the ring runs back. Move away or scroll and it does the same.
- With `relockAfter` the ring runs down while the door is open, and `onChange(true)` is called at the end. When the page is closed nobody calls it: a door that has to be shut must do that by itself.
- Lock the door before the time is over, and the ring runs on from where it is.

## With other components

- [SceneButton](/components/scene-button/): "Good night" locks the door too.
- [HomePlan](/components/home-plan/): The door stands open on the plan.

## Styling Reference

### CSS Classes

- `.door-lock`, `.door-lock--sm` - The root.
- `.door-lock__button`, `.door-lock__ring`, `.door-lock__groove`, `.door-lock__run` - The button and its ring.
- `.door-lock__glyph`, `.door-lock__bow`, `.door-lock__body` - The padlock.
- `.door-lock__text`, `.door-lock__status`, `.door-lock__hint`, `.door-lock__retry` - The words.

### CSS Variables

- `--door-lock-size` - The button, `196px`, small `144px`.
- `--door-lock-color` - The ring while you hold and wait.
- `--door-lock-open` - Everything while the door is unlocked.

### Data Attributes

- `[data-state="locked" | "unlocking" | "locking" | "unlocked"]` - How the door is, or what the lock was asked for.
- `[data-face="ok" | "asked" | "unanswered"]` - How the lock stands.
- `.door-lock__button[data-held]` - Somebody holds it.
- `[data-slot]`: `door-lock`, `door-lock-button`, `door-lock-hint`, `door-lock-retry`.

## API Reference

See the [full module API](/api/rivetjs/ui/door-lock/) for every named export and prop type.

| Prop           | Type                                          | Default | Description                                                  |
| -------------- | --------------------------------------------- | ------- | ------------------------------------------------------------ |
| `label`        | `string`                                      | -       | Name of the door                                             |
| `value`        | `boolean \| Signal<boolean> \| () => boolean` | -       | `true`: locked. A signal is written too                      |
| `defaultValue` | `boolean`                                     | `true`  | How it starts, when nobody holds it                          |
| `asked`        | `boolean \| () => boolean \| undefined`       | -       | What the lock was asked for and has not done yet             |
| `isUnanswered` | `boolean \| () => boolean`                    | `false` | The lock did not answer                                      |
| `onChange`     | `(isLocked: boolean) => void`                 | -       | Held, tapped, or the time is over. `true`: lock it           |
| `onRetry`      | `() => void`                                  | -       | "Try again" was pressed                                      |
| `relockAfter`  | `number`                                      | -       | Seconds after which an open door is locked again             |
| `duration`     | `number`                                      | `700`   | How long to hold, in milliseconds                            |
| `size`         | `"sm" \| "md"`                                | `"md"`  | Small beside other things                                    |
| `labels`       | `Partial<DoorLockLabels>`                     | English | Every word of the lock                                       |
| `isDisabled`   | `boolean`                                     | `false` | Nothing can be pressed                                       |
| `isSilent`     | `boolean`                                     | `false` | No ticks in the hand                                         |

## Accessibility

- Hold Enter or Space, or press once and press again within four seconds. A screen reader, which cannot hold, does the second.
- The name of the button says what it does next: "Front door: Hold to unlock", "Front door: Press again to unlock".
- A `role="status"` line says how the door is and that the lock did not answer. It does not read the seconds.
- With reduced motion the ring still fills, because it says how long to hold. The shackle changes at once.

## Related Components

- [SlideToConfirm](/components/slide-to-confirm/): A slide instead of a hold.
- [DeviceTile](/components/device-tile/): A device that may be switched by a tap.

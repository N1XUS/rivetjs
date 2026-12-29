---
title: DoorLock
description: "One round button for a door: hold to unlock, tap to lock. The shackle lifts when the lock has answered."
template: reference
status: experimental
related: [components/home-plan, components/scene-button, components/slide-to-confirm, components/camera-tile]
---

Use it for a lock on a door. Unlocking takes a hold, so neither a scroll nor a short tap opens the house. Locking is one tap. Without the look, use [the behavior alone](site:cdk/foundations/door-lock/).

## Usage

```tsx
import { DoorLock } from "@rivetjs/ui/door-lock";
```

::example{id=door-lock-basic}

`createDevice` keeps what is true, what was asked and whether an answer came. It is described in [Device](site:cdk/foundations/device/). If your app knows these three already, pass them as they are.

## Anatomy

```tsx
<DoorLock label="Front door">
  <DoorLock.Button>
    <DoorLock.Glyph />
  </DoorLock.Button>
  <DoorLock.Text>
    <DoorLock.Status />
    <DoorLock.Hint>
      Hold to unlock
      <DoorLock.RetryButton />
    </DoorLock.Hint>
  </DoorLock.Text>
</DoorLock>
```

Without children all of it is there. The ring is always in `Button`. `RetryButton` stands there only when the lock did not answer; without an `onRetry` our `Hint` leaves it out.

## Examples

### Sizes

::example{id=door-lock-sizes}

### Disabled

::example{id=door-lock-disabled}

Give the reason with `labels.disabled`.

### States

::example{id=door-lock-states}

`asked` is what the lock was asked for and has not done yet, `isUnanswered` says that nothing came back. `value` stays what is true.

### No Answer

::example{id=door-lock-lost}

The lock says how the door is now, and offers another try.

### Controlled

::example{id=door-lock-controlled}

A signal in `value` is written too. Use it when there is nothing to wait for: the shackle moves at once.

### Locks Itself

::example{id=door-lock-relock}

`onChange(true)` is called at the end, as if somebody had tapped. When the page is closed nobody calls it: a door that has to be shut must do that by itself.

### Hold Duration

::example{id=door-lock-duration}

### Other Languages

::example{id=door-lock-languages}

### Custom Sign

::example{id=door-lock-custom-glyph}

### Custom Layout

::example{id=door-lock-custom-layout}

There is no `unlock()`: a door opens only when its button is held.

### Good Night

::example{id=door-lock-good-night}

### Somebody Uses the Key

::example{id=door-lock-key}

`report` tells the device what is true without asking it for anything.

## Customization

### Tailwind CSS

::example{id=door-lock-custom-styles}

### Global CSS

To change every lock, use the `@layer components` directive. The variables stand on `.door-lock` itself, so a value on a parent does not reach it.

```css
@layer components {
  .door-lock {
    --door-lock-color: var(--foreground);
    --door-lock-open: var(--warning);
  }

  .door-lock--sm {
    --door-lock-size: 120px;
  }
}
```

## Decisions

- `label` is not drawn. It is in the name of the button and in what a screen reader hears. With several locks on a page, write the name of the door next to each one.
- The ring fills while you hold. It stays pale until the lock has answered, and only then the shackle lifts.
- Let go early and the ring runs back. Move away or scroll and it does the same.
- When the page opens with the door unlocked, `relockAfter` counts from the moment the lock is seen. It does not know when the door was opened.
- Lock the door before the time is over, and the ring runs on from where it is.
- When the time is over and the lock does not answer, the time starts again and the lock is asked once more at its end.
- `isDisabled` stops a person, not the time of `relockAfter`. `lock()` and `retry()` do nothing then.
- A handler of yours on `Button` runs before ours. `event.preventDefault()` in `onClick`, `onKeyDown` or `onKeyUp` refuses the press. A hold of the finger is stopped by `isDisabled` only.
- Phones that can vibrate tick when a hold begins, when it is long enough and when the lock has answered. `isSilent` turns that off.

## Styling Reference

### CSS Classes

- `.door-lock`, `.door-lock--sm` - The root.
- `.door-lock__button` - The round button.
- `.door-lock__ring`, `.door-lock__groove`, `.door-lock__run` - The ring, its track and the part that fills.
- `.door-lock__glyph`, `.door-lock__bow`, `.door-lock__body` - The padlock, its shackle and its body.
- `.door-lock__text`, `.door-lock__status`, `.door-lock__hint`, `.door-lock__retry` - The words below and "Try again".
- `.door-lock__live` - The words for a screen reader, not seen.

### CSS Variables

- `--door-lock-size` - The button, `196px`, small `144px`.
- `--door-lock-color` - The ring while you hold and wait, `var(--accent)`.
- `--door-lock-open` - The ring, the padlock and the button while the door is unlocked, `var(--success)`.

### Data Attributes

- `[data-state="locked" | "unlocking" | "locking" | "unlocked"]` - How the door is, or what the lock was asked for.
- `[data-face="ok" | "asked" | "unanswered"]` - How the lock stands.
- `.door-lock__button[data-held]` - Somebody holds it.
- `[data-slot]`: `door-lock`, `door-lock-button`, `door-lock-text`, `door-lock-status`, `door-lock-hint`, `door-lock-retry`.

## API Reference

See the [full module API](/api/rivetjs/ui/door-lock/) for every named export and prop type.

### DoorLock

| Prop           | Type                                          | Default | Description                                                   |
| -------------- | --------------------------------------------- | ------- | ------------------------------------------------------------- |
| `label`        | `string`                                      | -       | Name of the door, for screen readers. Required                |
| `value`        | `boolean \| Signal<boolean> \| () => boolean` | -       | `true`: locked. A signal is written too                       |
| `defaultValue` | `boolean`                                     | `true`  | How it starts, when `value` is not given                      |
| `asked`        | `boolean \| () => boolean \| undefined`       | -       | What the lock was asked for and has not done yet              |
| `isUnanswered` | `boolean \| () => boolean`                    | `false` | The lock did not answer                                       |
| `onChange`     | `(isLocked: boolean) => void`                 | -       | Held, tapped, or the time is over. `true`: lock it            |
| `onRetry`      | `() => void`                                  | -       | "Try again" was pressed. Without it there is no such button   |
| `relockAfter`  | `number`                                      | -       | Seconds after which an open door is locked again              |
| `duration`     | `number`                                      | `700`   | How long to hold, in milliseconds. A later change is not read |
| `size`         | `"sm" \| "md"`                                | `"md"`  | Small beside other things                                     |
| `labels`       | `Partial<DoorLockLabels>`                     | English | Every word of the lock                                        |
| `isDisabled`   | `boolean`                                     | `false` | Nothing can be pressed                                        |
| `isSilent`     | `boolean`                                     | `false` | No ticks in the hand                                          |
| `class`        | `string`                                      | -       | Additional CSS classes                                        |

| `children` | `Content \| (door) => …` | all parts | The layout. A function gets the state of `useDoorLock()` |

The other props go to the root `div`.

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element.

| Part                   | `children`                                                                | Default                                    |
| ---------------------- | ------------------------------------------------------------------------- | ------------------------------------------ |
| `DoorLock.Button`      | `Content`, or a function of the state                                     | `Glyph`                                    |
| `DoorLock.Glyph`       | `Content`, or a function of `{ face, defaultChildren }`. An icon fills it | A padlock whose shackle lifts              |
| `DoorLock.Text`        | `Content`, or a function of the state                                     | `Status`, `Hint`                           |
| `DoorLock.Status`      | `Content`, or a function of the state                                     | "Locked"                                   |
| `DoorLock.Hint`        | `Content`, or a function of the state                                     | The words, `RetryButton` with an `onRetry` |
| `DoorLock.RetryButton` | `Content`. There only while nobody answered                               | "Try again"                                |

### useDoorLock

For a component of yours inside.

| State or action      | Type                                                 | Description                                     |
| -------------------- | ---------------------------------------------------- | ----------------------------------------------- |
| `face()`             | `"locked" \| "unlocking" \| "locking" \| "unlocked"` | How the door is, or what the lock was asked for |
| `isLocked()`         | `boolean`                                            | What is true                                    |
| `isConfirming()`     | `boolean`                                            | One press of a key was made                     |
| `seconds()`          | `number`                                             | Until the door is locked again, or 0            |
| `asked()`            | `boolean \| undefined`                               | What has no answer yet                          |
| `isUnanswered()`     | `boolean`                                            | The lock did not answer                         |
| `status()`, `hint()` | `string`                                             | The two lines                                   |
| `lock()`             |                                                      | Locks an open door, as a tap does               |
| `retry()`            |                                                      | As "Try again"                                  |

### Labels

| Label           | Default                                               | Where                                           |
| --------------- | ----------------------------------------------------- | ----------------------------------------------- |
| `locked`        | `"Locked"`                                            | How the door is                                 |
| `unlocked`      | `"Unlocked"`                                          | How the door is                                 |
| `unlocking`     | `"Unlocking"`                                         | Asked, no answer yet                            |
| `locking`       | `"Locking"`                                           | Asked, no answer yet                            |
| `hold`          | `"Hold to unlock"`                                    | Under "Locked", and in the name of the button   |
| `confirm`       | `"Press again to unlock"`                             | After one press of a key                        |
| `waiting`       | `"Waiting for the lock"`                              | Under "Unlocking" and "Locking"                 |
| `tap`           | `"Tap to lock"`                                       | Under "Unlocked", and in the name of the button |
| `relock`        | `(seconds) => "Locks itself in 9 s. Tap to lock now"` | Under "Unlocked" while the time runs            |
| `unanswered`    | `"No answer"`                                         | The lock did not answer                         |
| `stillLocked`   | `"The door is still locked"`                          | Under "No answer"                               |
| `stillUnlocked` | `"The door is still unlocked"`                        | Under "No answer"                               |
| `disabled`      | `""`                                                  | Under "Locked" and "Unlocked" while disabled    |
| `retry`         | `"Try again"`                                         | The button after it                             |

## Accessibility

- Hold Enter or Space, or press once and press again within four seconds. A screen reader, which cannot hold, does the second.
- One press of Enter or Space locks.
- The name of the button says what it does next: "Front door: Hold to unlock", "Front door: Press again to unlock". While disabled it says how the door is: "Front door: Locked".
- A `role="status"` line says how the door is and that the lock did not answer. It does not read the seconds.
- With reduced motion the ring still fills, because it says how long to hold. The shackle changes at once.
- Without JavaScript the page says how the door is, but the button does nothing.

## Related Components

- [SlideToConfirm](/components/slide-to-confirm/): Another action that must not happen by accident.
- [CameraTile](/components/camera-tile/): See who is at the door, with the lock below the picture.
- [SceneButton](/components/scene-button/): One press for the door and everything else.
- [HomePlan](/components/home-plan/): The door stands open on the plan.
- [DeviceTile](/components/device-tile/): A device that may be switched by a tap.
- [Home](/showcase/home/): The lock on a whole screen.

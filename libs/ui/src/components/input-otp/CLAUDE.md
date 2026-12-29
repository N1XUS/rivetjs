# libs/ui/src/components/input-otp

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/input-otp`: a field for a one-time code, boxes over one hidden input of `../../vendor/input-otp`.

## Markup

| Part      | Element                                                                                                         |
| --------- | --------------------------------------------------------------------------------------------------------------- |
| root      | the container of the vendored `OTPInput` with `class`; its hidden `input[data-slot=input-otp]` has `inputClass` |
| Group     | `div[data-slot=input-otp-group]`                                                                                |
| Slot      | `div[data-slot=input-otp-slot]` > `input-otp-slot-value`, `input-otp-caret`                                     |
| Separator | `div[data-slot=input-otp-separator]`                                                                            |
| result    | `div[aria-hidden][data-slot=input-otp-result]`, only while `isConfirmed`                                        |

## Invariants

- The context has plain data. Its fields are getters only when a prop of the root is live.
- Value and caret of a slot stand in `Show`: a typed character must not make the earlier ones anew, they would roll in again.
- No children: one Group with a Slot per `maxLength`, read once. Separators need the parts.
- `isConfirmed` marks every part with `data-confirmed`, makes the input read-only and gives the focus back. The result is laid out by CSS alone; the input itself is what is read out.
- `isPending` does not lock the field.
- Motion is `@rivetjs/cdk/code-motion`, loaded at the first touch of the field (`utils/code-motion.ts`).

## Tests

- `libs/ui/tests/input-otp{,.server}.test.tsx`, types `input-otp.types.tsx`; pages: ui-docs `input-otp-*`.

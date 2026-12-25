---
title: Device
description: "A slow thing that sometimes does not answer: what is true, what was asked, and scenes of several."
template: guide
status: experimental
related: [foundations/light-tone, foundations/home-plan, foundations/text-transition]
---

A lamp, a lock or a blind needs a moment, and sometimes it has no power. A control for it has three facts to show, and they are easy to mix up:

- `value`: what is true.
- `asked`: what was asked and is not true yet. Shown pale.
- `isUnanswered`: the last request got no answer. `value` is still what is true.

`createDevice` keeps them. The controls `LightPad`, `LightTile`, `ClimateDial`, `BlindControl`, `DoorLock`, `SceneButton` and `HomePlan` of [`@rivetjs/ui`](https://ui.rivetjs.severyn.pro/components/light-pad/) take them.

## One device

```tsx check
import { createDevice, deviceFace } from "@rivetjs/cdk/device";

export function Lamp() {
  const lamp = createDevice({
    value: 0,
    async send(level: number, signal) {
      const response = await fetch("/lamps/hall", { method: "PUT", body: String(level), signal });
      if (!response.ok) throw new Error("No answer");
    },
  });
  return (
    <button type="button" aria-pressed={lamp.wanted() > 0} data-face={deviceFace(lamp.state())} onClick={() => void lamp.ask(lamp.wanted() > 0 ? 0 : 1)}>
      {lamp.isUnanswered() ? "Didn’t answer" : lamp.wanted() > 0 ? "On" : "Off"}
    </button>
  );
}
```

`send` talks to the device. Resolve when it did what was asked. If it did something else, resolve with what is true now. Reject when it did not.

One request at a time is on its way. While a finger drags, `ask` may be called with every step: only the newest wish is sent next.

| Option    | Default | Behavior                                                              |
| --------- | ------- | --------------------------------------------------------------------- |
| `value`   | -       | What is true now.                                                     |
| `send`    | -       | `(value, signal) => Promise`. The signal is aborted after `timeout`.  |
| `timeout` | `10000` | No answer after this many milliseconds counts as none.                |

| Member                               | Behavior                                                                                                    |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `value()`, `asked()`, `isUnanswered()` | The three facts.                                                                                          |
| `state()`                            | All three as one object.                                                                                    |
| `wanted()`                           | What was asked, else what is true: where a control stands.                                                  |
| `ask(value)`                         | Asks for a value. Resolves with `true` when the device did the last thing it was asked, else with `false`.  |
| `retry()`                            | Asks once more for what got no answer.                                                                      |
| `report(value)`                      | The device said by itself what is true: somebody used the switch on the wall.                               |

A device that answers after the timeout is believed, if nothing newer was asked.

`deviceFace(state)` says which of three faces a control wears: `"ok"`, `"asked"` or `"unanswered"`.

## Scenes

A scene asks several devices, one after another. It is on while the home looks like it, however it came to that.

```ts
import { createDevice, createScenes, sceneStep } from "@rivetjs/cdk/device";

const send = async () => {};
const lamp = createDevice({ value: 0.8, send });
const blind = createDevice({ value: 1, send });

const set = createScenes({
  movie: { name: "Movie night", steps: [sceneStep("Floor lamp", lamp, 0.3), sceneStep("Blind", blind, 0)] },
  morning: { name: "Morning", steps: [sceneStep("Floor lamp", lamp, 0), sceneStep("Blind", blind, 1)] },
});

await set.scenes.movie.start();
```

| Member of a scene           | Behavior                                                                                      |
| --------------------------- | --------------------------------------------------------------------------------------------- |
| `start()`                   | Asks every device. `false` when one did not answer or another scene took over.                |
| `retry()`                   | Asks the ones again that did not answer.                                                      |
| `isOn()`                    | The scene is running, or the home looks like it. A device without an answer does not count.   |
| `isRunning()`, `isChanged()` | It is on its way. It was on, and somebody changed something since.                           |
| `steps()`                   | A state for every device: `"rest"`, `"asked"`, `"done"` or `"unanswered"`.                    |
| `done()`, `unanswered()`    | How many answered, and the names of those that did not.                                       |

Starting a scene stops the one that runs. `set.latest()` is the one that was started last, `set.stop()` asks no further device. The second argument of `createScenes` takes `stagger`, the time from one device to the next (95 ms).

`sceneStep(name, device, value, isMet?)` compares numbers with a little room: a lamp that was asked for 60 % may answer 59.8 %. For lights, pass `isSameLight` of [Light tone](/foundations/light-tone/). A step of your own is `{ name, ask, isMet }`.

## Accessibility

- Pale and red are only seen. Say that a device did not answer in a `role="status"` line, with its name.
- With reduced motion a scene asks all devices at once.

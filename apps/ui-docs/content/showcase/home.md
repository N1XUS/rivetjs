---
title: Home
description: "A home on a phone: walk into a room on its plan, dim the lamps, turn the heating, pull the blind, unlock the door, or press one scene."
template: guide
status: experimental
related: [components/home-plan, components/scene-button, components/light-tile, components/light-pad, components/climate-dial, components/blind-control, components/door-lock]
---

An invented flat with seven lamps, three blinds, four rooms with heating and one front door. On a phone the plan stands above the controls, on a wide screen beside them.

::example{id=showcase-home}

- Every device is a `createDevice` of [`@rivetjs/cdk/device`](https://cdk.rivetjs.severyn.pro/foundations/device/). The plan, the tiles and the scenes read the same device, so a tile that is dragged lights the room above it.
- Press a room on the [HomePlan](/components/home-plan/) to go in. Its [LightTiles](/components/light-tile/), its [ClimateDial](/components/climate-dial/) and its [BlindControl](/components/blind-control/) come up below. Escape or Back goes out again.
- The palette on the floor lamp opens a [Sheet](/components/sheet/) with a [LightPad](/components/light-pad/). The tile and the room take the new color.
- [SceneButton](/components/scene-button/) asks several devices, one after another. The reading lamp loses its first request: the line below says so and "Try again" asks only that one.
- The [DoorLock](/components/door-lock/) opens when it is held, and locks itself after twelve seconds. "Good night" locks it too.
- Pale is what was asked, full is what a device did, red is no answer. It is the same in every part.

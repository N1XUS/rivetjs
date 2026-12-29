import { untrack } from "@rivetjs/reactivity";
import { bindRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { styleOf } from "../../utils/given-style.ts";
import { useBlind } from "./context.ts";
import type { BlindControlState } from "./context.ts";
import { SLOTS } from "./slots.ts";
import { BlindControlView } from "./view.tsx";

const SLATS = Array.from({ length: 15 }, (_, index) => index);

/** The last slat is drawn in its own way: it carries the rail. */
const slatPart = (index: number): "last" | undefined => (index === SLATS.length - 1 ? "last" : undefined);

/** Props of `BlindControl.Scene`, the window and the light on the floor. */
export interface BlindControlSceneProps extends ElementProps<"div"> {
  /** What is seen through the window, behind the blind. @default View when there is a `view` */
  children?: PartChildren<BlindControlState>;
}

/** The window with its blind, and the light on the floor. */
export const BlindControlScene = (props: BlindControlSceneProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "style"]);
  const {
    blind,
    firstOpen,
    firstTilt,
    isDisabled,
    key,
    label,
    labels,
    paneRef,
    percent,
    place,
    press,
    sceneRef,
    view,
  } = useBlind("BlindControl.Scene");
  const drawn = untrack(() => ({
    "--blind-control-open": firstOpen().toFixed(4),
    "--blind-control-tilt": firstTilt().toFixed(4),
  }));
  /** What is seen through the window: what the app wrote, else the picture at `view`. */
  const outside = (): Content => {
    if (local.children !== undefined) return renderChildren(local.children, blind);
    return view() ? <BlindControlView /> : null;
  };
  return (
    <div
      data-slot="blind-control-scene"
      {...rest}
      ref={(element) => {
        bindRef(element, sceneRef as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.scene, local.class)}
      style={{ ...styleOf(local.style), ...drawn }}
    >
      <div aria-hidden="true" class={SLOTS.floor()}>
        <i class={SLOTS.light()} data-part="gap" />
        {SLATS.map((index) => (
          <i class={SLOTS.light()} data-part={slatPart(index)} style={{ "--i": String(index) }} />
        ))}
      </div>
      <div
        ref={paneRef as never}
        class={SLOTS.window()}
        data-blind-window=""
        data-slot="blind-control-window"
        style={{ "--blind-control-asked": blind.wanted().toFixed(4) }}
        onPointerDown={press}
      >
        {outside()}
        <div aria-hidden="true" class={SLOTS.slats()}>
          {SLATS.map((index) => (
            <i class={SLOTS.slat()} data-part={slatPart(index)} style={{ "--i": String(index) }} />
          ))}
          <i class={SLOTS.cords()} />
          <i class={SLOTS.rail()} />
        </div>
        <div aria-hidden="true" class={SLOTS.pull()} data-blind-rail="" data-slot="blind-control-rail">
          <i class={SLOTS.line()} />
          <i class={SLOTS.grip()} />
        </div>
        <input
          type="range"
          aria-label={label()}
          aria-orientation="vertical"
          aria-valuetext={
            blind.isUnanswered() ? `${labels().unanswered}, ${place(blind.value())}` : place(blind.wanted())
          }
          class={SLOTS.input()}
          data-rk="ArrowUp ArrowDown ArrowLeft ArrowRight PageUp PageDown Home End"
          data-slot="blind-control-input"
          disabled={isDisabled()}
          max={1}
          min={0}
          step={0.01}
          value={blind.wanted()}
          onInput={(event) => blind.set(event.currentTarget.valueAsNumber)}
          onKeyDown={key}
        />
        <input
          type="range"
          aria-label={`${label()}: ${labels().slats}`}
          aria-valuetext={percent(blind.tilt())}
          class={SLOTS.input()}
          data-slot="blind-control-tilt-input"
          disabled={isDisabled()}
          max={1}
          min={0}
          step={0.25}
          value={Math.round(blind.tilt() * 4) / 4}
          onInput={(event) => blind.setTilt(event.currentTarget.valueAsNumber)}
        />
      </div>
    </div>
  );
};

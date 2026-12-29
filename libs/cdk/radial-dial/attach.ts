import { clamp, reducesMotion, resist, springValue, tick, watchInput } from "../gestures/index.tsx";
import { createFinger } from "./finger.ts";
import { dialFlight } from "./flight.ts";
import { createMarks } from "./marks.ts";
import { createReadout } from "./readout.ts";
import { dialAngle, dialIndex, dialSteps, dialValue, SWEEP } from "./scale.ts";
import type { RadialDialController, RadialDialOptions } from "./types.ts";

/** How far the pointer goes past an end, in degrees. */
const PAST = 25;

/** The way to a step that was tapped, or that a glide was stopped on. */
const GLIDE = { stiffness: 140, damping: 24 };
/** The way back after the finger was taken away. */
const BACK = { stiffness: 260, damping: 27 };
/** The way to a value from outside. */
const SHOWN = { stiffness: 300, damping: 26 };
/** The way of one key, short enough for a key that is held. */
const KEY = { stiffness: 380, damping: 34 };
/** The way to the same value on another scale. */
const RESCALED = { stiffness: 90, damping: 17 };

/** What turns the dial. `show`: a value from outside, nothing to report. */
type Mover = "finger" | "glide" | "keys" | "show";

const controllers = new WeakMap<HTMLElement, RadialDialController>();

/** The angle the pointer is seen at: past an end it gives way less and less. */
const seenAngle = (angle: number): number => {
  if (angle < 0) return resist(angle, PAST);
  return angle > SWEEP ? SWEEP + resist(angle - SWEEP, PAST) : angle;
};

/** A dial that turns like a knob and always rests on a step. Its parts are listed in CLAUDE.md. */
export function attachRadialDial(root: HTMLElement, options: RadialDialOptions): RadialDialController {
  const existing = controllers.get(root);
  if (existing) return existing;

  const document = root.ownerDocument;
  const wheel = root.querySelector<HTMLElement>("[data-dial-wheel]") ?? root;
  const readout = createReadout(root, options);
  let knob: HTMLElement | null = null;
  let index = readout.index();
  let mover: Mover | undefined;

  /** The step nearest to an angle, never past an end. */
  const indexAt = (angle: number): number =>
    clamp(Math.round(angle / dialAngle(1, options)), 0, dialSteps(options));

  /* The angle ------------------------------------------------------------------------------------- */

  const place = springValue(dialAngle(index, options), {
    precision: 0.1,
    pose: (angle) =>
      knob ? [[knob, { transform: `rotate(${(seenAngle(angle) - SWEEP / 2).toFixed(3)}deg)` }]] : [],
    follow(angle) {
      marks.passTo(angle);
      if (mover === "finger" || mover === "glide") turnTo(indexAt(angle));
      if (place.isMoving) marks.paint();
      else marks.queuePaint();
    },
  });
  const marks = createMarks(root, options, {
    angle: () => seenAngle(place.get()),
    isMoving: () => place.isMoving,
  });

  /** Finds the parts on the page, at the start and after they were drawn again. */
  function read(): void {
    readout.read();
    knob = root.querySelector<HTMLElement>("[data-dial-knob]");
    marks.read();
  }

  /** Lets something else move the dial from here on. */
  function begin(next: Mover): void {
    mover = next;
    root.setAttribute("data-active", "");
  }

  /** Lets the dial turn to a step and rest there. */
  function goTo(next: number, spring: typeof GLIDE): void {
    place.to(dialAngle(next, options), { ...spring, onRest: rest });
  }

  /** The dial has stopped. Tells the app, unless the value came from there. */
  function rest(): void {
    const ended = mover;
    mover = undefined;
    root.removeAttribute("data-active");
    if (ended && ended !== "show") options.onChangeEnd?.(dialValue(index, options));
  }

  /* The value ------------------------------------------------------------------------------------- */

  /** Takes over the step the pointer has come to. */
  function turnTo(next: number): void {
    if (next === index) return;
    const isUp = next > index;
    index = next;
    write(isUp);
    if (mover === "show") return;
    if (!options.isSilent && mover !== "keys") tick(4);
    options.onChange?.(dialValue(index, options));
  }

  /** Writes the value of the step. Under a finger all digits change together. */
  function write(isUp: boolean): void {
    readout.write(dialValue(index, options), isUp, mover === "keys" || mover === "show");
  }

  /** Takes the value of the slider, after a key, a screen reader or a form that was reset. */
  function readSlider(): void {
    const next = readout.typedIndex();
    if (next === undefined || (next === index && !mover)) return;
    finger.letGo();
    begin("keys");
    turnTo(next);
    goTo(next, KEY);
  }

  /** The browser gives the slider its first value after this event. */
  const onReset = (event: Event): void => {
    if (readout.isInForm(event.target)) setTimeout(readSlider);
  };

  /* Wiring ---------------------------------------------------------------------------------------- */

  watchInput(document);
  const finger = createFinger(wheel, {
    angle: () => place.get(),
    index: () => index,
    isGliding: () => place.isMoving && mover === "glide",
    isDisabled: () => !!options.isDisabled,
    hold() {
      // Written, not only stopped: the number has to say what the needle stands on.
      if (place.isMoving) place.set(place.get());
      begin("finger");
      root.setAttribute("data-held", "");
      options.onHold?.(true);
    },
    letGo() {
      root.removeAttribute("data-held");
      options.onHold?.(false);
      mover = "glide";
    },
    turn: (angle) => place.set(angle),
    stop: () => goTo(index, GLIDE),
    glideTo: (angle) => goTo(indexAt(angle), GLIDE),
    goBack: (start) => goTo(start, BACK),
    flick(speed) {
      const flight = dialFlight(place.get(), speed, options);
      place.to(dialAngle(flight.index, options), { samples: flight.samples, onRest: rest });
    },
    focus: readout.focus,
  });
  document.addEventListener("reset", onReset);

  const controller: RadialDialController = {
    get value() {
      return dialValue(index, options);
    },
    press: finger.press,
    cancel: finger.cancel,
    input: readSlider,
    show(value) {
      const next = dialIndex(value, options);
      const isTurned = !!mover && mover !== "show";
      if (isTurned || (next === index && !mover)) return;
      begin("show");
      turnTo(next);
      goTo(next, SHOWN);
    },
    refresh() {
      finger.letGo();
      const angle = place.get();
      // Knob and marks may be new elements.
      place.stop();
      read();
      const next = readout.index();
      const isUp = next > index;
      index = next;
      marks.standAt(angle);
      begin("show");
      write(isUp);
      place.set(angle);
      goTo(index, RESCALED);
    },
    wave() {
      if (reducesMotion()) return;
      readout.swell();
      marks.startWave();
    },
    destroy() {
      finger.destroy();
      place.stop();
      mover = undefined;
      root.removeAttribute("data-active");
      marks.destroy();
      document.removeEventListener("reset", onReset);
      controllers.delete(root);
    },
  };
  read();
  marks.standAt(place.get());
  controllers.set(root, controller);
  return controller;
}

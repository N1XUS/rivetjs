import { deviceFace, wantedOf } from "@rivetjs/cdk/device";
import type { DeviceFace } from "@rivetjs/cdk/device";
import { clamp } from "@rivetjs/cdk/gestures";
import { computed, signal, untrack } from "@rivetjs/reactivity";

import { readGiven, storeGiven } from "../../utils/given.ts";
import type { BlindControlRootProps } from "./root-props.ts";

/** Where blind and slats are, held by the app or by us. All numbers go from 0 to 1. */
export interface BlindValues {
  /** How far the blind is open. What is true. */
  value(): number;
  /** Where it goes: what was asked, or what is true. */
  wanted(): number;
  /** Where it was asked to go and is not yet. */
  asked(): number | undefined;
  /** Whether it stands, was asked, or got no answer. */
  face(): DeviceFace;
  /** How far the slats are shut. */
  tilt(): number;
  /** Moves the blind while a hand is on it. */
  move(next: number): void;
  /** Sends the blind somewhere at once: a key, a button, an app. */
  go(next: number): void;
  /** Turns the slats while a hand is on them. */
  turn(next: number): void;
  /** Turns the slats at once: a key, an app. */
  turnTo(next: number): void;
}

/** Keeps a number on the way from 0 to 1. */
export const toShare = (value: number): number => clamp(value, 0, 1);

/** Holds blind and slats, each of them only when the app does not. */
export function createBlindValues(props: BlindControlRootProps): BlindValues {
  const ownValue = signal(untrack(() => props.defaultValue ?? 1));
  const ownTilt = signal(untrack(() => props.defaultTilt ?? 0.25));
  /** What is true: the level of the app, or our own. */
  const value = (): number => toShare(readGiven(props.value) ?? ownValue());
  /** What is known of the motor. */
  const state = () => ({
    value: value(),
    asked: readGiven(props.asked),
    isUnanswered: readGiven(props.isUnanswered),
  });
  const wanted = computed((): number => toShare(wantedOf(state())));
  const face = computed(() => deviceFace(state()));

  const values: BlindValues = {
    value,
    wanted,
    asked: () => readGiven(props.asked),
    face,
    tilt: () => toShare(readGiven(props.tilt) ?? ownTilt()),
    move(next) {
      const given = untrack(() => props.value);
      storeGiven(given, ownValue, next);
      props.onChange?.(next);
    },
    go(next) {
      values.move(next);
      props.onChangeEnd?.(next);
    },
    turn(next) {
      const given = untrack(() => props.tilt);
      storeGiven(given, ownTilt, next);
      props.onTiltChange?.(next);
    },
    turnTo(next) {
      values.turn(next);
      props.onTiltChangeEnd?.(next);
    },
  };
  return values;
}

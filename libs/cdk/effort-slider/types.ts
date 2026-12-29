/** What an app sets for the light of the last level. */
export interface EffortLightOptions {
  /** Colours of the sparks, from the first level to the last. */
  readonly colors: readonly string[];
  /** Colours of the dust; read again whenever it begins to fall. @default `colors` */
  readonly dustColors?: readonly string[];
}

/** Switches the light on and off as the level changes. */
export interface EffortLightController {
  /** The last level is reached, or left. `isQuiet`: it was so before, nobody did it just now. */
  set(isOn: boolean, isQuiet?: boolean): void;
  /** Takes away everything it has drawn and stops listening. */
  destroy(): void;
}

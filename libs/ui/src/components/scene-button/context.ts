import type { SceneStepState } from "@rivetjs/cdk/device";
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

/** How far the scene is. `useSceneButton()` returns it and a function as children gets it. */
export interface SceneButtonState {
  /** Whether the home looks like the scene, or the scene is running. */
  isOn: () => boolean;
  /** Whether some device has not answered yet. */
  isRunning: () => boolean;
  /** What each device does right now, in the order they are asked. */
  steps: () => readonly SceneStepState[];
  /** How many devices have answered so far. */
  done: () => number;
  /** Icon, label and dots, as the button draws them without a function. */
  defaultChildren: () => Content;
}

/** What the button shares with the parts inside. */
export interface SceneButtonContextValue {
  /** How far the scene is, also for the parts of the app. */
  scene: SceneButtonState;
  /** The `icon` of the button, read when it is drawn. */
  icon: () => Content;
  /** What is written on the button: its children, else the name of the scene. */
  name: () => Content;
}
/** Connects the button with the parts inside. */
export const SceneButtonContext = createContext<SceneButtonContextValue | null>(null);
/** What the button shares, for one of its parts. Outside of a button it throws and names the part. */
export const useSceneContext = (part: string): SceneButtonContextValue => {
  const context = useContext(SceneButtonContext);
  if (!context) throw new Error(`${part} outside SceneButton`);
  return context;
};
/** How far the scene is, for a component of yours inside of the button. */
export const useSceneButton = (): SceneButtonState => useSceneContext("useSceneButton").scene;

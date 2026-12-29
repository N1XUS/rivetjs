import { composeTwRenderProps } from "./compose.tsx";
import { hasLiveProp, renderClass } from "./live.tsx";

/** The props of a part that takes a class of the app. */
interface WithClass {
  /** A text, or a function of the state of the part. */
  class?: unknown;
}

/**
 * The class for a cdk part: ours, and the one of the app. While one of `live` can change it is a function, which the part calls again.
 * Hand it over as a constant: a call in the JSX would make a live prop of it, also where nothing can change.
 */
export const stateClass = <Props extends WithClass>(local: Props, ours: () => string | undefined, live: readonly (keyof Props)[] = ["class"]): never => {
  /** Both classes in one text, ours first. */
  const joined = () => composeTwRenderProps(local.class as never, ours()) as string;
  if (!hasLiveProp(local, live)) return joined() as never;
  return ((state: unknown) => renderClass(joined(), state)) as never;
};

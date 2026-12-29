import { BorderBeamRoot } from "./border-beam.tsx";
import type { BorderBeamRootProps } from "./border-beam.tsx";

/** Light that travels along the edge of the box it stands in. */
export const BorderBeam = Object.assign(BorderBeamRoot, {
  Root: BorderBeamRoot,
});

/** The props by name, such as `BorderBeam["RootProps"]`. */
export type BorderBeam = {
  Props: BorderBeamRootProps;
  RootProps: BorderBeamRootProps;
};

export { BorderBeamRoot };
export type { BorderBeamRootProps, BorderBeamRootProps as BorderBeamProps } from "./border-beam.tsx";

export { borderBeamVariants } from "../../../styles/src/components/border-beam/index.ts";

export type { BorderBeamVariants } from "../../../styles/src/components/border-beam/index.ts";

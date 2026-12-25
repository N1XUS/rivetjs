import { TvRemoteRoot, TvRemoteShelves } from "./tv-remote.tsx";
import type { TvRemoteRootProps, TvRemoteShelvesProps } from "./tv-remote.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const TvRemote = Object.assign(TvRemoteRoot, {
  Root: TvRemoteRoot,
  Shelves: TvRemoteShelves,
});

export type TvRemote = {
  Props: TvRemoteRootProps;
  RootProps: TvRemoteRootProps;
  ShelvesProps: TvRemoteShelvesProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { TvRemoteRoot, TvRemoteShelves } from "./tv-remote.tsx";
export type { TvRemoteLabels, TvRemoteRootProps, TvRemoteShelvesProps, TvShelf, TvShelfItem, TvRemoteRootProps as TvRemoteProps } from "./tv-remote.tsx";
export type { TvDirection, TvPlace } from "@rivetjs/cdk/tv-remote";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { tvRemoteVariants } from "../../../styles/src/components/tv-remote/index.ts";

export type { TvRemoteVariants } from "../../../styles/src/components/tv-remote/index.ts";

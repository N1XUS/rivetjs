// `@rivetjs/cdk/branches`: the history of a repository as lines and dots, as plain data and as motion. `@rivetjs/ui/branches` adds the look.
export { attachBranches } from "./attach.ts";
export { branchesCurve, curvePath } from "./curve.ts";
export { branchesDistance, branchesWay, canMergeBranches, stoppedMerge } from "./history.ts";
export { branchesView } from "./picture.ts";
export type {
  BranchesBranch,
  BranchesCommit,
  BranchesController,
  BranchesEdge,
  BranchesLine,
  BranchesOptions,
  BranchesPick,
  BranchesPlace,
  BranchesPlan,
  BranchesRow,
  BranchesView,
} from "./types.ts";
export { BRANCHES_ROW } from "./units.ts";

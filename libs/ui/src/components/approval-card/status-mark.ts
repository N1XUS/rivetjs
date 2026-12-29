import { isApprovalSettled } from "@rivetjs/cdk/approval";
import type { ApprovalStatus } from "@rivetjs/cdk/approval";

import type { RunMarkStatus } from "../../utils/run-mark.tsx";

/** Picks the mark for a status: a tick for a yes, a bar for a no, none before the answer. */
export const markOf = (status: ApprovalStatus): RunMarkStatus => {
  if (!isApprovalSettled(status)) return "pending";
  return status === "approved" || status === "answered" ? "done" : "stopped";
};

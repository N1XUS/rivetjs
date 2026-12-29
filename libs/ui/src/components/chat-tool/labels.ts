/** The words of a tool call. Each one that is missing stays English. */
export interface ChatToolLabels {
  /** Names the mark while the tool works. @default "Running" */
  running: string;
  /** Names the mark once the result is there. @default "Completed" */
  completed: string;
  /** Names the mark after an error. @default "Failed" */
  failed: string;
  /** Names the mark when somebody said no. @default "Rejected" */
  denied: string;
  /** Names the mark while the call waits for an answer. @default "Needs approval" */
  waiting: string;
  /** Stands above the input of the tool. @default "Input" */
  input: string;
  /** Stands above the output of the tool. @default "Result" */
  result: string;
  /** Shown for an error when there is no `errorText`. @default "The tool call failed." */
  error: string;
  /** What is asked when there is no `title`. @default "Allow this tool to run?" */
  question: string;
  /** On the button that lets the tool run. @default "Approve" */
  approve: string;
  /** On the button that says no. @default "Reject" */
  reject: string;
}

export const DEFAULT_LABELS: ChatToolLabels = {
  running: "Running",
  completed: "Completed",
  failed: "Failed",
  denied: "Rejected",
  waiting: "Needs approval",
  input: "Input",
  result: "Result",
  error: "The tool call failed.",
  question: "Allow this tool to run?",
  approve: "Approve",
  reject: "Reject",
};

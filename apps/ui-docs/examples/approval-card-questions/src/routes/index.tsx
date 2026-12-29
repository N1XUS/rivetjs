import { ApprovalCard } from "@rivetjs/ui/approval-card";
import type { ApprovalQuestion } from "@rivetjs/ui/approval-card";

export const head = { title: "ApprovalCard: Questions" };

// #region demo
const QUESTIONS: ApprovalQuestion[] = [
  {
    id: "database",
    title: "Which database should I use?",
    options: [
      { value: "postgres", label: "Postgres", description: "For several people at the same time" },
      { value: "sqlite", label: "SQLite", description: "One file, nothing to install" },
    ],
    allowCustom: true,
    customPlaceholder: "Another database",
  },
  {
    id: "extras",
    title: "What else should I set up?",
    description: "Pick as many as you like.",
    multiple: true,
    options: [
      { value: "signin", label: "Sign-in", description: "Email and password" },
      { value: "sample", label: "Sample data", description: "20 notes to try things out" },
      { value: "backup", label: "Daily backups" },
    ],
  },
  { id: "name", title: "What is the project called?", allowCustom: true, customPlaceholder: "Project name" },
];

function SetupQuestions() {
  return <ApprovalCard id="setup" class="max-w-md" questions={QUESTIONS} onSubmit={(answers) => console.log(answers)} />;
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <SetupQuestions />
    </div>
  );
}

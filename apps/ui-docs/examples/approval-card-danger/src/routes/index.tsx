import { ApprovalCard } from "@rivetjs/ui/approval-card";
import { DescriptionList } from "@rivetjs/ui/description-list";
import { Trash2 } from "lucide";

export const head = { title: "ApprovalCard: Danger" };

// #region demo
const FACTS = [
  { term: "Folder", details: "exports/2025" },
  { term: "Files", details: "214" },
  { term: "Size", details: "3.8 GB" },
];

function DeleteFiles() {
  return (
    <ApprovalCard
      id="remove"
      class="max-w-md"
      tone="danger"
      icon={Trash2}
      title="Delete last year's exports?"
      description="There is no backup. This cannot be undone."
      approveLabel="Delete 214 files"
      labels={{ reject: "Keep the files", approved: "Deleted", rejected: "Kept" }}
      result={(status) => (status === "approved" ? "214 files deleted" : "The files were kept")}
      resultDescription="exports/2025, 3.8 GB"
      onApprove={() => {}}
      onReject={() => {}}
    >
      <DescriptionList>
        {FACTS.map((fact) => (
          <DescriptionList.Item>
            <DescriptionList.Term>{fact.term}</DescriptionList.Term>
            <DescriptionList.Details>{fact.details}</DescriptionList.Details>
          </DescriptionList.Item>
        ))}
      </DescriptionList>
    </ApprovalCard>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <DeleteFiles />
    </div>
  );
}

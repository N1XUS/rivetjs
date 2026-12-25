import { ApprovalCard } from "@rivetjs/ui/approval-card";
import { Table } from "@rivetjs/ui/table";
import { Database } from "lucide";

export const head = { title: "ApprovalCard: Request changes" };

// #region demo
const COLUMNS = [
  { name: "id", type: "uuid", note: "Primary key" },
  { name: "user_id", type: "uuid", note: "Links to users" },
  { name: "expires_at", type: "timestamptz", note: "Indexed" },
];

function DatabaseChange() {
  return (
    <ApprovalCard
      id="change"
      class="max-w-lg"
      icon={Database}
      title="Create the sessions table"
      description="3 columns, no change to existing tables."
      onApprove={() => {}}
      onRequestChanges={() => {}}
      onReject={() => {}}
    >
      <Table>
        <Table.ScrollContainer>
          <Table.Content aria-label="Columns of the sessions table">
            <Table.Header>
              <Table.Column isRowHeader>Column</Table.Column>
              <Table.Column>Type</Table.Column>
              <Table.Column>Note</Table.Column>
            </Table.Header>
            <Table.Body>
              {COLUMNS.map((column) => (
                <Table.Row>
                  <Table.Cell>{column.name}</Table.Cell>
                  <Table.Cell>{column.type}</Table.Cell>
                  <Table.Cell>{column.note}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
    </ApprovalCard>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <DatabaseChange />
    </div>
  );
}

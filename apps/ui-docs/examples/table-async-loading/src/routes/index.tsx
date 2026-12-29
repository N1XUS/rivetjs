// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/table/async-loading.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { signal } from "@rivetjs/reactivity";
import { Chip } from "@rivetjs/ui/chip";
import { Spinner } from "@rivetjs/ui/spinner";
import { Table } from "@rivetjs/ui/table";

export const head = { title: "Table: Async Loading" };

// #region demo

interface User {
  id: number;
  name: string;
  role: string;
  status: string;
  email: string;
}

const statusColorMap: Record<string, "success" | "danger" | "warning"> = {
  Active: "success",
  Inactive: "danger",
  "On Leave": "warning",
};

const allUsers: User[] = [
  { email: "kate@example.com", id: 1, name: "Kate Moore", role: "CEO", status: "Active" },
  { email: "john@example.com", id: 2, name: "John Smith", role: "CTO", status: "Active" },
  { email: "sara@example.com", id: 3, name: "Sara Johnson", role: "CMO", status: "On Leave" },
  { email: "michael@example.com", id: 4, name: "Michael Brown", role: "CFO", status: "Active" },
  {
    email: "emily@example.com",
    id: 5,
    name: "Emily Davis",
    role: "Product Manager",
    status: "Inactive",
  },
  { email: "davis@example.com", id: 6, name: "Davis Wilson", role: "Lead Designer", status: "Active" },
  {
    email: "olivia@example.com",
    id: 7,
    name: "Olivia Martinez",
    role: "Frontend Engineer",
    status: "Active",
  },
  {
    email: "james@example.com",
    id: 8,
    name: "James Taylor",
    role: "Backend Engineer",
    status: "Active",
  },
  {
    email: "sophia@example.com",
    id: 9,
    name: "Sophia Anderson",
    role: "QA Engineer",
    status: "On Leave",
  },
  { email: "liam@example.com", id: 10, name: "Liam Thomas", role: "DevOps Engineer", status: "Active" },
  {
    email: "lucas@example.com",
    id: 11,
    name: "Lucas Martinez",
    role: "Product Manager",
    status: "Active",
  },
  {
    email: "emma@example.com",
    id: 12,
    name: "Emma Johnson",
    role: "Frontend Engineer",
    status: "Active",
  },
  { email: "noah@example.com", id: 13, name: "Noah Davis", role: "Backend Engineer", status: "Active" },
  { email: "ava@example.com", id: 14, name: "Ava Wilson", role: "Lead Designer", status: "Active" },
  {
    email: "oliver@example.com",
    id: 15,
    name: "Oliver Martinez",
    role: "Frontend Engineer",
    status: "Active",
  },
  {
    email: "isabella@example.com",
    id: 16,
    name: "Isabella Johnson",
    role: "Backend Engineer",
    status: "Active",
  },
  { email: "mia@example.com", id: 17, name: "Mia Davis", role: "Lead Designer", status: "Active" },
  {
    email: "william@example.com",
    id: 18,
    name: "William Wilson",
    role: "Frontend Engineer",
    status: "Active",
  },
];

const ITEMS_PER_PAGE = 6;

const columns = [
  { id: "name", name: "Name" },
  { id: "role", name: "Role" },
  { id: "status", name: "Status" },
  { id: "email", name: "Email" },
];

export function AsyncLoading() {
  const items = signal<User[]>(allUsers.slice(0, ITEMS_PER_PAGE));
  const isLoading = signal(false);
  const hasMore = () => items().length < allUsers.length;

  return (
    <Table>
      <Table.ScrollContainer class="h-[280px] overflow-y-auto">
        <Table.Content aria-label="Async loading table" class="min-w-[600px]">
          <Table.Header class="sticky top-0 z-10 bg-surface-secondary">
            {columns.map((col) => (
              <Table.Column id={col.id} isRowHeader={col.id === "name"}>
                {col.name}
              </Table.Column>
            ))}
          </Table.Header>
          <Table.Body>
            <Table.Collection items={items}>
              {(user: User) => (
                <Table.Row>
                  <Table.Cell>{user.name}</Table.Cell>
                  <Table.Cell>{user.role}</Table.Cell>
                  <Table.Cell>
                    <Chip color={statusColorMap[user.status]} size="sm" variant="soft">
                      {user.status}
                    </Chip>
                  </Table.Cell>
                  <Table.Cell>{user.email}</Table.Cell>
                </Table.Row>
              )}
            </Table.Collection>
            <Table.LoadMore
              isLoading={isLoading}
              scrollOffset={0}
              onLoadMore={() => {
                if (!hasMore() || isLoading()) return;
                isLoading.set(true);
                setTimeout(() => {
                  items.update((prev) => allUsers.slice(0, prev.length + ITEMS_PER_PAGE));
                  isLoading.set(false);
                }, 1500);
              }}
            >
              <Table.LoadMoreContent>
                <Spinner size="md" />
              </Table.LoadMoreContent>
            </Table.LoadMore>
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <AsyncLoading />
    </div>
  );
}

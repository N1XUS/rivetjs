// Rows that move to their new places on long lists (`/list-motion`): `#lm-plain` 1,000 plain rows, `#lm-virtual` 10,000 virtualized ones,
// both sortable, unfolding and with rows to delete; `#lm-toggle` turns the motion off and on (`isAnimated` is live).
import { computed, signal } from "@rivetjs/reactivity";
import { DataGrid } from "@rivetjs/ui/data-grid";

interface Order {
  id: number;
  name: string;
  sum: number;
  parts?: Order[];
}
const orders = (n: number): Order[] =>
  Array.from({ length: n }, (_, i) => ({
    id: i,
    name: `Order ${i}`,
    sum: (i * 7919) % 1000,
    parts: [1, 2].map((part) => ({ id: n + i * 2 + part, name: `Part ${part} of ${i}`, sum: part })),
  }));
const FEW = orders(1000);
const MANY = orders(10_000);

export default function ListMotionStories() {
  const isAnimated = signal(true);
  const gone = signal<number[]>([]);
  const few = computed(() => FEW.filter((order) => !gone().includes(order.id)));
  const many = computed(() => MANY.filter((order) => !gone().includes(order.id)));
  const columns = [
    { id: "name", header: "Name", accessorKey: "name" as const },
    { id: "sum", header: "Sum", accessorKey: "sum" as const, allowsSorting: true },
  ];
  return (
    <main style={{ padding: "16px", maxWidth: "520px" }}>
      <button id="lm-toggle" onClick={() => isAnimated.set(!isAnimated())}>
        {isAnimated() ? "Motion on" : "Motion off"}
      </button>
      <button id="lm-delete" onClick={() => gone.set(gone().length ? [] : [1, 3, 4])}>
        Delete or undo
      </button>
      <DataGrid<Order>
        id="lm-plain"
        aria-label="Plain"
        data={few}
        columns={columns}
        getChildren={(order) => order.parts}
        height={420}
        isAnimated={isAnimated()}
        footer="Total"
      />
      <DataGrid<Order>
        id="lm-virtual"
        aria-label="Virtual"
        data={many}
        columns={columns}
        getChildren={(order) => order.parts}
        virtualized
        rowHeight={44}
        height={420}
        isAnimated={isAnimated()}
      />
    </main>
  );
}

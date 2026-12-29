import { computed, signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { DataGrid } from "@rivetjs/ui/data-grid";
import type { DataGridSelection } from "@rivetjs/ui/data-grid";

export const head = { title: "DataGrid: Rows that move" };

interface Order {
  id: string;
  name: string;
  city?: string;
  sum: number;
  items?: Order[];
}

const ORDERS: Order[] = [
  { id: "o1", name: "Mara Quinn", city: "Lisbon", sum: 184, items: [{ id: "o1-1", name: "Desk lamp", sum: 184 }] },
  {
    id: "o2",
    name: "Ilya Brandt",
    city: "Berlin",
    sum: 62,
    items: [
      { id: "o2-1", name: "Filter papers", sum: 14 },
      { id: "o2-2", name: "Coffee, 1 kg", sum: 48 },
    ],
  },
  { id: "o3", name: "Tomasz Ek", city: "Malmö", sum: 415, items: [{ id: "o3-1", name: "Shelf, oak", sum: 415 }] },
  { id: "o4", name: "Noor Haddad", city: "Ghent", sum: 39, items: [{ id: "o4-1", name: "Socks, 3 pairs", sum: 39 }] },
  { id: "o5", name: "Celia Varga", city: "Porto", sum: 270, items: [{ id: "o5-1", name: "Rain jacket", sum: 270 }] },
  { id: "o6", name: "Bo Lindqvist", city: "Turku", sum: 128, items: [{ id: "o6-1", name: "Tea pot", sum: 128 }] },
];

// #region demo
export function DataGridMotion() {
  const selected = signal<DataGridSelection>(new Set());
  const deleted = signal<string[]>([]);
  const orders = computed(() => ORDERS.filter((order) => !deleted().includes(order.id)));
  const total = computed(() => orders().reduce((sum, order) => sum + order.sum, 0));
  const chosen = () => (selected() === "all" ? orders().map((order) => order.id) : [...(selected() as Set<string>)].map(String));
  const columns = [
    { id: "name", header: "Customer", accessorKey: "name" as const, allowsSorting: true },
    { id: "city", header: "City", accessorKey: "city" as const, allowsSorting: true },
    { id: "sum", header: "Sum, €", accessorKey: "sum" as const, allowsSorting: true, align: "end" as const },
  ];
  return (
    <div class="flex w-[560px] flex-col gap-3">
      <div class="flex gap-2">
        <Button
          size="sm"
          variant="secondary"
          isDisabled={chosen().length === 0}
          onPress={() => {
            deleted.set([...deleted(), ...chosen()]);
            selected.set(new Set());
          }}
        >
          Delete selected
        </Button>
        <Button size="sm" variant="ghost" isDisabled={deleted().length === 0} onPress={() => deleted.set([])}>
          Undo
        </Button>
      </div>
      <DataGrid<Order>
        aria-label="Orders"
        data={orders}
        columns={columns}
        getChildren={(order) => order.items}
        selectionMode="multiple"
        showSelectionCheckboxes
        selectedKeys={selected}
        footer={<span>Total {total()} €</span>}
      />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6 [:where(&>*)]:max-w-full">
      <DataGridMotion />
    </div>
  );
}

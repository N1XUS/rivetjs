import { streamedData } from "@rivetjs/cdk/streamed-data";
import { Button } from "@rivetjs/ui/button";
import { Table } from "@rivetjs/ui/table";
import { askGuests } from "../ask.ts";

export const head = { title: "Streamed data: Table" };

// #region demo
const columns = [
  { id: "name", name: "Guest", isRowHeader: true },
  { id: "nights", name: "Nights" },
  { id: "total", name: "Total" },
];

function Guests() {
  const rows = streamedData<string[][]>();
  // The first row holds the names of the columns. "€3" may still become "€312": a number is shown once it is finished.
  const guests = () =>
    (rows.value() ?? []).slice(1).map(([name = "", nights, total], index) => ({
      id: index,
      name,
      nights: rows.isComplete(`${index + 1}.1`) ? nights : "",
      total: rows.isComplete(`${index + 1}.2`) ? total : "",
    }));
  return (
    <div class="grid min-h-96 w-full max-w-md content-start gap-4">
      <Button class="justify-self-start" isDisabled={rows.state() === "streaming"} onPress={() => rows.follow(askGuests)}>
        List the guests
      </Button>
      <Table aria-label="Guests" columns={columns} items={guests()} />
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <Guests />
    </div>
  );
}

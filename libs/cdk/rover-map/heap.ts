/** A square that waits to be looked at, with the length of the way over it. */
type Entry = [cost: number, cell: number];

/** Squares of which the nearest one always comes out first. */
export type Heap = Entry[];

/** Puts a square in, behind all nearer ones. */
export function put(heap: Heap, entry: Entry): void {
  let i = heap.push(entry) - 1;
  while (i > 0) {
    const up = (i - 1) >> 1;
    if (heap[up]![0] <= entry[0]) break;
    heap[i] = heap[up]!;
    heap[up] = entry;
    i = up;
  }
}

/** Lets the first entry sink until all below it are farther away. */
const sink = (heap: Heap): void => {
  for (let i = 0; ;) {
    let least = i;
    for (const child of [2 * i + 1, 2 * i + 2])
      if (child < heap.length && heap[child]![0] < heap[least]![0]) least = child;
    if (least === i) return;
    [heap[i], heap[least]] = [heap[least]!, heap[i]!];
    i = least;
  }
};

/** Takes the nearest square out. */
export function pull(heap: Heap): Entry {
  const [first] = heap;
  const last = heap.pop()!;
  if (heap.length) {
    heap[0] = last;
    sink(heap);
  }
  return first!;
}

import { entries, load, notFound } from "@rivetjs/router";
import type { PageProps, RequestEvent } from "@rivetjs/router";
import { Chip } from "@rivetjs/ui/chip";
import { SwipeBack } from "@rivetjs/ui/swipe-back";
import { WALKS } from "../../../demo/walks.ts";

export const paths = entries(() => WALKS.map(({ id }) => ({ id })));

export const loader = load(({ params }: RequestEvent<{ id: string }>) => {
  const walk = WALKS.find(({ id }) => id === params.id);
  if (!walk) throw notFound();
  return walk;
});

export const head = ({ data }: PageProps<typeof loader>) => ({ title: data.title });

export default function Walk({ data }: PageProps<typeof loader>) {
  return (
    <article>
      <div class="h-60 overflow-clip">
        <SwipeBack.Layer shift="-38%" grow={1.12} class="h-full">
          <img class="size-full object-cover" src={data.image} alt="" />
        </SwipeBack.Layer>
      </div>
      <div class="flex flex-col gap-3 p-6">
        <h1 class="m-0 text-2xl font-semibold">{data.title}</h1>
        <div class="flex gap-2">
          <Chip>{data.place}</Chip>
          <Chip>{data.length}</Chip>
        </div>
        <p class="m-0 leading-relaxed">{data.text}</p>
      </div>
    </article>
  );
}

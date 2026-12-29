import { entries, load, notFound } from "@rivetjs/router";
import type { PageProps, RequestEvent } from "@rivetjs/router";
import { ARTISTS, artistOf } from "../../../../demo/music/data.ts";

export const paths = entries(() => ARTISTS.map(({ id }) => ({ id })));

export const loader = load(({ params }: RequestEvent<{ id: string }>) => {
  const artist = artistOf(params.id);
  if (!artist) throw notFound();
  return { title: artist.name };
});

export const head = ({ data }: PageProps<typeof loader>) => ({ title: data.title });

export default () => null;

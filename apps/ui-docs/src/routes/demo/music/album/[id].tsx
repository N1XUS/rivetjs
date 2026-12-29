import { entries, load, notFound } from "@rivetjs/router";
import type { PageProps, RequestEvent } from "@rivetjs/router";
import { ALBUMS, albumOf } from "../../../../demo/music/data.ts";

export const paths = entries(() => ALBUMS.map(({ id }) => ({ id })));

export const loader = load(({ params }: RequestEvent<{ id: string }>) => {
  const album = albumOf(params.id);
  if (!album) throw notFound();
  return { title: album.title };
});

export const head = ({ data }: PageProps<typeof loader>) => ({ title: data.title });

export default () => null;

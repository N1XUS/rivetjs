import { For } from "@rivetjs/runtime/dom";
import { Avatar } from "@rivetjs/ui/avatar";
import { ItemCard } from "@rivetjs/ui/item-card";
import { SwipeBack } from "@rivetjs/ui/swipe-back";
import { ALBUMS, ARTISTS, albumOf, artistOf, type Album, type Artist } from "./data.ts";
import { TABS } from "./stack.ts";

/** What a page is called, for its own heading and for the back button of the page above it. */
export function titleOf(path: string) {
  const id = path.split("/")[4];
  return albumOf(id)?.title ?? artistOf(id)?.name ?? (path === TABS.artists ? "Artists" : "Albums");
}

const Albums = (props: { albums: Album[] }) => (
  <ul class="m-0 list-none px-2 py-0">
    <For each={props.albums} by={(album) => album.id}>
      {(album) => (
        <li>
          <ItemCard variant="transparent" render={(props) => <a href={`/demo/music/album/${album().id}/`} {...props} />}>
            <ItemCard.Icon class="size-14">
              <img class="size-full rounded-[inherit] object-cover" src={album().image} alt="" />
            </ItemCard.Icon>
            <ItemCard.Content>
              <ItemCard.Title>{album().title}</ItemCard.Title>
              <ItemCard.Description>
                {artistOf(album().artist)!.name}, {album().year}
              </ItemCard.Description>
            </ItemCard.Content>
          </ItemCard>
        </li>
      )}
    </For>
  </ul>
);

const Artists = (props: { artists: Artist[] }) => (
  <ul class="m-0 list-none px-2 py-0">
    <For each={props.artists} by={(artist) => artist.id}>
      {(artist) => (
        <li>
          <ItemCard variant="transparent" render={(props) => <a href={`/demo/music/artist/${artist().id}/`} {...props} />}>
            <Avatar class="size-14">
              <Avatar.Image src={artist().image} alt="" />
            </Avatar>
            <ItemCard.Content>
              <ItemCard.Title>{artist().name}</ItemCard.Title>
              <ItemCard.Description>{artist().about}</ItemCard.Description>
            </ItemCard.Content>
          </ItemCard>
        </li>
      )}
    </For>
  </ul>
);

const AlbumPage = ({ album }: { album: Album }) => (
  <article>
    <div class="h-56 overflow-clip">
      <SwipeBack.Layer shift="-38%" grow={1.12} class="h-full">
        <img class="size-full object-cover" src={album.image} alt="" />
      </SwipeBack.Layer>
    </div>
    <h1 class="m-0 px-5 pt-5 text-2xl font-semibold">{album.title}</h1>
    <ol class="m-0 list-none px-5 py-3">
      <For each={album.songs} by={(song) => song}>
        {(song) => <li class="border-b border-separator py-2.5 last:border-0">{song()}</li>}
      </For>
    </ol>
    <h2 class="m-0 px-5 pt-3 pb-1 text-sm font-medium text-muted">Played by</h2>
    <Artists artists={[artistOf(album.artist)!, artistOf(album.guest)!]} />
  </article>
);

const ArtistPage = ({ artist }: { artist: Artist }) => (
  <article>
    <div class="flex items-center gap-4 px-5 pt-16 pb-4">
      <Avatar class="size-20">
        <Avatar.Image src={artist.image} alt="" />
      </Avatar>
      <div>
        <h1 class="m-0 text-2xl font-semibold">{artist.name}</h1>
        <p class="m-0 text-sm text-muted">{artist.about}</p>
      </div>
    </div>
    <h2 class="m-0 px-5 pt-3 pb-1 text-sm font-medium text-muted">Albums</h2>
    <Albums albums={ALBUMS.filter((album) => album.artist === artist.id)} />
    <h2 class="m-0 px-5 pt-3 pb-1 text-sm font-medium text-muted">Guest on</h2>
    <Albums albums={ALBUMS.filter((album) => album.guest === artist.id)} />
  </article>
);

/** The page of an address. */
export function Content({ path }: { path: string }) {
  const id = path.split("/")[4];
  const album = albumOf(id);
  const artist = artistOf(id);
  if (album) return <AlbumPage album={album} />;
  if (artist) return <ArtistPage artist={artist} />;
  return (
    <>
      <h1 class="m-0 px-5 pt-6 pb-3 text-2xl font-semibold">{titleOf(path)}</h1>
      {path === TABS.artists ? <Artists artists={ARTISTS} /> : <Albums albums={ALBUMS} />}
    </>
  );
}

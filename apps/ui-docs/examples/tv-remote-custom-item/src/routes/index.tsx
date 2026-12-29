import { TvRemote } from "@rivetjs/ui/tv-remote";
import { FILMS } from "../films.ts";

export const head = { title: "TvRemote: Custom item" };

// #region demo
type Film = (typeof FILMS)[number];

export function Continue() {
  return (
    <TvRemote id="tv" class="max-w-sm" name="Living room TV">
      <TvRemote.Screen>
        <TvRemote.Shelves aria-label="Screen" rows={[{ title: "Continue watching", items: FILMS }]}>
          <TvRemote.Rows<Film>>
            {(row) => (
              <TvRemote.Shelf row={row()}>
                {(film) => (
                  <TvRemote.Item item={film()}>
                    {(state) => (
                      <>
                        {state.defaultChildren()}
                        {state.item().left ? <span class="absolute right-1 bottom-1 rounded bg-black/70 px-1 text-[10px]">{state.item().left} min</span> : null}
                      </>
                    )}
                  </TvRemote.Item>
                )}
              </TvRemote.Shelf>
            )}
          </TvRemote.Rows>
          <TvRemote.Opened<Film>>
            {(screen) => (
              <>
                <img alt="" src={screen.item()?.src} />
                <div id="page" class="absolute inset-0 flex flex-col justify-end bg-black/50 p-4">
                  <b class="text-lg">{screen.item()?.title}</b>
                  <span class="text-sm text-white/80">{screen.item()?.left ? `${screen.item()!.left} minutes left` : "From the beginning"}</span>
                </div>
              </>
            )}
          </TvRemote.Opened>
        </TvRemote.Shelves>
      </TvRemote.Screen>
      <TvRemote.Controls />
    </TvRemote>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Continue />
    </div>
  );
}

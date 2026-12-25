import { Icon } from "@rivetjs/kit/icon";
import type { IconNode } from "@rivetjs/kit/icon";
import { computed, signal } from "@rivetjs/reactivity";
import { For, Show } from "@rivetjs/runtime/dom";
import { CollapsibleHeader } from "@rivetjs/ui/collapsible-header";
import { ItemCard } from "@rivetjs/ui/item-card";
import { ItemCardGroup } from "@rivetjs/ui/item-card-group";
import { SearchField } from "@rivetjs/ui/search-field";
import { Switch } from "@rivetjs/ui/switch";
import { Bell, Contrast, Download, Languages, Lock, MapPin, Moon, Radio, Timer, Trash2, Volume2, Wifi } from "lucide";

export const head = { title: "CollapsibleHeader: Large title and search" };

// #region demo
interface Setting {
  name: string;
  about: string;
  icon: IconNode;
  isOn?: boolean;
}

const SETTINGS: Setting[] = [
  { name: "Wi-Fi only", about: "Never use mobile data", icon: Wifi, isOn: true },
  { name: "Keep downloads", about: "Up to 30 recordings", icon: Download, isOn: true },
  { name: "Clean up", about: "Remove what you have heard", icon: Trash2 },
  { name: "New recordings", about: "One message a week", icon: Bell, isOn: true },
  { name: "Even volume", about: "Quiet parts a little louder", icon: Volume2 },
  { name: "Sleep timer", about: "Stop after 45 minutes", icon: Timer, isOn: true },
  { name: "Dark at night", about: "From sunset to sunrise", icon: Moon, isOn: true },
  { name: "More contrast", about: "Stronger lines and text", icon: Contrast },
  { name: "Original titles", about: "Do not translate names", icon: Languages },
  { name: "Places near me", about: "Uses your location", icon: MapPin },
  { name: "Lock with face", about: "Ask when the app opens", icon: Lock },
  { name: "Play in other rooms", about: "Find speakers", icon: Radio, isOn: true },
];

export function Settings() {
  const query = signal("");
  const found = computed(() => {
    const words = query().trim().toLowerCase();
    return SETTINGS.filter((setting) => `${setting.name} ${setting.about}`.toLowerCase().includes(words));
  });
  return (
    <div class="mx-auto min-h-[calc(100dvh+88px)] w-full max-w-md">
      <CollapsibleHeader>
        <CollapsibleHeader.Title>Settings</CollapsibleHeader.Title>
        <CollapsibleHeader.Search>
          <SearchField aria-label="Search settings" value={query} fullWidth variant="secondary">
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input id="settings-search" placeholder="Search" />
              <SearchField.ClearButton />
            </SearchField.Group>
          </SearchField>
        </CollapsibleHeader.Search>
      </CollapsibleHeader>
      <div id="settings" class="p-4">
        <Show when={found().length === 0}>
          <p class="p-4 text-sm text-muted">No setting has these words.</p>
        </Show>
        <ItemCardGroup aria-label="Settings">
          <For each={found()} by={(setting) => setting.name}>
            {(setting) => (
              <ItemCard>
                <ItemCard.Icon>
                  <Icon icon={setting().icon} size={18} />
                </ItemCard.Icon>
                <ItemCard.Content>
                  <ItemCard.Title>{setting().name}</ItemCard.Title>
                  <ItemCard.Description>{setting().about}</ItemCard.Description>
                </ItemCard.Content>
                <ItemCard.Action>
                  <Switch aria-label={setting().name} defaultSelected={setting().isOn}>
                    <Switch.Content>
                      <Switch.Control>
                        <Switch.Thumb />
                      </Switch.Control>
                    </Switch.Content>
                  </Switch>
                </ItemCard.Action>
              </ItemCard>
            )}
          </For>
        </ItemCardGroup>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return <Settings />;
}

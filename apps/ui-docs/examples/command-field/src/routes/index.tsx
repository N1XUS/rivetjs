import { signal } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";
import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { Command } from "@rivetjs/ui/command";
import { Kbd } from "@rivetjs/ui/kbd";
import { CalendarDays, Folder, FolderPlus, Search, Settings, SunMoon, UserPlus, Users } from "lucide";

export const head = { title: "Command: Out of a search field" };

// #region demo
const NAMES: Record<string, string> = {
  calendar: "Calendar",
  team: "Harbour team",
  projects: "Projects",
  new: "New project",
  invite: "Invite someone",
  theme: "Change theme",
  settings: "Open settings",
};

export default function CommandField() {
  const open = signal(false);
  const opened = signal("Nothing yet");
  clientEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      open.update((isOpen) => !isOpen);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });
  return (
    <div class="flex min-h-dvh flex-col items-center gap-6 px-4 pt-[15vh]">
      <Command isOpen={open}>
        <Button id="search" variant="secondary" class="w-full max-w-xs justify-start gap-2 px-4 font-normal text-muted">
          <span data-shared="search">
            <Icon icon={Search} size={16} />
          </span>
          <span class="flex-1 text-start">Search or run something</span>
          <Kbd>
            <Kbd.Abbr keyValue="command" />
            <Kbd.Content>K</Kbd.Content>
          </Kbd>
        </Button>
        <Command.Backdrop>
          <Command.Container>
            <Command.Dialog>
              <Command.InputGroup>
                <Command.InputGroup.Prefix>
                  <Icon icon={Search} size={16} />
                </Command.InputGroup.Prefix>
                <Command.InputGroup.Input placeholder="Search or run something" />
                <Command.InputGroup.ClearButton />
              </Command.InputGroup>
              <Command.List
                onAction={(key) => {
                  opened.set(NAMES[String(key)]!);
                  open.set(false);
                }}
              >
                <Command.Group heading="Go to">
                  <Command.Item id="calendar" icon={CalendarDays}>
                    Calendar
                  </Command.Item>
                  <Command.Item id="team" icon={Users}>
                    Harbour team
                  </Command.Item>
                  <Command.Item id="projects" icon={Folder}>
                    Projects
                  </Command.Item>
                </Command.Group>
                <Command.Group heading="Do">
                  <Command.Item id="new" icon={FolderPlus}>
                    New project
                  </Command.Item>
                  <Command.Item id="invite" icon={UserPlus}>
                    Invite someone
                  </Command.Item>
                  <Command.Item id="theme" icon={SunMoon}>
                    Change theme
                  </Command.Item>
                  <Command.Item id="settings" icon={Settings}>
                    Open settings
                  </Command.Item>
                </Command.Group>
              </Command.List>
            </Command.Dialog>
          </Command.Container>
        </Command.Backdrop>
      </Command>
      <p id="opened" class="text-sm text-muted">
        {opened}
      </p>
    </div>
  );
}
// #endregion
